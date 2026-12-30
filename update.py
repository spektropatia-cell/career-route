"""Public vacancy index for Norilsk. Python 3.10+, no third-party packages."""
import datetime as dt
import hashlib
import io
import json
import os
import pathlib
import re
import time
import urllib.error
import urllib.parse as url
import urllib.request as http
import urllib.robotparser
import xml.etree.ElementTree as ET
import zipfile
from html.parser import HTMLParser

SITE = pathlib.Path(__file__).resolve().parent / "site"
SRS = "https://iksrs.ru/vacancy"
AIR = "https://www.airport-norilsk.ru/vacansies/otkrytye-vakansii/"
UA = "CareerRoute/2.1 (+https://github.com/spektropatia-cell/career-route)"
UTC = dt.timezone.utc
LOCAL = dt.timezone(dt.timedelta(hours=7))
LIMIT = 5_000_000
MAX_CACHE_HOURS = 72
MONTHS = "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split()


def clean(text):
    return " ".join(str(text or "").split())


def key(text):
    return clean(text).lower().replace("ё", "е").replace("–", "-").replace("‑", "-")


def identifier(*parts):
    return hashlib.sha256("|".join(map(key, parts)).encode()).hexdigest()[:20]


class SameHost(http.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        dest = url.urlsplit(newurl)
        if dest.scheme != "https" or dest.netloc != url.urlsplit(req.full_url).netloc:
            raise ValueError("unexpected redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def read(address, token=None):
    req = http.Request(address, headers={"User-Agent": UA})
    if token:
        req.add_unredirected_header("Authorization", "Bearer " + token)
        req.add_header("HH-User-Agent", UA)
    for attempt in range(2):
        try:
            with http.build_opener(SameHost()).open(req, timeout=14) as res:
                data = res.read(LIMIT + 1)
                if len(data) > LIMIT:
                    raise ValueError("payload too large")
                return data
        except (OSError, TimeoutError) as err:
            if attempt or getattr(err, "code", 500) < 500:
                raise
            time.sleep(2)


def public_reader(page):
    robots = urllib.robotparser.RobotFileParser()
    try:
        body = read(url.urljoin(page, "/robots.txt")).decode("utf-8-sig", "replace")
        if "<html" in body.lower():
            raise ValueError("invalid robots file")
        robots.parse(body.splitlines())
    except urllib.error.HTTPError as err:
        if err.code != 404:
            raise
        robots.parse([])
    def allowed(address):
        if not robots.can_fetch(UA, address):
            raise PermissionError("restricted")
        return read(address)
    return allowed


class Listing(HTMLParser):
    def __init__(self):
        super().__init__()
        self.anchor = self.heading = None
        self.titles, self.links, self.targets = [], [], set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a":
            href = a.get("href") or ""
            self.links.append(href)
            if href.startswith("#"):
                self.targets.add(href[1:])
            if a.get("name"):
                self.anchor = a["name"]
        if tag == "h2":
            self.heading = []

    def handle_data(self, data):
        if self.heading is not None:
            self.heading.append(data)

    def handle_endtag(self, tag):
        if tag == "h2" and self.heading is not None:
            self.titles.append((clean("".join(self.heading)), self.anchor))
            self.heading = self.anchor = None


def srs_from_page(raw):
    parser = Listing()
    parser.feed(raw.decode("utf-8-sig"))
    result = []
    for title, anchor in parser.titles:
        m = re.fullmatch(r"(.{2,160}?)\s*\(Норильск\)", title, re.I)
        if not m:
            continue
        if anchor not in parser.targets or not re.fullmatch(r"[\w-]+", anchor or ""):
            raise ValueError("missing job anchor")
        name = clean(m[1])
        result.append(dict(id="srs:" + identifier(name), name=name, company="Снабремсервис",
                           address="Норильск", url=SRS + "#" + anchor))
    return result


def srs():
    return srs_from_page(public_reader(SRS)(SRS))


def workbook_link(raw):
    parser = Listing()
    parser.feed(raw.decode("latin1"))
    files = {path for path in parser.links if re.fullmatch(
        r"/upload/vacancies/[\w.%-]+\.xlsx", path, re.I) and "vakan" in path.lower()}
    if len(files) != 1:
        raise ValueError("unexpected list of files")
    return url.urljoin(AIR, files.pop())


def worksheet(data):
    # Read only values in the vacancy sheet. Never evaluate formulas or follow external links.
    with zipfile.ZipFile(io.BytesIO(data)) as book:
        if sum(f.file_size for f in book.infolist()) > 18_000_000:
            raise ValueError("workbook too large")
        def xml(path):
            block = book.read("xl/" + path + ".xml")
            if b"<!DOCTYPE" in block or b"<!ENTITY" in block:
                raise ValueError("unsafe document")
            return ET.fromstring(block)
        strings = ["".join(t.text or "" for t in node.iterfind(".//{*}t"))
                   for node in xml("sharedStrings").findall("{*}si")] if "xl/sharedStrings.xml" in book.namelist() else []
        rows = []
        for row in xml("worksheets/sheet1").iterfind(".//{*}sheetData/{*}row"):
            cells = {}
            for c in row.findall("{*}c"):
                value = c.findtext("{*}v", "")
                if c.get("t") == "s":
                    value = strings[int(value)]
                if c.get("t") == "inlineStr":
                    value = "".join(t.text or "" for t in c.iterfind(".//{*}t"))
                cells[c.get("r").rstrip("0123456789")] = clean(value)
            rows.append(cells)
    return rows


def airport_rows(rows, document):
    head = key(rows[0]["A"])
    m = re.search(r"на (" + "|".join(MONTHS) + r") (20\d\d)", head)
    if not m or "норильск" not in head:
        raise ValueError("unknown issue date")
    period = f"{m[2]}-{MONTHS.index(m[1])+1:02}"
    if "профессии" not in key(rows[1]["E"]) or "расположение" not in key(rows[1]["Q"]):
        raise ValueError("wrong columns")
    jobs = []
    for row in rows[3:]:
        if not row.get("A", "").isdigit():
            continue
        if not row.get("E") or not row.get("Q"):
            raise ValueError("incomplete row")
        if not re.match(r"^(г\.?\s*)?норильск(,|\s|$)", key(row["Q"])):
            continue
        unit = re.sub(r'^ООО\s*["«]Аэропорт\s*["«]Норильск["»]+ *', "", row["C"])
        name = row["E"].replace("Комлектовщик", "Комплектовщик")
        jobs.append(dict(id="air:" + identifier(name, unit, row["Q"], row.get("D")),
                         name=name, company="Аэропорт Норильск", unit=unit,
                         address="Норильск", period=period, row=row["A"], url=AIR, document=document))
    return jobs


def airport():
    get = public_reader(AIR)
    document = workbook_link(get(AIR))
    return airport_rows(worksheet(get(document)), document)


def hh():
    # Optional integration. Use only a permitted server-side token.
    token = os.environ["HH_TOKEN"]
    jobs = []
    for page in range(20):
        query = url.urlencode(dict(area=246, per_page=100, page=page))
        data = json.loads(read("https://api.hh.ru/vacancies?" + query, token))
        for x in data["items"]:
            if str(x["area"]["id"]) != "246" or not str(x["id"]).isdigit():
                continue
            salary = x.get("salary") or {}
            lo, hi = salary.get("from"), salary.get("to")
            label = ""
            if salary.get("currency") == "RUR" and (lo or hi):
                label = " ".join(y for y in (f"от {lo:,}".replace(",", " ") if lo else "",
                                               f"до {hi:,}".replace(",", " ") if hi else "", "₽",
                                               "до вычета налогов" if salary.get("gross") else
                                               "на руки" if salary.get("gross") is False else "") if y)
            jobs.append(dict(id="hh:" + str(x["id"]), name=x["name"],
                             company=(x.get("employer") or {}).get("name") or "Работодатель на hh.ru",
                             address="Норильск", min=(lo or 0) if label else 0, salary=label,
                             url="https://hh.ru/vacancy/" + str(x["id"]), posted=x.get("published_at")))
        if page + 1 >= data["pages"]:
            break
        time.sleep(0.35)
    return jobs


def collect(old, adapters, now):
    stamp = now.isoformat(timespec="seconds")
    current = now.astimezone(LOCAL)
    statuses, items, seen = {}, [], set()
    for source, adapter in adapters.items():
        state = "ok"
        message = ""
        if not adapter:
            statuses[source] = dict(state="external", count=0, last_ok=None)
            continue
        try:
            rows = adapter()
            if not rows or any(not x.get("name") or not x.get("url") for x in rows):
                raise ValueError("empty or incomplete result")
            checked = stamp
            if rows[0].get("period") and rows[0]["period"] > current.strftime("%Y-%m"):
                raise ValueError("future edition")
        except Exception as exc:
            message = type(exc).__name__ + (f" {exc.code}" if hasattr(exc, "code") else "")
            prev = old.get("sources", {}).get(source)
            checked = prev.get("last_ok") if isinstance(prev, dict) else old.get("updated_at")
            rows = []
            if checked:
                try:
                    hours = (now - dt.datetime.fromisoformat(checked)).total_seconds() / 3600
                    if 0 <= hours <= MAX_CACHE_HOURS:
                        rows = [r for r in old.get("items", []) if r.get("source") == source]
                except (ValueError, TypeError):
                    checked = None
            state = "cached" if rows else "unavailable"
            print(f"::warning::{source}: {message}, {state}")
        count = 0
        duplicates = 0
        period = rows[0].get("period") if rows else None
        if period:
            year, month = map(int, period.split("-"))
            age = (current.year-year)*12 + current.month-month
            if age > 1:
                rows = []
                state = "expired"
            elif age == 1 and state == "ok":
                state = "previous_month"
        for row in rows:
            if row["id"] in seen:
                duplicates += 1
                continue
            seen.add(row["id"])
            items.append(dict(row, source=source, checked=checked, cached=state == "cached"))
            count += 1
        statuses[source] = dict(state=state, count=count, last_ok=checked,
                                period=period, error=message, duplicates=duplicates)
        print(f"{source}: {state} ({count})")
    return dict(schema=2, checked_at=stamp, updated_at=max((r["checked"] for r in items), default=None),
                sources=statuses, items=items)


def write(name, data):
    path = SITE / name
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


if __name__ == "__main__":
    try:
        old = json.loads((SITE / "vacancies.json").read_text(encoding="utf-8"))
        if not isinstance(old, dict) or not isinstance(old.get("sources"), dict):
            old = {}
    except (OSError, ValueError):
        old = {}
    adapters = {"Снабремсервис": srs, "Аэропорт Норильск": airport,
                "HeadHunter": hh if os.getenv("HH_TOKEN") else None, "SuperJob": None}
    data = collect(old, adapters, dt.datetime.now(UTC))
    write("vacancies.json", data)
    write("sources_status.json", {k: v for k, v in data.items() if k != "items"})
    if not data["items"]:
        print("::warning::Нет доступных позиций. Проверьте sources_status.json.")
    print("Items:", len(data["items"]))
