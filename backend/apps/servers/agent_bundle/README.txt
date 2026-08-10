Crontral Agent — Quick Start
=============================

File .env di folder ini SUDAH otomatis diisi dengan Agent API Key dan alamat
backend yang benar untuk server ini. Kamu gak perlu edit apapun di .env
kecuali mau ganti pengaturan lanjutan (interval heartbeat, dll).

Cara jalanin:

1. python -m venv venv
2. Aktifkan virtual environment:
   - Linux/Mac : source venv/bin/activate
   - Windows   : venv\Scripts\activate
3. pip install -r requirements.txt
4. python agent.py

Kalau berhasil, kamu akan lihat log "[heartbeat] ok" muncul tiap 30 detik,
dan status server ini di dashboard Crontral akan berubah jadi "online".

Untuk menjalankan sebagai service permanen (production, bukan cuma testing):

Linux (systemd):
  sudo nano /etc/systemd/system/crontral-agent.service

  [Unit]
  Description=Crontral Agent
  After=network.target

  [Service]
  Type=simple
  WorkingDirectory=/path/ke/folder/ini
  ExecStart=/path/ke/folder/ini/venv/bin/python agent.py
  Restart=always
  RestartSec=5

  [Install]
  WantedBy=multi-user.target

  Lalu:
  sudo systemctl daemon-reload
  sudo systemctl enable --now crontral-agent

Windows (NSSM — download dari https://nssm.cc/):
  nssm install CrontralAgent "C:\path\ke\venv\Scripts\python.exe" "C:\path\ke\folder\ini\agent.py"
  nssm start CrontralAgent

Pertanyaan lebih lanjut, cek dokumentasi lengkap di dashboard Crontral kamu.
