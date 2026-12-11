#!/usr/bin/env python3
from __future__ import annotations

import argparse
import http.server
import os
import re
import ssl
from functools import partial
from pathlib import Path


class SmokeRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Serve single byte ranges, as the deployed host does for audio seeking."""

    def send_head(self):
        self.byte_range = None
        path = Path(self.translate_path(self.path))
        range_header = self.headers.get("Range", "")
        if not range_header or not path.is_file():
            return super().send_head()

        # Ignore unsupported range syntax (including multipart ranges).
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header.strip())
        if not match or not any(match.groups()):
            return super().send_head()

        source = path.open("rb")
        stat = os.fstat(source.fileno())
        size = stat.st_size
        first, last = match.groups()
        start = int(first) if first else max(0, size - int(last))
        end = min(int(last), size - 1) if first and last else size - 1
        if start > end or start >= size:
            source.close()
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None

        self.byte_range = (start, end)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        self.end_headers()
        source.seek(start)
        return source

    def end_headers(self):
        if getattr(self, "byte_range", None) is None:
            self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def copyfile(self, source, outputfile):
        if self.byte_range is None:
            return super().copyfile(source, outputfile)
        remaining = self.byte_range[1] - self.byte_range[0] + 1
        while remaining:
            block = source.read(min(64 * 1024, remaining))
            if not block:
                break
            outputfile.write(block)
            remaining -= len(block)


def main() -> int:
    parser = argparse.ArgumentParser(description="Serve the smoke-test site over local HTTPS")
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--directory", type=Path, required=True)
    parser.add_argument("--cert", type=Path, required=True)
    parser.add_argument("--key", type=Path, required=True)
    args = parser.parse_args()

    handler = partial(SmokeRequestHandler, directory=str(args.directory))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certfile=args.cert, keyfile=args.key)
    server.socket = context.wrap_socket(server.socket, server_side=True)
    server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
