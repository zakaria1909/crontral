# Crontral Agent

Program kecil yang jalan di tiap server yang mau dikelola lewat Crontral.
Tugasnya:
1. Kirim heartbeat (CPU/RAM/disk) ke Central API secara berkala.
2. Cek jadwal cron job yang ditugaskan ke server ini, jalankan tepat waktu,
   lalu lapor hasilnya (success/failed, log, durasi) ke Central API.

## Setup

```bash
cd agent
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env
```

Buka `.env`:
- `CENTRAL_API_URL` — alamat backend Django. Kalau agent jalan di server yang
  beda dari backend, ganti `127.0.0.1` dengan IP/domain server backend.
- `AGENT_API_KEY` — **wajib diisi**. Didapat dari dashboard Crontral saat
  admin menambah server baru (Server > Tambah Server), muncul sekali di
  popup setelah submit.

Jalankan:
```bash
python agent.py
```

Kalau berhasil connect, akan muncul log seperti:
```
Crontral Agent starting di web-prod-1...
Central API: http://127.0.0.1:8000/api
Heartbeat tiap 30s, cek jadwal job tiap 60s.

[heartbeat] ok — cpu=12.3% ram=48.1% disk=61.0%
```

## Cara kerja penjadwalan

Agent polling daftar job aktif tiap `JOB_POLL_INTERVAL_SECONDS` (default 60
detik — **disarankan tidak diubah**, supaya pengecekan cron akurat per
menit). Tiap job dicek pakai `croniter`: kalau menit sekarang cocok dengan
jadwal `cron_expression`-nya dan belum dijalankan di menit itu, job langsung
dieksekusi di thread terpisah (supaya job yang lama gak menghambat job lain
atau heartbeat).

## Menjalankan sebagai service (biar jalan terus di background)

**Linux (systemd)** — buat file `/etc/systemd/system/crontral-agent.service`:
```ini
[Unit]
Description=Crontral Agent
After=network.target

[Service]
Type=simple
WorkingDirectory=/path/ke/crontral/agent
ExecStart=/path/ke/crontral/agent/venv/bin/python agent.py
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```
Lalu:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now crontral-agent
sudo systemctl status crontral-agent
```

**Windows** — cara paling gampang pakai [NSSM](https://nssm.cc/):
```powershell
nssm install CrontralAgent "C:\path\ke\venv\Scripts\python.exe" "C:\path\ke\agent\agent.py"
nssm start CrontralAgent
```

## Keamanan

- `AGENT_API_KEY` setara password — jangan commit `.env` ke git (`.gitignore`
  sudah menghandle ini) dan jangan share key satu server ke server lain.
- Command di `cron_jobs.command` dieksekusi langsung lewat `shell=True` di
  server tempat agent jalan — pastikan cuma admin terpercaya yang bisa
  menambah cron job dari dashboard.
