# Crontral — Centralized CRON Management Platform

Website manajemen cron job terpusat dengan deteksi anomali berbasis AI.

## Struktur Project

```
crontral/
├── backend/          # Django + Django REST Framework + PostgreSQL
│   ├── config/       # settings, root urls
│   └── apps/
│       ├── accounts/       # auth: register/login (username/email + Google), verifikasi email, roles
│       ├── servers/        # Daftar Server, Monitoring, Resource
│       ├── cron_jobs/      # Semua Job, Tambah Job, Scheduler, History
│       ├── logs/           # Success, Failed, Export
│       └── ai_detection/   # Predictions, Anomaly Detection, Recommendations, Model Performance
│   ├── SCHEMA.md      # dokumentasi lengkap skema database
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/         # Next.js
    ├── app/
    │   ├── (auth)/login, register, verify-email
    │   └── dashboard/
    │       ├── server/, cron-jobs/, logs/, ai-detection/, users/, settings/
    ├── components/{ui,dashboard,auth}
    └── package.json
```

Status saat ini: **struktur project & schema database backend sudah jadi** (models Django
untuk semua tabel + migrasi tervalidasi). Struktur folder frontend sudah disiapkan
mengikuti sidebar di desain, tapi halaman & komponennya belum diisi.

Lihat `backend/SCHEMA.md` untuk detail tiap tabel, relasi antar tabel, dan alur
pipeline AI detection.

## Langkah selanjutnya (belum dikerjakan)
1. Sistem autentikasi (serializers/views untuk register, login, verifikasi email, Google OAuth, JWT).
2. API untuk cron_jobs, servers, logs (CRUD + filter).
3. Agent service yang jalan di tiap server untuk eksekusi cron & kirim heartbeat/metric.
4. Pipeline training model AI (Isolation Forest dulu, paling simpel untuk anomaly detection).
5. Frontend: landing page, form login/register, layout dashboard + sidebar, halaman tiap menu.
