import http.server, functools, os
WWW = os.environ.get('WWW') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www') # WWW=folder checks another copy of the game
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png'}
    def log_message(self, *a): pass
if __name__ == '__main__': http.server.ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('PORT', 8124))), functools.partial(H, directory=WWW)).serve_forever()
