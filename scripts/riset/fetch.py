#!/usr/bin/env python3
"""Ambil metadata & transkrip tautan untuk korpus All Three.

Pemakaian:
  python scripts/riset/fetch.py <url>... [--json] [--kirim <base> <projectId> <editKey>]
  python scripts/riset/fetch.py --selftest

Stdlib saja. Transkrip YouTube memakai youtube_transcript_api atau yt-dlp bila terpasang.
"""

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"


def detect_source(url):
    try:
        u = urllib.parse.urlparse(url.strip())
    except ValueError:
        return None
    if u.scheme not in ("http", "https"):
        return None
    host = re.sub(r"^(www|m|mobile)\.", "", (u.hostname or "").lower())
    path = u.path or ""
    if host == "youtu.be":
        return "youtube" if re.match(r"^/[A-Za-z0-9_-]{11}", path) else None
    if host == "youtube.com":
        qs = urllib.parse.parse_qs(u.query)
        v = (qs.get("v") or [""])[0]
        if path == "/watch" and re.fullmatch(r"[A-Za-z0-9_-]{11}", v):
            return "youtube"
        if re.match(r"^/(shorts|live|embed|v)/[A-Za-z0-9_-]{11}", path):
            return "youtube"
        return None
    if host in ("tiktok.com", "vm.tiktok.com", "vt.tiktok.com"):
        if re.match(r"^/@[^/]+/video/\d+", path) or re.fullmatch(r"/[A-Za-z0-9_-]{5,}/?", path):
            return "tiktok"
        return None
    if host in ("x.com", "twitter.com"):
        if re.match(r"^/[^/]+/status/\d+", path) or re.match(r"^/i/web/status/\d+", path):
            return "x"
        return None
    return None


def youtube_id(url):
    u = urllib.parse.urlparse(url.strip())
    host = re.sub(r"^(www|m|mobile)\.", "", (u.hostname or "").lower())
    if host == "youtu.be":
        m = re.match(r"^/([A-Za-z0-9_-]{11})", u.path)
        return m.group(1) if m else None
    qs = urllib.parse.parse_qs(u.query)
    if u.path == "/watch" and qs.get("v"):
        return qs["v"][0]
    m = re.match(r"^/(?:shorts|live|embed|v)/([A-Za-z0-9_-]{11})", u.path)
    return m.group(1) if m else None


