# MSM Premium
1. `.env` ichiga TMDB API kalitini yozing: TMDB_API_KEY=... (themoviedb.org/settings/api)
2. `python server.py` (Windows: start.bat). Brauzer o'zi ochiladi.
3. Foydalanuvchilar va yoqtirishlar `msm.db` (SQLite) faylida saqlanadi — bu faylni hech kimga yubormang.

Sahifalar: Bosh sahifa, Bepul filmlar (to'liq, public domain), Kinolar (filter), Jangari, Multfilmlar, Yoqqanlar, Kirish, Ro'yxatdan o'tish, Qidiruv.
Video (treyler) faqat kirgan foydalanuvchiga ochiladi.
Xavfsizlik: parol xeshi (PBKDF2), kirishga urinish limiti, 30 kunlik sessiya, CSP va boshqa himoya sarlavhalari. Server faqat shu kompyuterga ochiq (127.0.0.1); boshqalarga ochish uchun .env ga HOST=0.0.0.0 yozing.
