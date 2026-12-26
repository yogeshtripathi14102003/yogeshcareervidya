# CareerVidya — Project Structure

Two apps in one repo, deployed together with Docker Compose.

```
careervidyabackend/   Express API (Node 20, MongoDB, Redis optional)
careervidyanext/      Next.js 15 website + admin + counsellor dashboards
deploy/               nginx config + deploy script used by CI/CD
docker-compose.yml    api + web + redis + nginx
.github/workflows/    CI/CD (lint, build, smoke test, images, deploy to VPS)
```

---

## Backend (`careervidyabackend/`)

```
server.js                    entry (just imports src/server.js)
src/
  server.js                  env -> DB -> queues -> HTTP + Socket.IO -> cron jobs, graceful shutdown
  app.js                     middleware order: security -> parsing -> rate limit -> sanitize -> auth -> modules -> errors
  config/                    env.js (validated .env), db.js, redis.js, cors.js, session.js, logger.js
  common/
    middlewares/             auth, role guards, rate limits (Redis), validate (zod), sanitize, errors,
                             upload (Cloudinary; files of a failed request are deleted automatically)
    services/
      messaging/             SMS + WhatsApp (Twilio), email (SMTP), OTP engine, message templates
      cache.service.js       Redis/memory read-through cache
      queue.service.js       BullMQ jobs (in-process fallback without Redis)
      kv.service.js          Redis/memory key-value with TTL
    utils/                   ApiError, ApiResponse, asyncHandler, phone (E.164), crypto,
                             zod.js (objectId, idParam, optional(), formBoolean/formNumber/formDate for multipart), html.js (escapeHtml for emails)
  modules/
    index.js                 module registry — mount ORDER matters, `lead` must stay last
    <name>/
      <name>.routes.js       URLs + guards + validation
      <name>.controller.js   HTTP only (req/res)
      <name>.service.js      business logic (no req/res)
      <name>.validation.js   zod schemas (whitelists the fields a request may send)
      index.js               { name, basePath, router }
  jobs/                      cron automation (follow-ups, lead scoring)
scripts/                     check, smoke test, module generator
models/                      Mongoose models (shared by modules)
utilities/                   shared engines: lead scoring/assignment, follow-up automation, report generator, templates
multer.js, config/localMulter.js   upload storage (Cloudinary / local disk) with a safe file-type allowlist
```

**All API routes live in `src/modules`** (36 modules). Two kinds:

- **Fully refactored** (routes → controller → service → zod validation): health, otp, callback, video, offer, notification,
  contact (`/getintouch`), banner, ourstudent, slot, coupon, qa, job (`/addjob`), application (`/resume`), ticket (`/tickat`),
  admissionFee (`/admissionfess`), location (`/states`, `/districts`), compare, visitor (`/track`…), securityConfig, employee, report.
- **Moved, logic unchanged** (routes + controller, guards audited): auth, team, analytics, leadAdmission (`/ad`), newsletter,
  course, university, review, blog, admission (`/admissions`), specialization, counselor, manageTeam (`/manage`), lead.
  Next step for each: extract a `<name>.service.js` + `<name>.validation.js` like the refactored ones.

### Adding a module

```bash
cd careervidyabackend
npm run make:module -- courseFee            # -> /api/v1/course-fee
npm run make:module -- banner --base /api/v1/banner
```

This creates the five files and registers the module. It is inserted before `lead` in `MODULES` automatically.

### Route guards

```js
import { guards } from "../../common/middlewares/role.middleware.js";
router.get("/", ctrl.list);                                  // public
router.post("/", ...guards.admin, validate({ body }), ctrl.create);  // admin + subadmin
// also: guards.superAdmin, guards.staff (admin/subadmin/counselor), guards.counselor, guards.student
```

### SMS / WhatsApp / OTP: only the keys are needed

Fill these in the env file for that environment (`careervidyabackend/.env.local`, `.env.docker` or `.env.production`). Nothing else needs to change.

**Database per environment.** `APP_ENV` picks the file: `npm run dev` → `.env.local` (local MongoDB), Docker Compose → `.env.docker` (the `mongo` container, profile `localdb`), the server → `.env.production` (Atlas). Outside production the backend refuses to start on an Atlas database unless `ALLOW_LIVE_DB=true`. `npm run db:copy-live-to-local` copies live data into the local DB (the source is only read).

