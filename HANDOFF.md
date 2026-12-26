# CU Twin Resume Brief

## Current state

- The sign-in UI uses a Supabase magic link rather than asking users to enter a code. The success message tells users they will be redirected back to CU Twin.
- Auth callback handlers are present at `src/app/auth/callback/route.ts` and `src/app/auth/confirm/route.ts`.
- The confirmation page says “CU on Tuesday, January 19th!” and the drop date is updated across the app UI in `src/App.tsx`.
- Matching and match reveals are still prototype UI, not live functionality.
- `cutwin.app` was registered through Porkbun. Resend's DKIM, SPF CNAME, and DMARC DNS records were added there; Resend verification has not yet been confirmed.
- Resend SMTP has not yet been configured in Supabase. No credentials or API keys belong in this repository.

## Next steps

- [ ] Confirm `cutwin.app` shows as **Verified** in Resend.
- [ ] Create a Resend API key and configure Supabase custom SMTP with `smtp.resend.com`, port `465`, username `resend`, and the API key as the password. Use a sender such as `signin@cutwin.app` with display name `CU Twin`.
- [ ] Check Supabase Auth URL Configuration: allow the local callback during development and `https://cutwin.app/auth/callback` when the app is hosted at that domain.
- [ ] Send a real magic-link email and test the full flow: delivery, callback/session creation, and redirects for new and returning users.
- [ ] With an authenticated test user and Gemini configured, test `/api/parse` with valid and invalid uploads.
- [ ] Customize the Supabase Magic Link email template while keeping `{{ .ConfirmationURL }}` as the link target.

## Validation and notes

- `npm run build` passes.
- A production smoke test returned HTTP 200 for `/` and HTTP 401 for unauthenticated `POST /api/parse`.
- A real email sign-in and authenticated Gemini parse have not been tested yet.
- There is no test script in `package.json`. `npx oxfmt --check src/App.tsx` reported formatting differences; no broad formatting changes were applied.
- Keep the generated Next.js guidance in `AGENTS.md`; Next.js may regenerate that block.
