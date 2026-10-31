#!/usr/bin/env python3
"""Fetch a Chinese classic's raw text from Wikisource for word-for-word quote checks.
(ctext.org blocks automated access; Wikisource's API does not.)

Usage:
  python3 fetch_classic.py "莊子/知北遊" --find "每下愈況"
  python3 fetch_classic.py "道德經 (王弼本)" --find "上善若水" --context 120
  python3 fetch_classic.py --search "清輕者上為天 列子"     # which page contains a line (add the book name)
  python3 fetch_classic.py "列子/天瑞篇" --save /tmp/liezi.txt

Titles are the Wikisource page names (traditional characters). Search terms work best in traditional too.
"""
import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://zh.wikisource.org/w/api.php"
RAW = "https://zh.wikisource.org/w/index.php"
UA = {"User-Agent": "vibe-zhishi-research/1.0 (fact-checking quotes)"}


def get(url, params, tries=3):
    req = urllib.request.Request(url + "?" + urllib.parse.urlencode(params), headers=UA)
    for k in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, OSError) as e:  # flaky TLS / network: retry, then give up cleanly
            if k == tries - 1:
                print(f"network error after {tries} tries: {e}", file=sys.stderr)
                sys.exit(3)
            time.sleep(1.5 * (k + 1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("title", nargs="?")
    ap.add_argument("--find", action="append", default=[], help="print the text around each match (repeatable)")
    ap.add_argument("--context", type=int, default=80)
    ap.add_argument("--search", help="full-text search across Wikisource")
    ap.add_argument("--save", help="write the raw page text to this file")
    a = ap.parse_args()

    if a.search:
        data = json.loads(get(API, {"action": "query", "list": "search", "srsearch": a.search, "format": "json", "srlimit": 10}))
        for hit in data["query"]["search"]:
            print(hit["title"])
        return
    if not a.title:
        ap.error("give a page title or --search")

    try:
        text = get(RAW, {"title": a.title, "action": "raw"})
    except urllib.error.HTTPError as e:
        print(f"page not found ({e.code}): {a.title} — try --search with a line plus the book name", file=sys.stderr)
        sys.exit(2)
    if text.lstrip().startswith("<!DOCTYPE html") or "Wikimedia Error" in text[:500]:
        print(f"page not found: {a.title} — try --search to find the exact title", file=sys.stderr)
        sys.exit(2)
    if a.save:
        open(a.save, "w", encoding="utf-8").write(text)
        print(f"saved {len(text)} chars to {a.save}")
    if not a.find and not a.save:
        print(text[:1500])
    for term in a.find:
        i = text.find(term)
        if i < 0:
            print(f"--- '{term}': NOT FOUND (check simplified vs traditional characters)")
            continue
        n = text.count(term)
        print(f"--- '{term}' ({n} match{'es' if n > 1 else ''}; first shown)")
        print(text[max(0, i - a.context): i + len(term) + a.context].replace("\n", " "))


if __name__ == "__main__":
    main()