| Key | What it is |
|---|---|
| `TWILIO_SID`, `TWILIO_AUTH_TOKEN` | Twilio console → Account info |
| `TWILIO_PHONE` | Your Twilio SMS number, e.g. `+14155550123` |
| `TWILIO_WHATSAPP_FROM` | `whatsapp:+14155238886` (sandbox) or your approved WhatsApp sender |
| `TWILIO_VERIFY_SERVICE_SID` | Optional. When set, OTPs go through Twilio Verify (no DLT template needed in India) |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail address + app password (or set `SMTP_HOST`/`SMTP_PORT`) |

Using it in code:

```js
import { messaging, otp } from "../../common/services/messaging/index.js";

await messaging.sms("9876543210", "Hello");                 // number normalized to +91…
await messaging.whatsapp("9876543210", "Hello");
await messaging.queue.email({ to, subject, html });         // background, with retries
await messaging.notify({ channels: ["whatsapp", "sms"], to: phone, template: "slotBooked", data });

await otp.send({ to: phone, channel: "whatsapp", purpose: "login" });
await otp.verify({ to: phone, code, purpose: "login" });     // throws ApiError on failure
```

Public OTP API: `POST /api/v1/otp/send {to, channel, purpose}` and `POST /api/v1/otp/verify {to, code, purpose}`. The verify call returns a 15-minute `verificationToken`.

Message wording lives in `src/common/services/messaging/templates.js`.
Set `MESSAGING_DRY_RUN=true` to log messages instead of sending them.
Admins can check which channels are configured at `GET /api/v1/system/messaging-status`.

### Security built in

- Helmet headers, strict CORS allowlist (`CORS_ORIGINS`), 2 MB body limit.
- NoSQL-injection and prototype-pollution key stripping.
- Redis-backed rate limits: global, per-form, OTP, login.
- Zod validation that whitelists fields (no mass assignment).
- OTPs are crypto-random, stored only as hashes, single-use, with attempt limits and a resend cooldown.
- Errors never leak stack traces in production; every request gets an `X-Request-Id`.
- Uploads are served with `nosniff` and a sandbox CSP.
- Docker: non-root, read-only filesystem, no secrets in the image, Redis not exposed to the host.
- nginx: TLS, per-IP limits on OTP endpoints.

---

## Frontend (`careervidyanext/src/`)

```
lib/
  api/endpoints.js     every backend URL, in one place (ENDPOINTS.course.bySlug(slug), …)
  api/client.js        the axios instance: token, silent refresh, readable errors
  auth/session.js      the only code that touches tokens in localStorage / cookies
services/              one file per feature: courseService, callbackService, otpService, …
hooks/                 useAuth, useApiQuery/useApiMutation, useOtp, useDebounce, useDisclosure/useDismiss
config/
  site.js              brand, phones, email, address, logo
  navigation.js        all header / mobile menu links
components/
  ui/                  Button, Input, Modal, Table, …
  forms/               <Form schema>, TextField, PhoneField, OtpField, SelectField, SubmitButton, rules
  layout/header/       Header, MegaMenu, UserMenu, MobileSidebar
context/AuthContext    login / logout / role / permissions (use the useAuth() hook)
app/                   routes (pages)
```

### Rules for new code

1. Don't write `"/api/v1/..."` in a page. Add it to `lib/api/endpoints.js` and call it through a service.
2. Don't read `localStorage` for auth. Use `useAuth()` or `session.isLoggedIn()`.
3. Forms use `<Form schema={…}>` with the fields from `components/forms`, so they look and validate the same everywhere.
4. Phone numbers, address and links belong in `config/`, not in components.

### A form with OTP, as an example

```jsx
import { Form, TextField, PhoneField, OtpField, SubmitButton, rules, z } from "@/components/forms";
import { useOtp } from "@/hooks";
import { callbackService } from "@/services";

const schema = z.object({ fullName: rules.name, mobileNumber: rules.phone, otp: rules.otp.optional() });

export default function CallbackForm() {
  const otp = useOtp({ channel: "whatsapp", purpose: "callback" });
  return (
    <Form schema={schema} onSubmit={async (v) => {
      if (!otp.isVerified) return otp.status === "idle" ? otp.send(v.mobileNumber) : otp.verify(v.mobileNumber, v.otp);
      await callbackService.request({ ...v, email: "notprovided@careervidya.in" });
    }}>
      <TextField name="fullName" label="Full name" required />
      <PhoneField name="mobileNumber" />
      {otp.status !== "idle" && <OtpField name="otp" />}
      <SubmitButton>{otp.isVerified ? "Request callback" : otp.status === "idle" ? "Send code" : "Verify"}</SubmitButton>
    </Form>
  );
}
```

---

## Deploy (GitHub Actions → VPS)

**One-time server setup:**

