#!/usr/bin/env python3
"""Serve the game from this checkout on a dedicated loopback address."""

import argparse
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from urllib.error import URLError
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen
import webbrowser


ROOT = Path(__file__).resolve().parent.parent
HOST, PORT = "127.0.0.1", 8791
ORIGIN = f"http://{HOST}:{PORT}"
PLAY = ORIGIN + "/two/"
HEALTH = "/__mochi_quest_preview"
IDENTITY = {
    "preview": "mochi-quest-2",
    "checkout": sha256(str(ROOT).encode()).hexdigest(),
}
PAGES = {"/": "index.html", "/one/": "one/index.html", "/two/": "two/index.html"}
TOP_LEVEL = {
    "index.html", "library.css", "kagami-preview.html", "style.css",
    "actors.js", "atlas.js", "game.js", "landscape.js", "main.js",
    "sound.js", "ui.js",
}
MUSIC_MANIFEST = Path("audio/music/available.json")
MUSIC_FILES = json.loads((ROOT / MUSIC_MANIFEST).read_bytes())


def game_path(url):
    path = unquote(urlsplit(url).path)
    if path in PAGES:
        return PAGES[path]
    if not path.startswith("/"):
        return None
    names = path[1:].split("/")
    if any(not name or name.startswith(".") or "\\" in name for name in names):
        return None
    relative = Path(*names)
    suffix = relative.suffix
    if len(names) == 1:
        return relative if names[0] in TOP_LEVEL else None
    if names[0] == "assets" and suffix in {".webp", ".png", ".svg"}:
        return relative
    if names[0] == "audio":
        if relative in {Path("audio/CREDITS.txt"), MUSIC_MANIFEST}:
            return relative
        if names[1] == "music":
            return relative if len(names) == 3 and names[2] in MUSIC_FILES else None
        return relative if suffix == ".mp3" else None
    if names == ["one", "index.html"]:
        return relative
    if names[0] == "two":
        if len(names) == 2 and (names[1] == "index.html" or suffix in {".js", ".css"}):
            return relative
        if len(names) == 3 and names[1] == "vendor" and (names[2] == "THREE-LICENSE.txt" or suffix == ".js"):
            return relative
        if len(names) > 2 and names[1] == "assets" and suffix in {".webp", ".glb", ".hdr"}:
            return relative
    return None


class LocalPreview(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".glb": "model/gltf-binary",
    }

    def send_head(self):
        if self.headers.get("Host") != f"{HOST}:{PORT}":
            self.send_error(400)
            return None
        path = urlsplit(self.path).path
        if path == HEALTH:
            body = json.dumps(IDENTITY).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Access-Control-Allow-Origin", "null")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command == "GET":
                self.wfile.write(body)
            return None
        if path in ("/one", "/two"):
            self.send_response(308)
            self.send_header("Location", path + "/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if self.translate_path(self.path) is None:
            self.send_error(404)
            return None
        return super().send_head()

    def translate_path(self, url):
        relative = game_path(url)
        if relative is None:
            return None
        path = ROOT / relative
        # A clean checkout can already have the approved encodes staged by the
        # production build. Use those files while developing against source.
        if not path.is_file() and path.suffix == ".mp3" and path.parent == ROOT / "audio/music":
            path = ROOT / "dist" / relative
        if not path.is_file() or path.resolve() != path:
            return None
        return str(path)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()


class PreviewServer(ThreadingHTTPServer):
    request_queue_size = 128


def same_checkout_running():
    try:
        with urlopen(ORIGIN + HEALTH, timeout=1) as response:
            return json.loads(response.read(1024)) == IDENTITY
    except (OSError, URLError, ValueError):
        return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true", help="open the game in the default browser")
    args = parser.parse_args()
    try:
        server = PreviewServer((HOST, PORT), LocalPreview)
    except OSError as error:
        if not same_checkout_running():
            parser.exit(1, f"Mochi Quest 2 を起動できませんでした。{ORIGIN} の使用状況を確認してください。\n{error}\n")
        print(PLAY, flush=True)
        if args.open:
            webbrowser.open(PLAY)
        return
    with server:
        print(f"Mochi Quest 2　{PLAY}\n終了するには Ctrl+C を押してください。", flush=True)
        if args.open:
            webbrowser.open(PLAY)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
