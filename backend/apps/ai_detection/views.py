from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole

from . import ml
from .models import AIModelVersion, AnomalyPrediction, PredictionLabel
from .serializers import AIModelVersionSerializer, AnomalyPredictionSerializer


class AnomalyPredictionViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET /api/ai-detection/predictions/?label=warning
    Sidebar: AI Detection > Predictions. Semua user login boleh lihat.
    """
    serializer_class = AnomalyPredictionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['label']

    def get_queryset(self):
        return AnomalyPrediction.objects.select_related(
            'job_execution', 'job_execution__cron_job', 'job_execution__cron_job__server',
        ).filter(job_execution__cron_job__server__organization=self.request.user.organization)


class AnomalyListView(APIView):
    """
    GET /api/ai-detection/anomalies/
    Sidebar: AI Detection > Anomaly Detection. Cuma yang label != normal.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        predictions = AnomalyPrediction.objects.select_related(
            'job_execution', 'job_execution__cron_job', 'job_execution__cron_job__server',
        ).filter(
            job_execution__cron_job__server__organization=request.user.organization,
        ).exclude(label=PredictionLabel.NORMAL)
        return Response(AnomalyPredictionSerializer(predictions, many=True).data)


class RecommendationListView(APIView):
    """
    GET /api/ai-detection/recommendations/
    Sidebar: AI Detection > Recommendations. Cuma yang punya teks rekomendasi.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        predictions = AnomalyPrediction.objects.select_related(
            'job_execution', 'job_execution__cron_job', 'job_execution__cron_job__server',
        ).filter(
            job_execution__cron_job__server__organization=request.user.organization,
            recommendation__isnull=False,
        ).exclude(recommendation='')
        return Response(AnomalyPredictionSerializer(predictions, many=True).data)


class ModelPerformanceViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET /api/ai-detection/models/
    Sidebar: AI Detection > Model Performance.
    """
    serializer_class = AIModelVersionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AIModelVersion.objects.filter(organization=self.request.user.organization)


class RunDetectionView(APIView):
    """
    POST /api/ai-detection/run-detection/
    Skor ulang semua eksekusi yang belum dianalisis di organization ini.
    Bisa dipanggil manual dari dashboard ("Run Detection Now").
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        count = ml.run_detection_for_organization(request.user.organization)
        return Response({'message': f'{count} eksekusi berhasil dianalisis.', 'scored_count': count})


class TrainModelView(APIView):
    """
    POST /api/ai-detection/train-model/
    Latih model Isolation Forest baru dari histori organization ini. Admin-only,
    karena ini operasi berat & mengubah model yang dipakai buat semua prediksi berikutnya.
    """
    permission_classes = [IsAdminRole]

    def post(self, request):
        try:
            version = ml.train_isolation_forest(request.user.organization)
        except ValueError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(AIModelVersionSerializer(version).data, status=status.HTTP_201_CREATED)