1. Install Docker and clone the repo to `/opt/careervidya`.
2. Create `careervidyabackend/.env.production` (copy `.env.example`) and a root `.env` with `APP_ENV=production`, an empty `COMPOSE_PROFILES` and `REDIS_PASSWORD`. Set the GitHub repo variable `API_URL`; no backend address is written in the code.
3. Put TLS certificates in `deploy/certs/` (`fullchain.pem`, `privkey.pem`).

**GitHub repo secrets:** `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (optional: `VPS_PORT`, `VPS_APP_DIR`).

**On every push to `main`:**

1. Backend check and smoke test, frontend lint and build, secret scan.
2. Images are built and pushed to GHCR.
3. The server pulls the images and restarts.
4. The server runs a health check (`/health`) and rolls back automatically if it fails.

Running locally: `docker compose up --build`, or `npm run dev` in each app.

## Frontend: preferences, dashboards, hidden backend

- **Language + text size.** `src/lib/i18n/` (dictionary `hi.js`, keyed by the English text), `src/context/PreferencesContext.jsx` (`useT()`, `usePreferences()`), and the controls in `src/components/layout/header/PreferenceControls.jsx` (top bar, mobile menu, dashboard top bar). To translate a string: wrap it in `t("...")` and add the English → Hindi pair to `hi.js`. Text size scales the `<html>` font-size, so every rem-based (Tailwind) size follows.
- **Dashboards.** One theme, one shell: `src/components/dashboard/` (`DashboardShell`, `Sidebar`, `Topbar`, `ui.jsx` with `StatCard`/`Panel`/`PageHeader`; colours in `dashboard.css`). Menus live in `src/config/dashboardNavigation.js` (`perm` = sub-admin permission key; don't rename it). The admin overview is split into data (`src/features/admin-dashboard/useAdminOverview.js`), widgets (`components/`) and the page (`app/admin/page.js`).
- **Backend never visible in the browser.** The browser only calls this site's own domain: `/api/v1/*`, `/uploads/*` and `/socket.io/*` are proxied (`next.config.mjs` in dev, `deploy/nginx/host/careervidya.conf` on the live server; see `docs/deployment.md`). Build image URLs with `assetUrl()` from `src/lib/api/assets.js`. `NEXT_PUBLIC_API_URL` is gone. CI runs `npm run check:exposure`, which fails the build if a backend address appears in `.next/static`.

## One form, one theme, one place for URLs (frontend)

- **Theme:** colours from the logo live in `src/app/globals.css` (`--cv-primary` navy, `--cv-accent` burnt orange, …) and map to Tailwind (`bg-primary`, `text-accent`). Don't write hex brand colours in components; use the variables.
- **Student sign-up / login:** `src/features/auth`. One popup for the whole site: `const { openAuth } = useAuthDialog(); openAuth()`. In-page version: `<SignupCard />`. "Apply" buttons: `useApplyAction()`. `/login` and `/signup` render the same card.
- **Enquiry ("Get in touch"):** `src/features/enquiry` → `<EnquiryForm source="…" />`.
- **Dashboards:** admin, counsellor and student all use `DashboardShell` with menus in `src/config/dashboardNavigation.js`.
- **Backend URLs:** only in `src/lib/api/endpoints.js`. Pages use `ENDPOINTS.x.y`. No page contains "/api/v1".
- **Helpers:** `src/lib/` (api client, analytics, socket, cleanHtml, i18n); hooks in `src/hooks/`; API calls in `src/services/`.
- **Lint guards:** `no-undef` and `unused-imports/no-unused-imports` are errors, so undefined variables and dead imports fail CI.

## URLs & SEO

- Every URL is lowercase-with-hyphens (`/about-us`, `/counsellor-dashboard/my-team`). CI (`npm run check:routes`) fails on capital letters, spaces or `&` in a route folder.
- Old URLs (e.g. `/Aboutus`, `/counselordashbord/...`) redirect permanently (301) via `src/config/legacyRoutes.js` + `src/middleware.js`.
- Titles/descriptions for every static page: `src/config/seo.js` (`PAGE_SEO`). A page uses `export const metadata = pageMetadata("/path")`; dynamic pages use `buildMetadata({...})` from `src/lib/seo.js`. Canonical, Open Graph, Twitter and robots tags come out the same everywhere.
- `sitemap.xml` lists every non-noindex entry of PAGE_SEO plus courses, universities and blogs. Private sections (admin, counsellor, student, login) get `noindex` + `X-Robots-Tag`.
- Structured data: `<JsonLd data={...} />` with `organizationLd()`, `websiteLd()`, `breadcrumbLd()`.
