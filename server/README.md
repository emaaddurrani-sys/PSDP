# PSDP Pulse on your own server, with logins

This folder runs the PSDP Pulse dashboard on a cloud server (VPS) so that only people you approve can open it.

- **You** are the only administrator. You add and remove users, reset passwords and see who signed in.
- **Everyone else** has read-only access: they can view every page of the dashboard and nothing else.
- Every page, data file and script is locked until the person signs in, and HTTPS is set up automatically.

---

## 1. What you need

| Item | Notes |
|---|---|
| A cloud server (VPS) | Ubuntu 24.04 LTS, 1–2 vCPU, 2 GB RAM, 20 GB disk is plenty. Any provider (DigitalOcean, Hetzner, AWS Lightsail, Vultr, a local Pakistani host). |
| A web address | A domain or sub-domain such as `psdp.yourdomain.com`. |
| 30 minutes | Steps below are copy and paste. |

Before you choose a provider, check with the P&D Department or its IT wing whether government data may be hosted outside Pakistan.

## 2. Point the web address at the server

In your domain's DNS settings, add an **A record**:

| Type | Name | Value |
|---|---|---|
| A | `psdp` (or `@` for the whole domain) | your server's IP address |

It can take a few minutes to an hour to take effect.

## 3. Prepare the server (once)

Connect with SSH (`ssh root@YOUR.SERVER.IP`), then run:

```bash
# Updates and Docker
apt update && apt -y upgrade
curl -fsSL https://get.docker.com | sh

# Firewall: only SSH and the website
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```

## 4. Install PSDP Pulse

```bash
cd /opt
git clone https://github.com/emaaddurrani-sys/PSDP.git psdp
cd psdp
git checkout feature/server-login        # until this branch is merged

cp server/.env.example server/.env
nano server/.env                          # set DOMAIN and SITE_URL to your web address, save with Ctrl+O, Ctrl+X

docker compose -f server/docker-compose.yml up -d --build
```

The first start takes a few minutes. Caddy fetches the HTTPS certificate on its own.

## 5. Create your administrator account

```bash
docker compose -f server/docker-compose.yml exec app node bin/admin.js create-admin emaad "Emaad Durrani"
```

It prints a **temporary password**. Open `https://your-address/`, sign in with `emaad` and that password, and choose your own password when asked.

Only one administrator can exist. A second `create-admin` is refused.

## 6. Add users and share their passwords

1. Click your initials (top right of the dashboard) → **Manage users**.
2. Enter the person's full name and a username (for example `ayesha.khan`, or their email) → **Create user and password**.
3. The page shows the sign-in address, username and a **temporary password, once**. Use **Copy message** for a ready-to-send note.
4. **Send it safely:** send the address and username by email, and the password separately by phone call, SMS or WhatsApp. Never put both in the same message to a shared inbox.
5. When they first sign in they must choose their own password (at least 10 characters, letters and numbers). After that, not even you can see it.

**Forgot password?** Users ask you; click **Reset password** next to their name and share the new temporary password the same way.
**Someone leaves?** Click **Disable** (they are signed out at once) or **Delete**.
**Who used it?** Your menu → **Activity** lists sign-ins, failed attempts and every change, in Pakistan time.

## 7. Everyday tasks

```bash
cd /opt/psdp
C="docker compose -f server/docker-compose.yml"

# Update the dashboard after new changes are pushed to GitHub
git pull && $C up -d --build

# Back up the user accounts (keep a copy off the server too)
$C exec app node bin/admin.js backup /data/backups/users-$(date +%F).db
docker cp "$($C ps -q app)":/data/backups ./user-backups

# Forgot YOUR administrator password (signs everyone out)
$C exec app node bin/admin.js reset-admin

# List accounts / see the server log
$C exec app node bin/admin.js list
$C logs --tail 100 app
```

## How it protects the data

- Nothing of the dashboard (pages, data files, scripts) is sent to anyone who is not signed in.
- Passwords are stored only as bcrypt hashes. Temporary passwords are random (about 69 bits) and must be replaced at first sign-in.
- After 8 wrong passwords an account pauses for 15 minutes. More than 25 failed sign-ins from one address in 15 minutes are refused.
- Sessions end after 8 hours without use and always after 24 hours. Sign-out clears the browser's cached copy.
- Changing or resetting a password signs that person out on every device.
- Cookies are HTTPS-only and same-site; every form carries a one-time token; cross-site posts are refused.
- The dashboard's offline cache is switched off on the server so a signed-out browser cannot show old pages.

**Important:** the logins protect the server copy only. While the GitHub repository and its GitHub Pages links stay public, the same data can still be read there. To keep the data private, make the repository private and switch off GitHub Pages once the server is live.

## Run it locally (for testing)

```bash
cd server && npm install
COOKIE_SECURE=false node bin/admin.js create-admin emaad "Emaad Durrani"
COOKIE_SECURE=false npm start            # http://localhost:3000
npm test                                 # 61 checks over HTTP
python3 test/browser.py                  # 25 checks in a real browser (needs Playwright)
```
