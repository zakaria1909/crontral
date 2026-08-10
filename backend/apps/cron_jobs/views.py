import logging

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminOrReadOnly
from apps.ai_detection import ml as ai_ml
from apps.servers.authentication import AgentAPIKeyAuthentication

from .models import CronJob, ExecutionStatus, JobExecution, JobStatus
from .serializers import CronJobSerializer, JobExecutionReportSerializer, JobExecutionSerializer

logger = logging.getLogger(__name__)


class CronJobViewSet(viewsets.ModelViewSet):
    """
    CRUD cron job. Sidebar: Cron Jobs > Semua Job / Tambah Job / Scheduler.
    Semua user login boleh lihat, hanya admin yang boleh tambah/edit/hapus/pause.
    Hanya job yang server-nya milik organization user yang login yang kelihatan.
    """
    serializer_class = CronJobSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status', 'server']

    def get_queryset(self):
        return CronJob.objects.select_related('server', 'created_by').filter(
            server__organization=self.request.user.organization,
        )


class JobExecutionViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Riwayat eksekusi job — read-only dari sisi dashboard.
    Sidebar: Cron Jobs > History, dan basis untuk Logs > Success/Failed
    (filter lewat query param ?status=success / ?status=failed).
    """
    serializer_class = JobExecutionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status', 'cron_job', 'cron_job__server']

    def get_queryset(self):
        return JobExecution.objects.select_related('cron_job', 'cron_job__server').filter(
            cron_job__server__organization=self.request.user.organization,
        )


class SchedulerView(APIView):
    """
    GET /api/cron-jobs/scheduler/
    Sidebar: Cron Jobs > Scheduler. Daftar job aktif beserta beberapa jadwal
    eksekusi berikutnya (dihitung dari cron_expression pakai croniter),
    diurutkan dari yang paling cepat jalan.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from datetime import datetime

        from croniter import CroniterBadCronError, croniter
        from django.utils import timezone

        jobs = CronJob.objects.select_related('server').filter(
            server__organization=request.user.organization,
            status=JobStatus.ACTIVE,
        )

        now = timezone.now()
        results = []
        for job in jobs:
            try:
                itr = croniter(job.cron_expression, now)
                upcoming = [itr.get_next(datetime) for _ in range(3)]
            except (CroniterBadCronError, ValueError):
                upcoming = []

            results.append({
                'id': str(job.id),
                'name': job.name,
                'server_name': job.server.name,
                'cron_expression': job.cron_expression,
                'next_runs': [t.isoformat() for t in upcoming],
            })

        results.sort(key=lambda r: r['next_runs'][0] if r['next_runs'] else '9999')
        return Response(results)


class AgentJobsListView(APIView):
    """
    GET /api/cron-jobs/agent/jobs/
    Header: X-Agent-Key: <agent_api_key>
    Dipanggil agent secara berkala untuk tahu job aktif apa saja yang harus
    dijalankan di server tersebut (dipakai untuk cek jadwal cron secara lokal).
    """
    authentication_classes = [AgentAPIKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        agent_server = request.user.server
        jobs = CronJob.objects.filter(server=agent_server, status=JobStatus.ACTIVE)
        return Response(CronJobSerializer(jobs, many=True).data)


class JobExecutionReportView(APIView):
    """
    POST /api/cron-jobs/agent/report/
    Header: X-Agent-Key: <agent_api_key>
    Dipanggil agent saat mulai & selesai menjalankan sebuah cron job.
    Kalau execution untuk (cron_job, started_at) yang sama sudah ada dan masih
    'running', ini akan meng-update jadi 'success'/'failed' (bukan bikin baris baru).
    """
    authentication_classes = [AgentAPIKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = JobExecutionReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        cron_job = data['cron_job']
        agent_server = request.user.server

        if cron_job.server_id != agent_server.id:
            return Response(
                {'detail': 'Cron job ini bukan milik server dengan API key tersebut.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        execution, _created = JobExecution.objects.update_or_create(
            cron_job=cron_job,
            started_at=data['started_at'],
            defaults={
                'status': data['status'],
                'exit_code': data.get('exit_code'),
                'finished_at': data.get('finished_at'),
                'duration_seconds': data.get('duration_seconds'),
                'stdout_log': data.get('stdout_log', ''),
                'stderr_log': data.get('stderr_log', ''),
                'cpu_usage_percent': data.get('cpu_usage_percent'),
                'ram_usage_percent': data.get('ram_usage_percent'),
            },
        )

        if execution.status in (ExecutionStatus.SUCCESS, ExecutionStatus.FAILED):
            try:
                ai_ml.score_execution(execution)
            except Exception:
                # Deteksi AI gagal gak boleh bikin laporan eksekusi dari agent ikut gagal,
                # tapi tetap dicatat di log server biar kelihatan kalau ada masalah.
                logger.exception('Gagal menjalankan AI detection untuk execution %s', execution.id)

        return Response(JobExecutionSerializer(execution).data, status=status.HTTP_201_CREATED)
