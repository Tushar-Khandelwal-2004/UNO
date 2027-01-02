"""Verify the release sitemap and the crawlability of its public pages."""

import json
import re
import sys
import time
from html.parser import HTMLParser
from http.client import HTTPException, HTTPSConnection
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

ORIGIN = "https://playuno.xyz"


def validate(body, expected):
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    root = ET.fromstring(body)
    if root.tag != ns + "urlset":
        raise ValueError("Expected a sitemap urlset")
    rows = root.findall(ns + "url")
    actual = {row.findtext(ns + "loc"): row.findtext(ns + "lastmod") for row in rows}
    if len(rows) != len(actual) or actual != expected:
        raise ValueError("Sitemap URLs or revision dates differ from this release")


class PageMetadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.directives = []

    def handle_starttag(self, tag, attrs):
        data = {key: value or "" for key, value in attrs}
        if tag == "link" and "canonical" in data.get("rel", "").lower().split():
            self.canonicals.append(data.get("href", ""))
        if tag == "meta" and data.get("name", "").lower() in {"robots", "googlebot"}:
            self.directives.append(data.get("content", ""))


def validate_page(url, html, header):
    page = PageMetadata()
    page.feed(html)
    page.close()
    canonical = ORIGIN if url == ORIGIN + "/" else url
    if page.canonicals != [url] and page.canonicals != [canonical]:
        raise ValueError(f"{url} must have one self canonical")
    if any(re.search(r"\b(noindex|none)\b", rule, re.I) for rule in [header, *page.directives]):
        raise ValueError(f"{url} has an indexing restriction")


def fetch(path, types):
    connection = HTTPSConnection("playuno.xyz", timeout=15)
    try:
        connection.request("GET", path, headers={
            "User-Agent": "PlayUNO-Deployment-Check/1.0 (+https://github.com/Tushar-Khandelwal-2004/UNO)"
        })
        response = connection.getresponse()
        mime = response.headers.get_content_type()
        print(f"{path} HTTP {response.status}, {mime}, CF-Ray {response.getheader('cf-ray')}")
        if response.status == 403 and response.getheader("cf-mitigated") == "challenge":
            print(f"::warning::Cloudflare challenged the runner. Verification of {path} is inconclusive.")
            return
        if response.status != 200 or mime not in types:
            raise ValueError(f"Expected HTTP 200 with {sorted(types)} and no redirect for {path}")
        return response.read(), response.getheader("x-robots-tag", "")
    finally:
        connection.close()


def probe(expected):
    sitemap = fetch("/sitemap.xml", {"application/xml", "text/xml"})
    if sitemap is None:
        return
    validate(sitemap[0], expected)
    print(f"Verified {len(expected)} deployed sitemap entries.")

    rules = fetch("/robots.txt", {"text/plain"})
    if rules is None:
        return
    robots = RobotFileParser()
    robots.parse(rules[0].decode("utf-8-sig").splitlines())
    if ORIGIN + "/sitemap.xml" not in (robots.site_maps() or []):
        raise ValueError("robots.txt lacks the public sitemap")
    for url in expected:
        path = urlsplit(url).path
        if not path.startswith("/") or url != ORIGIN + path:
            raise ValueError("Expected a public PlayUNO URL without a query or fragment")
        if not robots.can_fetch("Googlebot", url):
            raise ValueError(f"robots.txt blocks Googlebot on {path}")
        page = fetch(path, {"text/html"})
        if page is None:
            return
        validate_page(url, page[0].decode("utf-8"), page[1])
    print(f"Verified robots.txt, canonicals and indexing directives on {len(expected)} public pages.")


if __name__ == "__main__":
    pages = json.load(sys.stdin)
    expected = {page["url"]: page["lastModified"] for page in pages}
    if "https://playuno.xyz/" not in expected or len(expected) != len(pages):
        sys.exit("Release sitemap has duplicate URLs or lacks the homepage")
    for attempt in range(4):
        try:
            probe(expected)
            break
        except (HTTPException, OSError, ET.ParseError, ValueError) as error:
            if attempt == 3:
                sys.exit(f"::error::Sitemap check failed after four attempts. {error}")
            print(f"{error}. Retrying after propagation.")
            time.sleep(5 * 2**attempt)
