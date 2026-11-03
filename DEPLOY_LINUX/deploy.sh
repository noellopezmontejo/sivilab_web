#!/usr/bin/env bash
# ==============================================================================
# SIVILAB - Script de Despliegue Automatizado para Ubuntu Server
# ==============================================================================
set -e

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$APP_DIR/backend-net/Sivilab.WebApi"
FRONTEND_DIR="$APP_DIR/frontend"

TARGET_BACKEND="/var/www/sivilab-backend"
TARGET_FRONTEND="/var/www/sivilab"

echo "=== [1/6] Compilando Backend .NET para Linux ==="
cd "$BACKEND_DIR"
dotnet publish Sivilab.WebApi.csproj -c Release -r linux-x64 --self-contained false -o "$BACKEND_DIR/bin/Release/net8.0/publish-linux"

echo "=== [2/6] Deteniendo servicio systemd temporalmente ==="
if systemctl is-active --quiet sivilab-api; then
    sudo systemctl stop sivilab-api
fi

echo "=== [3/6] Desplegando archivos del Backend ==="
sudo mkdir -p "$TARGET_BACKEND"
sudo cp -r "$BACKEND_DIR/bin/Release/net8.0/publish-linux/." "$TARGET_BACKEND/"
sudo chown -R www-data:www-data "$TARGET_BACKEND"

echo "=== [4/6] Desplegando archivos del Frontend ==="
sudo mkdir -p "$TARGET_FRONTEND"
if [ -d "$FRONTEND_DIR/dist" ]; then
    sudo cp -r "$FRONTEND_DIR/dist/." "$TARGET_FRONTEND/"
    sudo chown -R www-data:www-data "$TARGET_FRONTEND"
else
    echo "Aviso: No se encontró la carpeta dist/. Compilando frontend..."
    cd "$FRONTEND_DIR"
    npm run build
    sudo cp -r "$FRONTEND_DIR/dist/." "$TARGET_FRONTEND/"
    sudo chown -R www-data:www-data "$TARGET_FRONTEND"
fi

echo "=== [5/6] Actualizando configuración de Nginx (Solución error 404 en SPA) ==="
if [ -f "$APP_DIR/DEPLOY_LINUX/nginx/sivilab.conf" ]; then
    sudo cp "$APP_DIR/DEPLOY_LINUX/nginx/sivilab.conf" /etc/nginx/sites-available/sivilab.conf
    sudo ln -sf /etc/nginx/sites-available/sivilab.conf /etc/nginx/sites-enabled/
    sudo nginx -t
fi

echo "=== [6/6] Iniciando servicio y recargando Nginx ==="
sudo systemctl daemon-reload
sudo systemctl enable sivilab-api
sudo systemctl restart sivilab-api
sudo systemctl reload nginx

echo "=== Despliegue completado con éxito en Ubuntu Server ==="
