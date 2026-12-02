import http.server, urllib.request, urllib.parse, urllib.error, os, json, time, threading, webbrowser, sqlite3, hashlib, secrets, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))

def read_env():
    d = {}
    try:
        for l in open('.env', encoding='utf-8'):
            l = l.strip()
            if l and not l.startswith('#') and '=' in l:
                k, v = l.split('=', 1)
                d[k.strip()] = v.strip().strip('"\'')
    except FileNotFoundError:
        pass
    return d

E = read_env()
KEY = E.get('TMDB_API_KEY') or os.environ.get('TMDB_API_KEY', '')

import os
PORT = int(os.environ.get('PORT', 8080))
HOST = '0.0.0.0' # faqat shu kompyuterdan; boshqalarga ochish uchun .env ga HOST=0.0.0.0
CACHE = {}
OK = ('movie/', 'trending/', 'discover/', 'search/', 'genre/')
DB = 'msm.db'
LOCK = threading.Lock()
RATE = {}
SEC = {
 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Cross-Origin-Opener-Policy': 'same-origin',
 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://image.tmdb.org https://archive.org https://*.archive.org; frame-src https://www.youtube.com https://archive.org https://*.archive.org; connect-src 'self' https://archive.org https://*.archive.org; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}

def rate(ip, n=12, win=300):
    t = time.time()
    L = [x for x in RATE.get(ip, []) if t - x < win]
    L.append(t)
    RATE[ip] = L
    return len(L) <= n

def db():
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    return c

def init_db():
    c = db()
    c.executescript('''
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, salt TEXT, pw TEXT, created REAL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER, created REAL);
    CREATE TABLE IF NOT EXISTS likes(uid INTEGER, mid TEXT, data TEXT, created REAL, PRIMARY KEY(uid, mid));
    ''')
    c.commit(); c.close()

def hp(pw, salt):
    return hashlib.pbkdf2_hmac('sha256', pw.encode(), bytes.fromhex(salt), 200000).hex()

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        for k, v in SEC.items():
            self.send_header(k, v)
        if self.path.startswith('/api/'):
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def out(self, code, obj):
        b = obj if isinstance(obj, bytes) else json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def user(self):
        a = self.headers.get('Authorization', '')
        if not a.startswith('Bearer '):
            return None
        c = db()
        r = c.execute('SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=? AND s.created>?', (a[7:], time.time() - 30 * 86400)).fetchone()
        c.close()
        return dict(r) if r else None

    def body(self):
        try:
            n = int(self.headers.get('Content-Length', 0))
            return json.loads(self.rfile.read(min(n, 100000)) or b'{}')
        except Exception:
            return {}

    def do_GET(self):
        path = self.path.split('?')[0]
        if path.startswith('/api/tmdb/') or (path.startswith('/api/') and path[5:].startswith(OK)):
            return self.tmdb()
        if path == '/api/auth/me':
            u = self.user()
            return self.out(200 if u else 401, {'user': u} if u else {'error': 'kirmagan'})
        if path == '/api/likes':
            u = self.user()
            if not u:
                return self.out(401, {'error': 'kirmagan'})
            c = db()
            rows = c.execute('SELECT data FROM likes WHERE uid=? ORDER BY created DESC', (u['id'],)).fetchall()
            c.close()
            return self.out(200, {'items': [json.loads(r['data']) for r in rows]})
        if path == '/api/likecounts':
            ids = [i for i in urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get('ids', [''])[0].split(',') if re.fullmatch(r't\d+', i)][:80]
            c = db()
            res = {}
            for i in ids:
                res[i] = c.execute('SELECT COUNT(*) FROM likes WHERE mid=?', (i,)).fetchone()[0]
            c.close()
            return self.out(200, res)
        if path.startswith('/api/'):
            return self.out(404, {'error': 'yo\'q'})
        if any(p.startswith('.') for p in path.split('/')) or path.endswith(('server.py', '.db', '.bat', '-journal')):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        if path in ('/api/auth/register', '/api/auth/login') and not rate(self.client_address[0]):
            return self.out(429, {'error': 'Juda ko\'p urinish. 5 daqiqadan keyin qayta urinib ko\'ring'})
        d = self.body()
        if path == '/api/auth/register':
            name = str(d.get('name', '')).strip()[:40]
            email = str(d.get('email', '')).strip().lower()[:100]
            pw = str(d.get('password', ''))
            if len(name) < 2:
                return self.out(400, {'error': 'Ism kamida 2 ta belgi bo\'lsin'})
            if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
                return self.out(400, {'error': 'Email noto\'g\'ri'})
            if len(pw) < 8 or not re.search(r'[A-Za-z]', pw) or not re.search(r'\d', pw) or len(pw) > 200:
                return self.out(400, {'error': 'Parol kamida 8 ta belgi, harf va raqamdan iborat bo\'lsin'})
            salt = secrets.token_hex(16)
            with LOCK:
                c = db()
                try:
                    cur = c.execute('INSERT INTO users(name,email,salt,pw,created) VALUES(?,?,?,?,?)', (name, email, salt, hp(pw, salt), time.time()))
                except sqlite3.IntegrityError:
                    c.close()
                    return self.out(409, {'error': 'Bu email allaqachon ro\'yxatdan o\'tgan'})
                tok = secrets.token_hex(32)
                c.execute('INSERT INTO sessions VALUES(?,?,?)', (tok, cur.lastrowid, time.time()))
                c.commit(); c.close()
            return self.out(200, {'token': tok, 'user': {'id': cur.lastrowid, 'name': name, 'email': email}})
        if path == '/api/auth/login':
            email = str(d.get('email', '')).strip().lower()
            c = db()
            r = c.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()
            if not r or not secrets.compare_digest(r['pw'], hp(str(d.get('password', '')), r['salt'])):
                c.close()
                time.sleep(0.5)
                return self.out(401, {'error': 'Email yoki parol noto\'g\'ri'})
            tok = secrets.token_hex(32)
            c.execute('INSERT INTO sessions VALUES(?,?,?)', (tok, r['id'], time.time()))
            c.commit(); c.close()
            return self.out(200, {'token': tok, 'user': {'id': r['id'], 'name': r['name'], 'email': r['email']}})
        if path == '/api/auth/logout':
            a = self.headers.get('Authorization', '')[7:]
            c = db(); c.execute('DELETE FROM sessions WHERE token=?', (a,)); c.commit(); c.close()
            return self.out(200, {'ok': True})
        if path == '/api/like':
            u = self.user()
            if not u:
                return self.out(401, {'error': 'kirmagan'})
            m = d.get('movie') or {}
            mid = str(m.get('id', ''))
            if not re.fullmatch(r't\d+', mid):
                return self.out(400, {'error': 'xato'})
            keep = {k: (m.get(k)[:1500] if isinstance(m.get(k), str) else m.get(k)) for k in ('id', 'rid', 'src', 'title', 'about', 'poster', 'back', 'rate', 'year')}
            with LOCK:
                c = db()
                ex = c.execute('SELECT 1 FROM likes WHERE uid=? AND mid=?', (u['id'], mid)).fetchone()
                if ex:
                    c.execute('DELETE FROM likes WHERE uid=? AND mid=?', (u['id'], mid))
                else:
                    c.execute('INSERT INTO likes VALUES(?,?,?,?)', (u['id'], mid, json.dumps(keep), time.time()))
                c.commit()
                n = c.execute('SELECT COUNT(*) FROM likes WHERE mid=?', (mid,)).fetchone()[0]
                c.close()
            return self.out(200, {'liked': not ex, 'count': n})
        return self.out(404, {'error': 'yo\'q'})

    def tmdb(self):
        if not KEY:
            return self.out(500, {'error': ".env faylida TMDB_API_KEY yozilmagan"})
        u = urllib.parse.urlparse(self.path)
        p = u.path[5:]
        if p.startswith('tmdb/'):
            p = p[5:]
        if not p.startswith(OK):
            return self.out(404, {'error': 'yo\'q'})
        hit = CACHE.get(self.path)
        if hit and time.time() - hit[0] < 300:
            return self.out(200, hit[1])
        url = 'https://api.themoviedb.org/3/' + p + '?' + u.query
        hdr = {'Accept': 'application/json'}
        if len(KEY) > 40:
            hdr['Authorization'] = 'Bearer ' + KEY
        else:
            url += '&api_key=' + KEY
        try:
            body = urllib.request.urlopen(urllib.request.Request(url, headers=hdr), timeout=15).read()
            CACHE[self.path] = (time.time(), body)
            self.out(200, body)
        except urllib.error.HTTPError as e:
            self.out(e.code, e.read())
        except Exception as e:
            self.out(502, {'error': str(e)})

    def log_message(self, *a):
        pass

init_db()
if not KEY:
    print('DIQQAT: .env faylida TMDB_API_KEY yo\'q. Kalitni yozing va serverni qayta ishga tushiring.')
srv = http.server.ThreadingHTTPServer((HOST, PORT), H)
url = 'http://localhost:%d' % PORT
print('MSM ishlayapti:', url, '(to\'xtatish: Ctrl+C)')
threading.Timer(1, lambda: webbrowser.open(url)).start()
srv.serve_forever()
