#!/bin/bash
# First-boot setup for a fresh Ubuntu 24.04 server (DigitalOcean "user data" / cloud-init).
# Installs Docker, opens only SSH/HTTP/HTTPS, downloads PSDP Pulse, starts it with HTTPS,
# and creates the administrator account. Progress: /var/log/psdp-setup.log
# Until a real domain is set, the site uses a free address built from the server's IP:
#   https://<ip-with-dashes>.sslip.io
set -euo pipefail
exec > /var/log/psdp-setup.log 2>&1
echo "== PSDP Pulse setup started $(date -u)"

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git curl ufw
curl -fsSL https://get.docker.com | sh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

# Swap file so the image build never runs out of memory on a 2 GB server
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

IP=$(curl -fs http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)
DOMAIN="${IP//./-}.sslip.io"

git clone --depth 1 -b feature/server-login https://github.com/emaaddurrani-sys/PSDP.git /opt/psdp
cat > /opt/psdp/server/.env <<EOF
DOMAIN=$DOMAIN
SITE_URL=https://$DOMAIN
SESSION_SECRET=
TZ_DISPLAY=Asia/Karachi
EOF

cd /opt/psdp
docker compose -f server/docker-compose.yml up -d --build

# Wait for the app, then create the administrator (temporary password goes to a root-only file)
for i in $(seq 1 60); do
  docker compose -f server/docker-compose.yml exec -T app node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && break
  sleep 5
done
umask 077
docker compose -f server/docker-compose.yml exec -T app node bin/admin.js create-admin emaad "Emaad Durrani" > /root/psdp-admin.txt
echo "Sign in at: https://$DOMAIN" >> /root/psdp-admin.txt

echo "== PSDP Pulse setup finished $(date -u): https://$DOMAIN"
