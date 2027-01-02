"""Offline checks for the deployed public page verifier."""

import unittest
from unittest.mock import patch

import verify_sitemap as release


HOME = release.ORIGIN + "/"
GUIDE = HOME + "guides"
CANONICAL = f'<link rel="canonical" href="{GUIDE}">'


class PublicPageTests(unittest.TestCase):
    def test_root_can_omit_trailing_slash(self):
        for href in (HOME, release.ORIGIN):
            release.validate_page(HOME, f'<link href="{href}" rel="canonical"/>', "")

    def test_unique_self_canonical(self):
        release.validate_page(GUIDE, CANONICAL, "")
        for html in ("", CANONICAL * 2, CANONICAL.replace(GUIDE, HOME)):
            with self.subTest(html=html), self.assertRaisesRegex(ValueError, "canonical"):
                release.validate_page(GUIDE, html, "")

    def test_noindex_in_html_or_response_header(self):
        release.validate_page(GUIDE, CANONICAL, "noarchive, noimageindex")
        for tag, header in (
            ('<meta name="robots" content="noindex,follow">', ""),
            ('<meta content="none" name="Googlebot">', ""),
            ("", "googlebot: NOINDEX"),
        ):
            with self.subTest(tag=tag, header=header), self.assertRaisesRegex(ValueError, "restriction"):
                release.validate_page(GUIDE, CANONICAL + tag, header)

    def test_robots_block_prevents_a_success_result(self):
        xml = f"""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>{GUIDE}</loc><lastmod>2027-01-02</lastmod></url></urlset>"""
        robots = f"User-agent: *\nDisallow: /guides\nSitemap: {HOME}sitemap.xml"
        with patch.object(release, "fetch", side_effect=[(xml.encode(), ""), (robots.encode(), "")]):
            with self.assertRaisesRegex(ValueError, "blocks Googlebot"):
                release.probe({GUIDE: "2027-01-02"})

    def test_sitemap_still_rejects_stale_dates(self):
        xml = f"""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>{HOME}</loc><lastmod>2027-01-01</lastmod></url></urlset>"""
        with self.assertRaisesRegex(ValueError, "revision dates"):
            release.validate(xml, {HOME: "2027-01-02"})
