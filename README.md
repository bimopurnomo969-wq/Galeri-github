# Nemu

## 1. GitHub
Ekstrak ZIP, buat repo baru, lalu **Add file → Upload files** dan pilih semua file (tanpa folder).

## 2. Supabase
Jalankan isi `schema.sql` di **SQL Editor**. Lalu buka **Advisors → Security** dan bereskan peringatan untuk tabel `repos`.

## 3. Netlify
1. **Add new project → Import from GitHub**, pilih repo. Pengaturan terbaca dari `netlify.toml`.
   Kalau situs lama sudah ada, cukup tautkan repo ke situs itu agar domain tetap.
2. Di **Environment variables** isi:
   - `SUPABASE_SECRET_KEY`: kunci `sb_secret_...` dari Supabase (tandai sebagai secret).
   - `GITHUB_TOKEN` (sangat disarankan; tanpa ini hanya sebagian kategori terambil tiap jam): fine-grained token, akses repo publik saja, tanpa izin tambahan.
3. **Trigger deploy**, lalu **Functions → sync → Run now**. Log yang benar: `tersimpan N`.

## Keamanan
- Jangan pernah menulis kunci `sb_secret_` atau token ke file. Kalau bocor, segera ganti.
- Aktifkan 2FA di GitHub, Netlify, dan Supabase.
- Kunci `sb_publishable_` di `app.js` memang publik; aman hanya jika langkah 2 sudah dijalankan.
