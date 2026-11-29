# Deployment Guide — FitLedger

FitLedger is designed to launch at **near-zero ongoing cost** by combining free global static hosting for the consumer website with your existing **Oracle Cloud ARM VM** (2 OCPUs, 12 GB RAM, 200 GB storage) for the private admin dashboard and automated weekly data pipeline.

> **Do Not Deploy Before Reviewing:** This repository has **not** been deployed publicly, no domains have been purchased, and affiliate tracking remains **inactive** (`MONETIZATION_ACTIVE=false`). Follow these steps when you are ready to launch.

---

## 1. Cost Summary (Launch Configuration)

| Component | Recommended Host | Monthly Cost |
| --- | --- | --- |
| Domain Registration (e.g., `fitledger.com`) | Cloudflare Registrar / Porkbun | ~\$10–\$12 USD/year (~\$1/mo) |
| Public Consumer Website (226+ static HTML pages) | **Cloudflare Pages (Free Tier)** | \$0 |
| SSL / TLS & Global CDN | Cloudflare (Included) | \$0 |
| Private Founder Admin + SQLite + Weekly Pipeline | **Existing Oracle Cloud ARM VM** | \$0 (already owned) |
| Workflow Scheduler | **Existing Self-Hosted n8n** (or Linux `cron`) | \$0 (already owned) |
| Analytics & Search Monitoring | Google Search Console + Bing Webmaster Tools + Cloudflare Web Analytics | \$0 |
| **Total Ongoing Infrastructure Cost** | | **~\$1 USD/month** |

---

## 2. Step A — Deploy Public Static Website (Recommended: Cloudflare Pages)

1. Push the `fitledger` repository to your private or public GitHub account.
2. In the **Cloudflare Dashboard** -> **Workers & Pages** -> **Create application** -> **Pages** -> **Connect to Git**:
   - **Repository:** `<your-github-org>/fitledger`
   - **Production branch:** `master`
   - **Root directory:** `web`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:**
     - `NODE_VERSION=22`
     - `PUBLIC_SITE_URL=https://fitledger.com` (replace with your chosen domain)
     - *(Optional)* `PUBLIC_API_BASE_URL=https://api.fitledger.com` (only if you later expose `/api/public/click` and `/api/public/report` behind Cloudflare Tunnel/proxy; the static site works 100% cleanly without it).
3. Attach your custom domain under **Custom domains** in Cloudflare Pages.
4. Submit `https://<your-domain>/sitemap.xml` to **Google Search Console** and **Bing Webmaster Tools**.

### Alternative: Self-Host Public Website on Oracle Cloud ARM VM
If you prefer serving static files directly from your Oracle Cloud VM instead of Cloudflare Pages:
```bash
docker compose --profile selfhosted-web up -d
```
Then reverse-proxy `127.0.0.1:8080` using your existing Caddy or Nginx ingress with Let's Encrypt HTTPS.

---

## 3. Step B — Deploy Private Admin & Pipeline on Oracle Cloud ARM VM

The Admin Dashboard (`admin/app.py`) must **never** be exposed publicly on `0.0.0.0`.

### 1. Clone & Configure `.env` on Oracle VM

```bash
git clone <your-repo-url> ~/fitledger
cd ~/fitledger
cp .env.example .env
chmod 600 .env
```

Edit `.env` and set:
- `ADMIN_USERNAME` (e.g., `founder`)
- `ADMIN_PASSWORD` (generate a 24+ character random secret: `python3 -c "import secrets; print(secrets.token_urlsafe(24))"`)
- `SITE_BASE_URL=https://<your-domain>`
- Leave `MONETIZATION_ACTIVE=false` until affiliate applications are approved and real tracking IDs are configured.

### 2. Initialize Database & Start Private Admin via Docker Compose

```bash
# Build SQLite database & verify
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
PYTHONPATH=. python3 pipeline/ingest.py --reset
PYTHONPATH=. python3 pipeline/validate.py

# Start private admin container (bound strictly to 127.0.0.1:8787)
docker compose up -d admin
```

### 3. Access Private Admin Safely (Never Open Port 8787 in OCI Firewall)

**Option 1 — SSH Local Port Forward (Zero extra software):**
```bash
ssh -N -L 8787:127.0.0.1:8787 ubuntu@<your-oracle-vm-ip>
```
Open `http://127.0.0.1:8787/admin` in your local browser and sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

**Option 2 — Tailscale Private Mesh:**
Bind admin to your Tailscale interface IP (`100.x.y.z:8787`) so only your authenticated devices can reach it.

---

## 4. Step C — Enable Weekly Automated Maintenance

### Option 1: Self-Hosted n8n (Recommended)
1. Import [workflows/n8n_weekly_maintenance.json](workflows/n8n_weekly_maintenance.json) into your self-hosted n8n instance.
2. Confirm the working directory matches `/home/ubuntu/fitledger` (or your clone path).
3. Connect the final `IF (open_exceptions > 0)` node to your preferred email/Telegram/Slack notification credential.
4. Activate the Monday 06:00 schedule.

### Option 2: System Cron Fallback
Add to `crontab -e` on the Oracle VM:
```cron
0 6 * * 1 /home/ubuntu/fitledger/workflows/cron_maintenance.sh >> /home/ubuntu/fitledger/reports/cron.log 2>&1
```

---

## 5. Step D — Activating Affiliate Monetization Later

When you have approved affiliate accounts (see [MONETIZATION.md](MONETIZATION.md)):
1. Add your real tracking IDs to `.env` (e.g., `AMAZON_CA_TAG`, `AMAZON_US_TAG`, `SYLVANE_AFFILIATE_ID`, etc.) — **never** commit `.env` to Git.
2. Set `MONETIZATION_ACTIVE=true` in `.env`.
3. Re-run export & rebuild:
   ```bash
   set -a && source .env && set +a
   PYTHONPATH=. python3 pipeline/export_site_data.py
   cd web && npm run build
   ```
4. Commit the updated `web/src/data/catalog.json` (which contains only public tracking parameters, never API secrets) or trigger a Cloudflare Pages rebuild with the tracking IDs set as Cloudflare Pages build environment variables.
5. Verify the disclosure banner automatically updates to active affiliate status and outbound links carry `rel="sponsored nofollow noopener noreferrer"`.
