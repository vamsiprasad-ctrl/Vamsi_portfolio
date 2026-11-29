from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

class PortfolioHandler(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        body = (Path(self.directory) / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

if __name__ == "__main__":
    from functools import partial
    handler = partial(PortfolioHandler, directory=str(Path(__file__).parent / "portfolio"))
    ThreadingHTTPServer(("127.0.0.1", 4818), handler).serve_forever()
