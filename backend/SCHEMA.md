# Crontral — Database Schema (PostgreSQL)

Skema ini dihasilkan dari Django models di masing-masing app (`apps/*/models.py`).
Semua primary key pakai UUID (bukan auto-increment int) supaya aman dipakai di
URL publik / Central API yang diakses banyak agent server.

---

## 1. `apps.accounts` — Autentikasi & User

### `users`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| username | varchar, unique | dari `AbstractUser` |
| email | varchar, unique | wajib unik, dipakai login |
| password | varchar | hashed (Django default) |
| role | varchar(20) | `admin` \| `operator` |
| auth_provider | varchar(20) | `local` \| `google` |
| google_id | varchar, unique, nullable | diisi kalau daftar/login via Google |
| avatar_url | varchar, nullable | |
| is_email_verified | boolean | wajib `true` sebelum bisa akses dashboard (untuk `local`) |
| is_active, is_staff, is_superuser | boolean | bawaan Django |
| created_at, updated_at | timestamptz | |

### `email_verification_codes`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID (FK -> users) | |
| code | varchar(6) | OTP 6 digit dikirim ke email |
| is_used | boolean | |
| created_at | timestamptz | |
| expires_at | timestamptz | default now + 10 menit |

### `refresh_token_sessions`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID (FK -> users) | |
| refresh_token_jti | varchar, unique | dipakai untuk revoke/logout per device |
| user_agent | varchar, nullable | |
| ip_address | inet, nullable | |
| revoked | boolean | |
| created_at | timestamptz | |

**Alur register/login:**
1. Register email → buat `users` row (`is_email_verified=False`) + `email_verification_codes` row → kirim kode ke email.
2. User submit kode → cek `email_verification_codes` (belum expired, belum dipakai) → set `users.is_email_verified=True`.
3. Login (username/email + password) → cek `is_email_verified` → issue JWT (access + refresh) → simpan sesi di `refresh_token_sessions`.
4. Login/register via Google → verifikasi id_token ke Google → cari/buat `users` dengan `auth_provider='google'`, `google_id` terisi, `is_email_verified=True` otomatis.

---

## 2. `apps.servers` — Agent Server & Monitoring

### `servers`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| name | varchar(100) | |
| host | varchar(255) | |
| ip_address | inet | |
| ssh_port | integer | default 22 |
| agent_api_key | varchar, unique | dipakai agent untuk autentikasi ke Central API |
| os_info | varchar, nullable | |
| status | varchar(20) | `online` \| `offline` \| `unknown` |
| last_heartbeat | timestamptz, nullable | |
| created_by_id | UUID (FK -> users), nullable | |
| created_at, updated_at | timestamptz | |

### `server_resource_metrics`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| server_id | UUID (FK -> servers) | |
| cpu_usage_percent | float | |
| ram_usage_percent | float | |
| disk_usage_percent | float, nullable | |
| load_average | float, nullable | |
| recorded_at | timestamptz, indexed | timestamp saat metric diambil di agent |
| created_at | timestamptz | |

---

## 3. `apps.cron_jobs` — Job & Riwayat Eksekusi

### `cron_jobs`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| name | varchar(150) | |
| description | text, nullable | |
| server_id | UUID (FK -> servers) | job dijalankan di server mana |
| command | text | command/script yang dieksekusi |
| cron_expression | varchar(100) | format cron standar, mis. `*/5 * * * *` |
| timeout_seconds | integer | default 300 |
| status | varchar(20) | `active` \| `paused` \| `disabled` |
| created_by_id | UUID (FK -> users), nullable | |
| created_at, updated_at | timestamptz | |

### `job_executions`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| cron_job_id | UUID (FK -> cron_jobs) | |
| status | varchar(20) | `running` \| `success` \| `failed` |
| exit_code | integer, nullable | |
| started_at | timestamptz | |
| finished_at | timestamptz, nullable | |
| duration_seconds | float, nullable | |
| stdout_log | text, nullable | |
| stderr_log | text, nullable | |
| cpu_usage_percent | float, nullable | snapshot resource saat job jalan |
| ram_usage_percent | float, nullable | |
| created_at | timestamptz | |

Index: `(cron_job_id, -started_at)`, `(status)` — untuk query cepat di Logs & History.

---

## 4. `apps.logs` — Export

### `log_export_requests`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| requested_by_id | UUID (FK -> users), nullable | |
| format | varchar(10) | `csv` \| `pdf` \| `json` |
| filters | jsonb | filter yang dipakai (server, status, rentang tanggal) |
| file_path | varchar(500), nullable | lokasi file hasil export |
| created_at | timestamptz | |

> Tab **Success** dan **Failed** di sidebar tidak perlu tabel sendiri — cukup query
> `job_executions` dengan `WHERE status = 'success'` / `'failed'`.

---

## 5. `apps.ai_detection` — Deteksi Anomali

