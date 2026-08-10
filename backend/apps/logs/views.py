import csv
import io
import json

from django.http import HttpResponse
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cron_jobs.models import JobExecution

from .models import ExportFormat, LogExportRequest

MAX_EXPORT_ROWS = 5000
ROW_FIELDS = ('job_name', 'server_name', 'status', 'exit_code', 'started_at', 'finished_at', 'duration_seconds')


def _scoped_queryset(request):
    qs = JobExecution.objects.select_related('cron_job', 'cron_job__server').filter(
        cron_job__server__organization=request.user.organization,
    ).order_by('-started_at')

    status_filter = request.query_params.get('status')
    if status_filter:
        qs = qs.filter(status=status_filter)

    server_filter = request.query_params.get('server')
    if server_filter:
        qs = qs.filter(cron_job__server_id=server_filter)

    cron_job_filter = request.query_params.get('cron_job')
    if cron_job_filter:
        qs = qs.filter(cron_job_id=cron_job_filter)

    date_from = request.query_params.get('date_from')
    if date_from:
        qs = qs.filter(started_at__date__gte=date_from)

    date_to = request.query_params.get('date_to')
    if date_to:
        qs = qs.filter(started_at__date__lte=date_to)

    return qs[:MAX_EXPORT_ROWS]


def _row(execution):
    return {
        'job_name': execution.cron_job.name,
        'server_name': execution.cron_job.server.name,
        'status': execution.status,
        'exit_code': execution.exit_code,
        'started_at': execution.started_at.isoformat() if execution.started_at else None,
        'finished_at': execution.finished_at.isoformat() if execution.finished_at else None,
        'duration_seconds': execution.duration_seconds,
    }


def _build_csv(executions):
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=ROW_FIELDS)
    writer.writeheader()
    for execution in executions:
        writer.writerow(_row(execution))
    return buffer.getvalue()


def _build_json(executions):
    return json.dumps([_row(e) for e in executions], indent=2)


def _build_pdf(executions):
    from fpdf import FPDF

    pdf = FPDF(orientation='L', unit='mm', format='A4')
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'Crontral - Riwayat Eksekusi Job', new_x='LMARGIN', new_y='NEXT')
    pdf.set_font('Helvetica', '', 8)

    col_widths = (60, 45, 25, 20, 45, 45, 30)
    headers = ('Job', 'Server', 'Status', 'Exit Code', 'Mulai', 'Selesai', 'Durasi (s)')

    pdf.set_font('Helvetica', 'B', 8)
    for width, header in zip(col_widths, headers):
        pdf.cell(width, 8, header, border=1)
    pdf.ln()

    pdf.set_font('Helvetica', '', 8)
    for execution in executions:
        row = _row(execution)
        values = (
            row['job_name'][:35],
            row['server_name'][:28],
            row['status'],
            str(row['exit_code']) if row['exit_code'] is not None else '-',
            (row['started_at'] or '-')[:19],
            (row['finished_at'] or '-')[:19],
            f"{row['duration_seconds']:.1f}" if row['duration_seconds'] is not None else '-',
        )
        for width, value in zip(col_widths, values):
            pdf.cell(width, 7, str(value), border=1)
        pdf.ln()

    return bytes(pdf.output())


class LogExportView(APIView):
    """
    GET /api/logs/export/?export_format=csv|json|pdf&status=&server=&cron_job=&date_from=&date_to=
    Export riwayat eksekusi job (di organization user yang login) ke file.
    Maksimal 5000 baris per export.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        export_format = request.query_params.get('export_format', ExportFormat.CSV)
        if export_format not in ExportFormat.values:
            return Response(
                {'detail': f'format harus salah satu dari: {", ".join(ExportFormat.values)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        executions = list(_scoped_queryset(request))

        if export_format == ExportFormat.CSV:
            content = _build_csv(executions)
            content_type = 'text/csv'
            filename = 'crontral_logs.csv'
        elif export_format == ExportFormat.JSON:
            content = _build_json(executions)
            content_type = 'application/json'
            filename = 'crontral_logs.json'
        else:
            content = _build_pdf(executions)
            content_type = 'application/pdf'
            filename = 'crontral_logs.pdf'

        LogExportRequest.objects.create(
            requested_by=request.user,
            format=export_format,
            filters={k: v for k, v in request.query_params.items() if k != 'export_format'},
        )

        response = HttpResponse(content, content_type=content_type)
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


class LogExportHistoryView(APIView):
    """GET /api/logs/export-history/ — riwayat export yang pernah diminta di organization ini."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from .serializers import LogExportRequestSerializer

        history = LogExportRequest.objects.filter(
            requested_by__organization=request.user.organization,
        ).select_related('requested_by')[:50]
        return Response(LogExportRequestSerializer(history, many=True).data)
