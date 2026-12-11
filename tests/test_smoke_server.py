import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from email import message_from_bytes


spec = importlib.util.spec_from_file_location(
    "smoke_server", Path(__file__).resolve().parents[1] / "scripts/serve_smoke_https.py"
)
smoke_server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke_server)


class QuietHandler(smoke_server.SmokeRequestHandler):
    def log_message(self, *args):
        pass


class Exchange:
    """A socket substitute that exercises the handler's HTTP parsing and output."""

    def __init__(self, request):
        self.request = io.BytesIO(request)
        self.response = bytearray()

    def makefile(self, *args):
        return self.request

    def sendall(self, data):
        self.response.extend(data)


class SmokeServerTests(unittest.TestCase):
    def request(self, range_header=None, method="GET", path="/audio.mp3"):
        headers = f"Range: {range_header}\r\n" if range_header else ""
        exchange = Exchange(
            f"{method} {path} HTTP/1.1\r\nHost: localhost\r\n{headers}Connection: close\r\n\r\n".encode()
        )
        with tempfile.TemporaryDirectory() as directory:
            Path(directory, "audio.mp3").write_bytes(b"0123456789")
            QuietHandler(exchange, ("127.0.0.1", 0), None, directory=directory)
        head, body = bytes(exchange.response).split(b"\r\n\r\n", 1)
        status, headers = head.split(b"\r\n", 1)
        return int(status.split()[1]), message_from_bytes(headers), body

    def test_full_file_and_missing_file(self):
        status, headers, body = self.request()
        self.assertEqual((status, headers["Content-Length"], body), (200, "10", b"0123456789"))
        self.assertEqual(self.request(path="/missing.mp3")[0], 404)

    def test_byte_ranges_and_head(self):
        for value, content_range, body in [
            ("bytes=0-1", "bytes 0-1/10", b"01"),
            ("bytes=4-", "bytes 4-9/10", b"456789"),
            ("bytes=-3", "bytes 7-9/10", b"789"),
            ("bytes=8-99", "bytes 8-9/10", b"89"),
        ]:
            with self.subTest(value=value):
                status, headers, actual = self.request(value)
                self.assertEqual(status, 206)
                self.assertEqual(headers["Content-Range"], content_range)
                self.assertEqual(int(headers["Content-Length"]), len(body))
                self.assertEqual(actual, body)
        status, headers, body = self.request("bytes=0-1", method="HEAD")
        self.assertEqual((status, headers["Content-Length"], body), (206, "2", b""))

    def test_unsatisfiable_and_unsupported_ranges(self):
        for value in ["bytes=10-", "bytes=4-2", "bytes=-0"]:
            status, headers, body = self.request(value)
            self.assertEqual((status, headers["Content-Range"], body), (416, "bytes */10", b""))
        for value in ["bytes=bad", "bytes=0-1,4-5"]:
            self.assertEqual(self.request(value)[0], 200)


if __name__ == "__main__":
    unittest.main()
