import io
import zipfile
from pathlib import Path

from django.http import HttpResponse
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.filters import SearchFilter
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminOrReadOnly

from .authentication import AgentAPIKeyAuthentication
from .models import Server, ServerResourceMetric, ServerStatus
from .serializers import AgentHeartbeatSerializer, ServerResourceMetricSerializer, ServerSerializer

AGENT_BUNDLE_DIR = Path(__file__).resolve().parent / 'agent_bundle'


class ServerViewSet(viewsets.ModelViewSet):
    """
    CRUD server. Sidebar: Server > Daftar Server.
    Semua user login boleh lihat, hanya admin yang boleh tambah/edit/hapus.
    Hanya server milik organization user yang login yang kelihatan.
    """
    serializer_class = ServerSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['status']
    search_fields = ['name', 'ip_address', 'host']

    def get_queryset(self):
        return Server.objects.filter(organization=self.request.user.organization)


class ServerResourceMetricViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Riwayat resource server (read-only dari sisi user; data diisi oleh agent lewat heartbeat).
    Sidebar: Server > Monitoring / Resource.
    """
    serializer_class = ServerResourceMetricSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['server']

    def get_queryset(self):
        return ServerResourceMetric.objects.filter(server__organization=self.request.user.organization)


class AgentHeartbeatView(APIView):
    """
    POST /api/servers/agent/heartbeat/
    Header: X-Agent-Key: <agent_api_key>
    Dipanggil berkala oleh agent yang jalan di tiap server untuk update status
    'online' + kirim data CPU/RAM/disk terbaru.
    """
    authentication_classes = [AgentAPIKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = AgentHeartbeatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        server = request.user.server  # AuthenticatedAgent.server

        metric = ServerResourceMetric.objects.create(server=server, **serializer.validated_data)

        server.status = ServerStatus.ONLINE
        server.last_heartbeat = timezone.now()
        server.save(update_fields=['status', 'last_heartbeat'])

        return Response(ServerResourceMetricSerializer(metric).data, status=status.HTTP_201_CREATED)


class AgentDownloadView(APIView):
    """
    GET /api/servers/servers/{id}/download-agent/
    Generate .zip agent yang SUDAH terisi Agent API Key & alamat backend
    untuk server ini secara otomatis — user tinggal extract & pip install,
    gak perlu edit .env manual. Endpoint ini pakai JWT biasa (bukan agent key),
    karena yang download adalah manusia lewat dashboard, bukan agent itu sendiri.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        server = Server.objects.filter(id=pk, organization=request.user.organization).first()
        if server is None:
            return Response({'detail': 'Server tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)

        central_api_url = request.build_absolute_uri('/api').rstrip('/')

        env_content = (
            f'CENTRAL_API_URL={central_api_url}\n'
            f'AGENT_API_KEY={server.agent_api_key}\n'
            'HEARTBEAT_INTERVAL_SECONDS=30\n'
            'JOB_POLL_INTERVAL_SECONDS=60\n'
        )

        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as zf:
            zf.write(AGENT_BUNDLE_DIR / 'agent.py', 'agent.py')
            zf.write(AGENT_BUNDLE_DIR / 'requirements.txt', 'requirements.txt')
            zf.write(AGENT_BUNDLE_DIR / 'README.txt', 'README.txt')
            zf.writestr('.env', env_content)
        buffer.seek(0)

        filename = f'crontral-agent-{server.name.replace(" ", "-")}.zip'
        response = HttpResponse(buffer.getvalue(), content_type='application/zip')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response
