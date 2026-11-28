#!/bin/bash
cd "$(dirname "$0")"
if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias pela primeira vez..."
  npm install
  npx playwright install chromium
fi
echo "Iniciando AE Motion Studio em http://localhost:3000 ..."
open http://localhost:3000
npm start