def _get(url, timeout=10, as_json=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(1024 * 1024)
    text = raw.decode("utf-8", "replace")
    return json.loads(text) if as_json else text


def extract_tweet_text(html_text):
    m = re.search(r"<p[^>]*>(.*?)</p>", html_text or "", re.S | re.I)
    if not m:
        return ""
    s = re.sub(r"<br\s*/?>", "\n", m.group(1), flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = re.sub(r"[ \t]+\n", "\n", s)
    s = re.sub(r"\n{3,}", "\n\n", s).strip()
    return s[:20000]


def parse_json3(text):
    data = json.loads(text)
    out = []
    for ev in data.get("events", []):
        segs = ev.get("segs") or []
        out.append("".join(s.get("utf8", "") for s in segs))
    return re.sub(r"\s+", " ", " ".join(out)).strip()


VTT_TS = re.compile(r"^\d{2}:\d{2}:\d{2}\.\d{3}\s+-->")


def parse_vtt(text):
    lines = []
    for raw in (text or "").splitlines():
        s = raw.strip()
        if not s or s.upper().startswith("WEBVTT") or s.startswith("NOTE") or VTT_TS.match(s):
            continue
        if re.fullmatch(r"\d+", s):
            continue
        s = re.sub(r"<[^>]+>", "", s)
        s = html.unescape(s).strip()
        if not s or re.fullmatch(r"\d{2}:\d{2}:\d{2}[.,]\d{3}", s):
            continue
        if lines and lines[-1] == s:
            continue
        lines.append(s)
    return re.sub(r"\s+", " ", " ".join(lines)).strip()


def youtube_transcript(video_id, url):
    # 1) youtube_transcript_api (opsional)
    try:
        from youtube_transcript_api import YouTubeTranscriptApi  # type: ignore

        try:
            api = YouTubeTranscriptApi()
            fetched = api.fetch(video_id, languages=["id", "en"])
            segments = [getattr(seg, "text", "") for seg in fetched]
        except AttributeError:
            segments = [seg.get("text", "") for seg in YouTubeTranscriptApi.get_transcript(video_id, languages=["id", "en"])]
        return re.sub(r"\s+", " ", " ".join(segments)).strip()
    except ImportError:
        pass
    except Exception as exc:  # API berubah / video tanpa transkrip
        print(f"peringatan: youtube_transcript_api gagal: {exc}", file=sys.stderr)

    # 2) yt-dlp (opsional)
    exe = shutil.which("yt-dlp")
    if not exe:
        return ""
    with tempfile.TemporaryDirectory() as tmp:
        cmd = [
            exe,
            "--skip-download",
            "--write-subs",
            "--write-auto-subs",
            "--sub-langs",
            "id.*,en.*",
            "--sub-format",
            "json3/vtt",
            "--no-warnings",
            "-o",
            os.path.join(tmp, "%(id)s.%(ext)s"),
            url,
        ]
        try:
            subprocess.run(cmd, capture_output=True, timeout=90, encoding="utf-8", errors="replace")
        except Exception as exc:
            print(f"peringatan: yt-dlp gagal: {exc}", file=sys.stderr)
            return ""
        files = sorted(os.listdir(tmp))
        for name in files:
            path = os.path.join(tmp, name)
            with open(path, encoding="utf-8", errors="replace") as f:
                raw = f.read()
            if name.endswith(".json3"):
                try:
                    return parse_json3(raw)
                except Exception:
                    continue
            if name.endswith(".vtt"):
                return parse_vtt(raw)
    return ""


def fetch_item(url):
    source = detect_source(url)
    if not source:
        return {"url": url, "error": "Hanya tautan YouTube, TikTok, atau X yang dikenali."}
    try:
        if source == "youtube":
            d = _get(f"https://www.youtube.com/oembed?url={urllib.parse.quote(url, safe='')}&format=json", as_json=True)
            vid = youtube_id(url)
            body = youtube_transcript(vid, url) if vid else ""
            return {"url": url, "source": "youtube", "author": d.get("author_name"), "title": d.get("title"), "body": body}
        if source == "x":
            d = _get(f"https://publish.twitter.com/oembed?url={urllib.parse.quote(url, safe='')}&omit_script=1", as_json=True)
            return {"url": url, "source": "x", "author": d.get("author_name"), "title": None, "body": extract_tweet_text(d.get("html", ""))}
        if source == "tiktok":
            d = _get(f"https://www.tiktok.com/oembed?url={urllib.parse.quote(url, safe='')}", as_json=True)
            return {"url": url, "source": "tiktok", "author": d.get("author_name"), "title": d.get("title"), "body": ""}
    except Exception as exc:
        return {"url": url, "error": f"Gagal mengambil metadata: {exc}"}
    return {"url": url, "error": "Sumber tidak dikenali."}


def kirim(base, project_id, edit_key, items):
    endpoint = f"{base.rstrip('/')}/api/projects/{project_id}/korpus"
    payload = json.dumps({"editKey": edit_key, "items": items}).encode("utf-8")
    req = urllib.request.Request(endpoint, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def selftest():
    assert detect_source("https://www.youtube.com/watch?v=dQw4w9WgXcQ") == "youtube"
    assert detect_source("https://youtu.be/dQw4w9WgXcQ") == "youtube"
    assert detect_source("https://www.youtube.com/watch?v=pendek") is None
    assert detect_source("https://www.tiktok.com/@a/video/123") == "tiktok"
    assert detect_source("https://x.com/jack/status/20") == "x"
    assert detect_source("javascript:alert(1)") is None
    assert youtube_id("https://youtu.be/dQw4w9WgXcQ") == "dQw4w9WgXcQ"
    assert youtube_id("https://www.youtube.com/shorts/abcdefghijk") == "abcdefghijk"

    j = json.dumps({"events": [{"segs": [{"utf8": "halo "}, {"utf8": "dunia"}]}, {"segs": [{"utf8": "\nbaris dua"}]}]})
    assert parse_json3(j) == "halo dunia baris dua"
    vtt = "WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n<v Budi>Halo <c>semua</c>\n\n00:00:03.000 --> 00:00:05.000\nHalo semua\n\n00:00:05.000 --> 00:00:07.000\nbaris dua\n"
    assert parse_vtt(vtt) == "Halo semua baris dua"

    tw = '<blockquote class="twitter-tweet"><p lang="en">just setting up my twttr &amp; test<br>baris 2</p>&mdash; jack</blockquote>'
    assert extract_tweet_text(tw) == "just setting up my twttr & test\nbaris 2"
    print("selftest ok")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Ambil metadata/transkrip tautan untuk korpus All Three.")
    ap.add_argument("urls", nargs="*", help="Tautan YouTube, TikTok, atau X")
    ap.add_argument("--json", action="store_true", help="Cetak JSON")
    ap.add_argument("--kirim", nargs=3, metavar=("BASE", "PROJECT_ID", "EDIT_KEY"), help="Kirim hasil ke API korpus")
    ap.add_argument("--selftest", action="store_true", help="Uji parser tanpa jaringan")
    args = ap.parse_args(argv)

    if args.selftest:
        selftest()
        return 0
    if not args.urls:
        ap.error("butuh minimal satu URL (atau --selftest)")

    items = []
    gagal = 0
    for url in args.urls:
        res = fetch_item(url)
        if res.get("error"):
            gagal += 1
            print(f"{url}: {res['error']}", file=sys.stderr)
        else:
            items.append({k: v for k, v in res.items() if v is not None or k in ("author", "title")})

    if args.kirim and items:
        try:
            hasil = kirim(args.kirim[0], args.kirim[1], args.kirim[2], items)
            print(f"terkirim: {len(hasil.get('created', []))} item")
        except Exception as exc:
            print(f"gagal mengirim ke API: {exc}", file=sys.stderr)
            return 1
    elif args.json:
        print(json.dumps(items, ensure_ascii=False, indent=2))
    else:
        for it in items:
            print(f"- [{it.get('source')}] {it.get('title') or '(tanpa judul)'} — {it.get('author') or '?'}")
            if it.get("body"):
                print(f"  teks: {len(it['body'])} karakter")
            else:
                print("  teks: (kosong — tempel manual atau pasang youtube_transcript_api/yt-dlp)")

    return 1 if gagal and not items else 0


if __name__ == "__main__":
    sys.exit(main())
