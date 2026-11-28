#!/bin/sh
set -e

echo "[entrypoint] Registering slash commands..."
node deploy-commands.js

echo "[entrypoint] Starting SterrenNL bot..."
exec node index.js
