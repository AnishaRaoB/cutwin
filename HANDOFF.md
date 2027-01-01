# CU Twin: Resume and Action Plan

## Completed

### Application

- The landing page requests a Supabase sign-in link using `signInWithOtp`; it no longer asks users to type an emailed code. The success state says the link returns them to CU Twin.
- The app's three display fonts use Next.js self-hosting instead of a runtime Google Fonts CSS import, avoiding an external font stylesheet delaying the page's styles.
- `src/app/auth/callback/route.ts` exchanges Supabase's callback code for a session, then sends users with a profile to `/locked-in` and new users to `/upload`.
- `src/app/auth/confirm/route.ts` verifies `token_hash` links for the supported `signup` and `magiclink` types, then applies the same profile-based destination.
- The locked-in message is “CU on Tuesday, January 19th!” Drop-date copy was updated throughout `src/App.tsx`. Jan 18 signup deadlines were intentionally left alone.
- Matching and match reveals remain prototype UI; they are not implemented as live matching.

### Email domain

- Registered `cutwin.app` at Porkbun and kept Porkbun nameservers.
- Added Resend's DNS records in Porkbun for the root domain:
  - TXT host `resend._domainkey` (DKIM)
  - CNAME hosts `rsend` and `send` (Resend sending records)
  - TXT host `_dmarc` with `v=DMARC1; p=none;`
- The user has added these records, but Resend's **Verified** status has not been confirmed yet.
- No Porkbun mailbox is required to send auth emails. A sender such as `signin@cutwin.app` can be used after domain verification.
- No Resend API key or SMTP password is stored in this repository.

## Remaining work — perform in order

### 1. Verify the Resend domain

- In Resend, open **Domains → cutwin.app**.
- Confirm DKIM, SPF/sending records, and domain status are verified.
- If still pending, wait and retry verification. If it fails, compare each record's type, host, and content with Porkbun's DNS records; do not add duplicates.

**Done when:** Resend shows `cutwin.app` as **Verified**.

### 2. Configure Supabase to send through Resend

- In Resend, create an API key with sending access and keep it in a password manager.
- In the Supabase project, open **Authentication → SMTP Settings** and enable custom SMTP.
- Enter:
  - Host: `smtp.resend.com`
  - Port: `465`
  - Username: `resend`
  - Password: the Resend API key
  - Sender email: `signin@cutwin.app`
  - Sender name: `CU Twin`
- Save the settings. Do not put the API key in source code or commit it.

**Done when:** Supabase accepts the SMTP settings and is configured to send auth mail via Resend.

### 3. Check app URLs and the magic-link template

- In Supabase, open **Authentication → URL Configuration**.
- Allow the local callback `http://localhost:3000/auth/callback`.
- When the app is deployed on the purchased domain, set the production Site URL and allow `https://cutwin.app/auth/callback`. Add the actual deployment URL too if it differs.
- In **Authentication → Email Templates → Magic Link**, use CU Twin branding if desired and preserve `{{ .ConfirmationURL }}` as the sign-in link target.

**Done when:** the callback URL used by the app is allowlisted for both the environment being tested and production.

### 4. Test magic-link sign-in end to end

- Run the app locally with `npm run dev`, or use the deployed site.
- Request a link using a test Columbia/Barnard address.
- Confirm the message arrives with the expected sender and template; click it in the same browser where sign-in was requested.
- Confirm a new account reaches `/upload` and an account with an existing profile reaches `/locked-in`.
- Also try an expired or already-used link and confirm the user sees the app's auth-error state.

**Done when:** delivery, callback, session creation, and both profile redirects work with a real email.

### 5. Exercise the screenshot parsing API

- Sign in first and configure `GEMINI_API_KEY` locally; never commit secrets.
- Test `/api/parse` with one valid PNG/JPEG/WebP, then with an unsupported type and a payload over 4 MB.
- Expected checks: unauthenticated request → `401`; unsupported input → `400`; total image size over 4 MB → `413`; valid request → profile-shaped JSON.
- Use non-sensitive test screenshots. The valid case calls Gemini and has not yet been run end to end.

**Done when:** the valid and invalid cases return the expected response shapes/statuses with a signed-in test user.

### 6. Confirm the production domain points to the app

- Confirm `https://cutwin.app` serves the deployed application with HTTPS. The deployment provider and domain connection have not been confirmed in this work.
- If it does not, connect the domain in the app host's dashboard, add the host-provided DNS records in Porkbun without removing Resend's records, and wait for HTTPS provisioning.
- Re-test the production callback URL after deployment.

## Validation already performed

- `npm run build` passed after the auth and copy updates.
- Production smoke checks: `GET /` returned `200`; unauthenticated `POST /api/parse` returned `401`.
- Real email delivery and authenticated Gemini parsing remain untested.
- `package.json` has no test script. `npx oxfmt --check src/App.tsx` reported formatting differences; broad formatting changes were intentionally not made.
- Keep the generated Next.js guidance in `AGENTS.md`; Next.js may regenerate that block.

## Resume here

Start with **Remaining work → 1. Verify the Resend domain**. Do not request or record the user's Resend API key; have them enter it directly in Supabase when configuring SMTP.
