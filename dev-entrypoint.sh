#!/bin/sh
# Start klienta w kontenerze deweloperskim: przy pierwszym uruchomieniu instaluje paczki, potem włącza Vite.

if [ ! -d node_modules ]; then
    echo "Installing dependencies..."
    npm install
fi

npm run dev