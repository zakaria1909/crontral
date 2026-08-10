"""
Crontral Agent — jalan di tiap server yang mau dikelola lewat Crontral.

Tugasnya dua:
1. Kirim heartbeat (CPU/RAM/disk) secara berkala ke Central API.
2. Ambil daftar cron job aktif untuk server ini, jalankan sesuai jadwal
   (cron_expression), lalu lapor hasilnya (success/failed + log) ke Central API.

Autentikasi pakai header X-Agent-Key (agent_api_key), BUKAN JWT — key ini
didapat otomatis waktu admin menambah server baru lewat dashboard Crontral.

Jalankan:
    pip install -r requirements.txt
    cp .env.example .env   # isi CENTRAL_API_URL & AGENT_API_KEY
    python agent.py
"""

import platform
import subprocess
import threading
import time
from datetime import datetime, timezone

import psutil
import requests
from croniter import croniter
from decouple import config

CENTRAL_API_URL = config('CENTRAL_API_URL', default='http://127.0.0.1:8000/api')
AGENT_API_KEY = config('AGENT_API_KEY', default='')
HEARTBEAT_INTERVAL_SECONDS = config('HEARTBEAT_INTERVAL_SECONDS', default=30, cast=int)
# Disarankan tetap 60 detik supaya pengecekan jadwal cron akurat per menit.
JOB_POLL_INTERVAL_SECONDS = config('JOB_POLL_INTERVAL_SECONDS', default=60, cast=int)
MAX_LOG_CHARS = 5000

session = requests.Session()
session.headers.update({'X-Agent-Key': AGENT_API_KEY})

# job_id -> "YYYY-mm-dd HH:MM" menit terakhir job itu dieksekusi, biar gak dobel jalan.
_last_run: dict[str, str] = {}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def send_heartbeat() -> None:
    try:
        cpu = psutil.cpu_percent(interval=1)
        ram = psutil.virtual_memory().percent
        disk = psutil.disk_usage('/').percent
        try:
            load = psutil.getloadavg()[0]
        except (AttributeError, OSError):
            load = None  # getloadavg() gak tersedia di Windows

        payload = {
            'cpu_usage_percent': cpu,
            'ram_usage_percent': ram,
            'disk_usage_percent': disk,
            'load_average': load,
            'recorded_at': now_utc().isoformat(),
        }
        resp = session.post(f'{CENTRAL_API_URL}/servers/agent/heartbeat/', json=payload, timeout=10)
        if resp.status_code >= 400:
            print(f'[heartbeat] gagal ({resp.status_code}): {resp.text}')
        else:
            print(f'[heartbeat] ok — cpu={cpu:.1f}% ram={ram:.1f}% disk={disk:.1f}%')
    except requests.RequestException as e:
        print(f'[heartbeat] gagal connect ke Central API: {e}')
    except Exception as e:
        print(f'[heartbeat] error: {e}')


def fetch_active_jobs() -> list[dict]:
    try:
        resp = session.get(f'{CENTRAL_API_URL}/cron-jobs/agent/jobs/', timeout=10)
        resp.raise_for_status()
        return resp.json()
    except requests.RequestException as e:
        print(f'[jobs] gagal ambil daftar job: {e}')
        return []


def run_job(job: dict) -> None:
    job_id = job['id']
    name = job['name']
    command = job['command']
    timeout = job.get('timeout_seconds') or 300
    started_at = now_utc()

    print(f'[job] menjalankan "{name}"...')

    try:
        result = subprocess.run(
            command,
            shell=True,
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        exit_code = result.returncode
        stdout, stderr = result.stdout, result.stderr
        status = 'success' if exit_code == 0 else 'failed'
    except subprocess.TimeoutExpired as e:
        exit_code = -1
        stdout = e.stdout or ''
        stderr = f'Timeout setelah {timeout} detik'
        status = 'failed'
    except Exception as e:
        exit_code = -1
        stdout = ''
        stderr = str(e)
        status = 'failed'

    finished_at = now_utc()
    duration = (finished_at - started_at).total_seconds()

    payload = {
        'cron_job': job_id,
        'status': status,
        'exit_code': exit_code,
        'started_at': started_at.isoformat(),
        'finished_at': finished_at.isoformat(),
        'duration_seconds': duration,
        'stdout_log': stdout[-MAX_LOG_CHARS:],
        'stderr_log': stderr[-MAX_LOG_CHARS:],
        'cpu_usage_percent': psutil.cpu_percent(interval=None),
        'ram_usage_percent': psutil.virtual_memory().percent,
    }

    try:
        resp = session.post(f'{CENTRAL_API_URL}/cron-jobs/agent/report/', json=payload, timeout=10)
        if resp.status_code >= 400:
            print(f'[job] gagal lapor hasil "{name}" ({resp.status_code}): {resp.text}')
        else:
            print(f'[job] "{name}" selesai: {status} ({duration:.1f}s, exit_code={exit_code})')
    except requests.RequestException as e:
        print(f'[job] gagal connect saat lapor hasil "{name}": {e}')


def job_loop() -> None:
    while True:
        current_minute = now_utc().strftime('%Y-%m-%d %H:%M')
        jobs = fetch_active_jobs()

        for job in jobs:
            job_id = job['id']
            cron_expr = job['cron_expression']

            try:
                prev_scheduled = croniter(cron_expr, now_utc()).get_prev(datetime)
                prev_minute = prev_scheduled.strftime('%Y-%m-%d %H:%M')
            except Exception as e:
                print(f'[scheduler] cron_expression tidak valid untuk "{job["name"]}": {e}')
                continue

            already_ran = _last_run.get(job_id) == current_minute
            due_now = prev_minute == current_minute

            if due_now and not already_ran:
                _last_run[job_id] = current_minute
                threading.Thread(target=run_job, args=(job,), daemon=True).start()

        time.sleep(JOB_POLL_INTERVAL_SECONDS)


def heartbeat_loop() -> None:
    while True:
        send_heartbeat()
        time.sleep(HEARTBEAT_INTERVAL_SECONDS)


def main() -> None:
    if not AGENT_API_KEY:
        print('AGENT_API_KEY belum diset di .env.')
        print('Ambil key ini dari dashboard Crontral saat menambah server baru (Server > Tambah Server).')
        return

    print(f'Crontral Agent starting di {platform.node()}...')
    print(f'Central API: {CENTRAL_API_URL}')
    print(f'Heartbeat tiap {HEARTBEAT_INTERVAL_SECONDS}s, cek jadwal job tiap {JOB_POLL_INTERVAL_SECONDS}s.\n')

    threading.Thread(target=heartbeat_loop, daemon=True).start()
    job_loop()


if __name__ == '__main__':
    main()
