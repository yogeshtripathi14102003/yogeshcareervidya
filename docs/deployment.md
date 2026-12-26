# Deployment: staging first, then live with blue-green

```
feature branch ──PR──► develop ──► checks ► build images ► staging.careervidya.in   (automatic)
                                   test on staging, then merge develop → main
main ──► checks ► SAME images (no rebuild) ► [you click Approve] ► careervidya.in   (blue-green)
```

- **Staging** (`staging.careervidya.in`) runs on the same VPS. It has its own database
  (`careervidya_staging`, a copy of live), its own Redis, a password, and is hidden from Google.
  It never messages real students: only the team's own emails/phones get real OTPs and
  messages; everyone else is logged as a dry run.
- **Live** has two copies, **blue** and **green**. A release starts on the idle copy. Visitors
  are moved to it only after it passes the health checks, with one nginx reload (no downtime).
  The old copy keeps running, so a rollback takes a few seconds.
- Scheduled jobs (follow-up messages, lead scoring) run only on the copy that has the traffic.
  Two copies never send the same follow-up twice.
- The first release moves traffic **from the current PM2 site** to blue. PM2 stays installed,
  so `rollback` can switch back to it.

| What | Where on the server |
| --- | --- |
| App folder | `/opt/careervidya` (`VPS_APP_DIR`) |
| Secrets | `/opt/careervidya/.env`, `careervidyabackend/.env.production`, `careervidyabackend/.env.staging` |
| Uploads | `/opt/careervidya/data/live/uploads`, `/opt/careervidya/data/staging/uploads` |
| Which copy is live | `/opt/careervidya/state/live.active` |
| nginx switch file | `/etc/nginx/careervidya/live-upstream.conf` (written by the deploy, never by hand) |
| Ports (127.0.0.1 only) | blue 3101/8101 · green 3102/8102 · staging 3201/8201 · PM2 3000/8080 |

---

## One-time setup

### 1. GitHub
1. Create the `develop` branch from `main` and push it.
2. **Settings → Environments**:
   - `staging`: no rules.
   - `production`: **Required reviewers** = you. That is the Approve button. (On a private
     repo, GitHub offers this only on paid plans. Without it, the live deploy starts as soon as
     `main` is merged: still blue-green with health checks, but then the merge is your approval.)
3. **Settings → Secrets → Actions**: `VPS_HOST`, `VPS_USER` (e.g. `deploy`), `VPS_SSH_KEY`
   (private key of that user), optionally `VPS_PORT`, `VPS_APP_DIR`.
4. **Settings → Branches**: protect `main` and `develop` (pull request + passing checks).
5. **Packages**: after the first build, the images are private on GHCR. The deploy logs in
   with the workflow's own token, so nothing else is needed.

### 2. DNS
Add an `A` record **staging.careervidya.in → the VPS IP**.

### 3. Server (as root or with sudo, once)
```bash
# Docker + compose plugin
curl -fsSL https://get.docker.com | sh
adduser --disabled-password deploy && usermod -aG docker deploy
# put the public half of VPS_SSH_KEY in /home/deploy/.ssh/authorized_keys

# the deploy user may only test + reload nginx and fix upload-folder owners
cat > /etc/sudoers.d/careervidya-deploy <<'EOF'
deploy ALL=(root) NOPASSWD: /usr/sbin/nginx -t, /usr/bin/systemctl reload nginx, /usr/bin/chown -R 1000\:1000 /opt/careervidya/data/live/uploads /opt/careervidya/data/staging/uploads
EOF
chmod 440 /etc/sudoers.d/careervidya-deploy

mkdir -p /opt/careervidya/careervidyabackend /etc/nginx/careervidya
chown -R deploy:deploy /opt/careervidya /etc/nginx/careervidya
```

### 4. Secret files (on the server only, never in git)
- `/opt/careervidya/.env`: `REDIS_PASSWORD`, `REDIS_STAGING_PASSWORD` (letters and digits only:
  `openssl rand -hex 24`), and `PM2_WEB_PORT` / `PM2_API_PORT` if PM2 doesn't use 3000/8080.
  See `.env.example`.
- `careervidyabackend/.env.production`: the current live backend `.env` (Atlas, keys). Copy it
  from the PM2 folder. Rotate the Atlas password first: the old one is in git history.
