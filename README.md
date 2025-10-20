
# Lesson Feedback (Next.js, Pages Router)

- Auto-loads Contacts & Curriculum from published CSVs (with runtime env fallback via `/api/public-env`).
- Robust CSV parsing; cache-busted fetches; strand normalization.
- Optional sheet auto-refresh; Contacts Admin (merge/replace/remember link); search.
- Login: password + tutor selection/typing; cookie now sets `Secure` **only in production** (fixes local login).
- Email sending via Nodemailer; adds Year focus, Tutor, sign-off, contact line.
- Student dropdown alphabetized + search; year selection **not restricted** by student.
- Export sent emails (CSV). Mobile-friendly layout.

## Env vars
See `.env.example`. In development on `http://localhost`, cookies are set **without** `Secure` so login works; in production they include `Secure`.

## Routes
- `/` app, `/login` login
- `/api/login`, `/api/logout`, `/api/public-env`, `/api/send-feedback`, `/api/health`
