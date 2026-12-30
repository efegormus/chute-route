import http.server,os
os.chdir('www')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={'.html':'text/html','.js':'text/javascript','.css':'text/css'}
    def log_message(self,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8124),H).serve_forever()