- `careervidyabackend/.env.staging`: a copy of `.env.production` with these changes:
  ```
  MONGODB=mongodb+srv://<staging-user>:<pass>@<cluster>/careervidya_staging?retryWrites=true
  MESSAGING_ALLOWLIST=you@yourmail.com,98xxxxxxxx      # only these get real OTP/messages
  CORS_ORIGINS=https://staging.careervidya.in
  FRONTEND_URL=https://staging.careervidya.in
  BACKEND_PUBLIC_URL=https://staging.careervidya.in
  RUN_JOBS=false
  COOKIE_DOMAIN=staging.careervidya.in                 # else staging logins overwrite live login cookies
  TWILIO_VERIFY_SERVICE_SID=                           # empty: Verify bypasses the allowlist
  ```
  Also use different `JWT_*` / `SESSION_SECRET` values, so a staging login is never valid on live.
  In Atlas, create a user that can **only** read/write `careervidya_staging` and use it above.
  The backend refuses to start on staging unless the database name contains `staging` and
  messaging is restricted.

### 5. Certificates, staging password, nginx
```bash
certbot certonly --nginx -d staging.careervidya.in
apt install -y apache2-utils && htpasswd -c /etc/nginx/careervidya/staging.htpasswd team
# secret cookie for the staging API (basic auth would block the app's own login token)
# 32 characters: longer keys overflow nginx's default map_hash_bucket_size
S=$(openssl rand -hex 16)
printf 'map $host $cv_staging_gate_value { default "%s"; }\nmap $cookie_cv_staging_gate $cv_staging_gate_ok { default 0; "%s" 1; }\n' "$S" "$S" > /etc/nginx/careervidya/staging-gate.conf
unset S; chown root:www-data /etc/nginx/careervidya/staging-gate.conf; chmod 640 /etc/nginx/careervidya/staging-gate.conf
```
Push `develop` once: the pipeline copies `deploy/` to the server and starts staging. Then:
```bash
cd /opt/careervidya
sudo -u deploy bash deploy/deploy.sh init        # Redis up; nginx switch file → PM2 (nothing changes yet)
cp /etc/nginx/sites-enabled/<current-site> /root/nginx-pm2-backup.conf
rm /etc/nginx/sites-enabled/<current-site>       # the old careervidya.in server blocks
cp deploy/nginx/host/careervidya.conf /etc/nginx/sites-available/careervidya.conf
ln -sf /etc/nginx/sites-available/careervidya.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx               # live still served by PM2, now through the new config
```
Check the certificate paths in that file against `certbot certificates`.

### 6. Uploads
Copy the PM2 backend's `uploads/` folder into `/opt/careervidya/data/live/uploads/` (and into
`data/staging/uploads/` if you like). Then run `sudo chown -R 1000:1000` on both folders.

### 7. Staging database
```bash
bash deploy/deploy.sh refresh-staging-db     # asks you to type the staging DB name; live is only read
```
Run it again whenever staging needs fresh data.

---

## Every release
1. Work on a branch → PR into **develop** → merge. GitHub runs the checks, builds images and
   updates **staging** (about 5–10 minutes).
2. Test on `https://staging.careervidya.in` (login with an allowlisted email/phone). Read the
   staging OTPs from your own inbox.
3. PR **develop → main** → merge. The same images are reused (the log says "reusing its images").
4. Actions → the run → **Review deployments → Approve**. The idle copy starts, then the checks
   run: API `/health`, `/`, `/why-careervidya/career-finder`, `/api/v1/assessments`. If all
   pass, traffic switches. If any fails, visitors never see the new release.

**Undo a release:** Actions → CI/CD → **Run workflow** → `rollback-live` (needs approval). On the
server, the same thing is `bash deploy/deploy.sh rollback`.

**Staging nginx** is its own file (`deploy/nginx/host/staging.conf`), separate from the live one, so it can be installed without touching careervidya.in.

**Status / memory:** `bash deploy/deploy.sh status`. The standby copy uses RAM. On a small VPS,
run `stop-standby` once you're happy with a release. Rollback then takes about 30 s instead of 2 s.

---

## Rules that keep blue-green safe
- **Both copies share the live database.** A release must work with data written by the
  previous one, and vice versa:
  - Add fields as optional first.
  - Rename or remove fields in a later release.
  - Never delete data in the same release that stops using it.
- **Test on staging with fresh data** (`refresh-staging-db`) when a release changes models.
- **Analytics:** in GTM, add the trigger condition *Page Hostname equals careervidya.in*
  (or a GA4 internal-traffic filter), so staging visits don't count.
- **Never push straight to main.** Everything goes through develop and staging.

## After the move away from PM2
When live has run on blue/green for a few days without problems:
1. `pm2 stop all && pm2 save`, then remove PM2 from startup.
2. After that, `rollback` only switches between blue and green.