### `anomaly_predictions`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| job_execution_id | UUID (FK -> job_executions, one-to-one) | |
| model_type | varchar(30) | `isolation_forest` \| `random_forest` \| `lstm` |
| label | varchar(20) | `normal` \| `warning` \| `critical` |
| anomaly_score | float | skor mentah dari model |
| confidence | float, nullable | |
| features | jsonb | snapshot feature vector: duration, exit_code, fail_frequency_7d, hour_of_day, cpu, ram |
| recommendation | text, nullable | saran perbaikan otomatis |
| created_at | timestamptz | |

### `ai_model_versions`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID (PK) | |
| model_type | varchar(30) | |
| version | varchar(50) | |
| accuracy, precision, recall, f1_score | float, nullable | |
| training_data_size | integer, nullable | |
| is_active | boolean | model versi ini yang dipakai live |
| trained_at | timestamptz | |
| created_at | timestamptz | |

Unique: `(model_type, version)`.

---

## Relasi antar tabel (ringkas)

```
users 1───N servers          (created_by)
users 1───N cron_jobs        (created_by)
users 1───N log_export_requests

servers 1───N cron_jobs
servers 1───N server_resource_metrics

cron_jobs 1───N job_executions

job_executions 1───1 anomaly_predictions
```

## Feature pipeline AI Detection (sesuai alur yang diminta)

```
job_executions (raw)
   │
   ▼ preprocessing (hapus data kosong, konversi waktu, normalisasi)
   │
   ▼ feature extraction
     - duration_seconds
     - exit_code
     - fail_frequency_7d   (hitung dari job_executions 7 hari terakhir per cron_job)
     - hour_of_day         (dari started_at)
     - cpu_usage_percent
     - ram_usage_percent
   │
   ▼ model (Isolation Forest / Random Forest / LSTM)
   │
   ▼ simpan ke anomaly_predictions (label: normal/warning/critical + recommendation)
```

## API Autentikasi (sudah jadi)

Base path: `/api/auth/`

| Method | Endpoint | Body | Keterangan |
|---|---|---|---|
| POST | `register/` | `username, email, password, password_confirm` | Buat user (`is_email_verified=False`), kirim kode ke email |
| POST | `verify-email/` | `email, code` | Aktifkan akun, langsung dapat `access` + `refresh` token |
| POST | `resend-code/` | `email` | Kirim ulang kode kalau expired/hilang |
| POST | `login/` | `identifier, password` | `identifier` = username **atau** email. Return `access` + `refresh` |
| POST | `google/` | `id_token` | id_token dari Google Sign-In di frontend. Auto register kalau belum ada akun |
| POST | `token/refresh/` | `refresh` | Tukar refresh token jadi access token baru |
| POST | `logout/` | `refresh` | Blacklist refresh token (butuh header `Authorization: Bearer <access>`) |
| GET | `me/` | - | Data user yang sedang login |

**Catatan Google OAuth (frontend):**
Frontend perlu pakai Google Identity Services (`<script src="https://accounts.google.com/gsi/client">`)
untuk dapat `id_token` di browser, lalu kirim `id_token` itu ke `POST /api/auth/google/`.
Client ID diambil dari `GOOGLE_OAUTH_CLIENT_ID` di `.env` (dibuat di Google Cloud Console >
Credentials > OAuth 2.0 Client ID > Web application).

## API Servers & Cron Jobs (sudah jadi)

Base path: `/api/servers/` dan `/api/cron-jobs/`. Semua endpoint di bawah (selain agent)
butuh header `Authorization: Bearer <access_token>`. **Read** boleh admin & operator,
**create/update/delete** hanya role `admin` (lihat `apps.accounts.permissions.IsAdminOrReadOnly`).

| Method | Endpoint | Keterangan |
|---|---|---|
| GET/POST | `/api/servers/servers/` | List & tambah server (`POST` auto-generate `agent_api_key`) |
| GET/PATCH/DELETE | `/api/servers/servers/{id}/` | Detail/update/hapus server |
| GET | `/api/servers/metrics/?server={id}` | Riwayat CPU/RAM/disk (Monitoring/Resource) |
| GET/POST | `/api/cron-jobs/jobs/` | List & tambah cron job (Semua Job/Tambah Job) |
| GET/PATCH/DELETE | `/api/cron-jobs/jobs/{id}/` | Detail/update/hapus/pause job |
| GET | `/api/cron-jobs/executions/?status=failed&cron_job={id}` | History (juga basis Logs Success/Failed) |

**Endpoint khusus AGENT** (autentikasi pakai header `X-Agent-Key: <agent_api_key>`, BUKAN JWT):

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/servers/agent/heartbeat/` | Agent lapor status online + CPU/RAM/disk berkala |
| POST | `/api/cron-jobs/agent/report/` | Agent lapor mulai/selesai eksekusi cron job |

`agent_api_key` didapat otomatis saat admin membuat server baru lewat `POST /api/servers/servers/` —
key ini yang nanti dipasang di config agent yang jalan di server tersebut.

## Cara jalankan (dev)

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # lalu isi DB_* sesuai PostgreSQL lokal
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
