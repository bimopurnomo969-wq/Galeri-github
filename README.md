# Nemu (GitHub + Supabase, tanpa Netlify)

1. **Supabase:** SQL Editor, tempel isi `schema.sql`, Run.
2. **GitHub:** repo publik, upload semua file.
3. **Workflow:** Add file → Create new file → `.github/workflows/sync.yml`, tempel isinya.
4. **Secret:** Settings → Secrets and variables → Actions → `SUPABASE_SECRET_KEY` (`sb_secret_...`).
5. **Pages:** Settings → Pages → Source: **GitHub Actions** (bukan branch).
6. **Jalankan:** Actions → sync → Run workflow. Log yang benar: `tersimpan N`.

Jangan tulis kunci rahasia ke file. Aktifkan 2FA. Jadwal GitHub bisa terlambat dan mati setelah 60 hari tanpa aktivitas.
