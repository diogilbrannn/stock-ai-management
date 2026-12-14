#!/bin/bash
echo "=== Status Server Stock AI Management ==="
echo "Tanggal  : $(date)"
echo "Hostname : $(hostname)"
if uptime -p >/dev/null 2>&1; then
  echo "Uptime   : $(uptime -p)"
else
  echo "Uptime   : $(uptime)"
fi
echo "Penggunaan Disk:"
df -h / | awk 'NR==2 {printf "  Terpakai: %s / %s (%s)\n", $3, $2, $5}'
echo "Penggunaan Memori:"
if command -v free >/dev/null 2>&1; then
  free -h | awk 'NR==2 {printf "  Terpakai: %s / %s\n", $3, $2}'
else
  echo "  Perintah free tidak tersedia (non-Linux host)"
fi
