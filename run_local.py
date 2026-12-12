#!/usr/bin/env python3
"""Launch Legends of the Seven Seas on this computer only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

ROOT = Path(__file__).resolve().parent


def create_server():
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    return ThreadingHTTPServer(("127.0.0.1", 0), handler)


def main():
    server = create_server()
    url = f"http://127.0.0.1:{server.server_port}/index.html"
    print("Legends of the Seven Seas is running locally.")
    print(f"Browser address: {url}")
    print("Keep this window open while you play. Press Ctrl+C to stop the local server.")
    webbrowser.open_new_tab(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping the game server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
