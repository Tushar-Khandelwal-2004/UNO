"""Compare the public Cloudflare response with the sitemap for this release."""

import json
import sys
import time
from http.client import HTTPException, HTTPSConnection
from xml.etree import ElementTree as ET


def validate(body, expected):
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    root = ET.fromstring(body)
    if root.tag != ns + "urlset":
        raise ValueError("Expected a sitemap urlset")
    rows = root.findall(ns + "url")
    actual = {row.findtext(ns + "loc"): row.findtext(ns + "lastmod") for row in rows}
    if len(rows) != len(actual) or actual != expected:
        raise ValueError("Sitemap URLs or revision dates differ from this release")


def probe(expected):
    connection = HTTPSConnection("playuno.xyz", timeout=15)
    try:
        connection.request("GET", "/sitemap.xml", headers={
            "User-Agent": "PlayUNO-Deployment-Check/1.0 (+https://github.com/Tushar-Khandelwal-2004/UNO)"
        })
        response = connection.getresponse()
        mime = response.headers.get_content_type()
        print(f"Sitemap HTTP {response.status}, {mime}, CF-Ray {response.getheader('cf-ray')}")
        if response.status == 403 and response.getheader("cf-mitigated") == "challenge":
            print("::warning::Cloudflare challenged the runner. Sitemap verification is inconclusive.")
            return
        if response.status != 200 or mime not in {"application/xml", "text/xml"}:
            raise ValueError("Expected HTTP 200 with XML and no redirect")
        validate(response.read(), expected)
        print(f"Verified {len(expected)} deployed sitemap entries.")
    finally:
        connection.close()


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
