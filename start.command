#!/bin/bash
# Двойной клик в Finder: запускает приложение и открывает его в браузере.
cd "$(dirname "$0")"
(sleep 1; open "http://localhost:5178") &
node server.js
