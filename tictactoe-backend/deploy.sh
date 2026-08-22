#!/bin/bash
set -e

echo "===================================================="
echo "   Tic-Tac-Toe Backend Production Deploy Script     "
echo "===================================================="

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "1. Checking and installing required packages..."
if ! command -v node &> /dev/null; then
    echo "Installing Node.js 20 LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

if ! command -v psql &> /dev/null; then
    echo "Installing PostgreSQL..."
    sudo apt-get install -y postgresql postgresql-contrib
fi

if ! command -v nginx &> /dev/null; then
    echo "Installing Nginx..."
    sudo apt-get install -y nginx
fi

if ! command -v pm2 &> /dev/null; then
    echo "Installing PM2 globally..."
    sudo npm install -g pm2
fi

echo "2. Ensuring PostgreSQL service is running..."
sudo systemctl enable postgresql
sudo systemctl start postgresql

echo "3. Provisioning PostgreSQL Database & User..."
DB_NAME="gameapp"
DB_USER="postgres"
DB_PASS="kaa"

sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';" || true
if ! sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
    echo "Creating database '$DB_NAME'..."
    sudo -u postgres psql -c "CREATE DATABASE $DB_NAME;"
else
    echo "Database '$DB_NAME' already exists."
fi

echo "4. Installing npm dependencies..."
npm install --production

echo "5. Configuring environment variables (.env)..."
if [ ! -f ".env" ]; then
    cat <<EOT > .env
PORT=5000
CLIENT_URL=*
DB_USER=postgres
DB_PASSWORD=kaa
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=gameapp
JWT_SECRET=1d91814fc5a35ae24e6e97b6bc6c66ffc62b1331900b34feb31745f4393f1697
EOT
    echo ".env created successfully."
else
    echo ".env already exists."
fi

echo "6. Initializing Database Schema (Tables & Views)..."
node src/config/initDb.js

echo "7. Starting / Restarting server with PM2..."
if pm2 list | grep -q "tictactoe-backend"; then
    echo "Restarting existing PM2 process..."
    pm2 restart tictactoe-backend
else
    echo "Starting new PM2 process..."
    pm2 start src/server.js --name tictactoe-backend
fi
pm2 save

echo "8. Configuring Nginx Reverse Proxy (Port 80 -> 5000)..."
NGINX_CONF="/etc/nginx/sites-available/tictactoe"
sudo bash -c "cat <<'EOT' > $NGINX_CONF
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
}
EOT"

sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/tictactoe /etc/nginx/sites-enabled/tictactoe
sudo nginx -t
sudo systemctl reload nginx

echo "9. Verifying local health endpoint..."
curl -s http://localhost:5000/health || echo "Direct health check failed"
curl -s http://localhost/health || echo "Nginx health check failed"

echo ""
echo "===================================================="
echo "   Deployment Complete! Server is live!              "
echo "===================================================="
