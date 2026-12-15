# Unique Boutique Admin — Next.js

This folder contains the admin application only. It is intended to sit beside the
existing storefront folders in the main project.

## Structure

- `app/` — Next.js App Router pages and API Route Handlers
- `app/(admin)/` — protected admin pages
- `app/login/` — admin login page
- `app/api/` — admin API endpoints
- `lib/` — database, authentication, catalog and HTTP helpers
- `src/` — existing admin UI components, styles, API client and auth provider
- `public/` — admin public assets

## Run

From this `admin` directory:

```bash
npm install
npm run dev
```

The package scripts load `../.env.local`, matching the environment-file location
assumed by the uploaded project. If your main project uses a different filename,
update the `--env-file` path in `package.json` to point to that file.

Required environment variables include the same values used by the existing admin
backend, especially `DATABASE_URL`, `DATABASE_SSL`, and `AUTH_SESSION_SECRET`.
Do not commit environment files or passwords.

## Important migration note

The uploaded archive contained both the original Express/Vite implementation and
a partially converted Next.js implementation. This package keeps the Next.js
application and its required UI modules, and excludes generated `.next` output,
Vite frontend files, and the old standalone Express server from the runnable
folder. Keep your original archive as a backup until you have tested every admin
workflow against your database.

The image upload handler retains JPEG, PNG, WebP and AVIF signature checks from
the original Express implementation.
