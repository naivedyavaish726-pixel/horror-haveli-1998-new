"""Zero-dependency local HTTP server for Desi Horror: Haveli 1998.
Serves the game on localhost and your local Wi-Fi IP for instant phone/tablet testing.
"""
import http.server
import os
import socket
import socketserver
import webbrowser

PORT = 8080
ROOT = os.path.dirname(os.path.abspath(__file__))


def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)


class ThreadedServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    with ThreadedServer(("0.0.0.0", PORT), Handler) as httpd:
        lan_ip = get_lan_ip()
        print("=" * 56)
        print("  Desi Horror: Haveli 1998 — Local Dev Server")
        print(f"  Desktop:      http://localhost:{PORT}")
        print(f"  Phone/Tablet: http://{lan_ip}:{PORT}  (same Wi-Fi)")
        print("  Press Ctrl+C to stop.")
        print("=" * 56)
        if not os.environ.get("NO_BROWSER"):
            webbrowser.open(f"http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
