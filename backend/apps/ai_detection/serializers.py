from rest_framework import serializers

from .models import AIModelVersion, AnomalyPrediction


class AnomalyPredictionSerializer(serializers.ModelSerializer):
    cron_job_name = serializers.CharField(source='job_execution.cron_job.name', read_only=True)
    server_name = serializers.CharField(source='job_execution.cron_job.server.name', read_only=True)
    execution_status = serializers.CharField(source='job_execution.status', read_only=True)
    started_at = serializers.DateTimeField(source='job_execution.started_at', read_only=True)

    class Meta:
        model = AnomalyPrediction
        fields = (
            'id', 'job_execution', 'cron_job_name', 'server_name', 'execution_status', 'started_at',
            'model_type', 'label', 'anomaly_score', 'confidence', 'features', 'recommendation', 'created_at',
        )
        read_only_fields = fields


class AIModelVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIModelVersion
        fields = (
            'id', 'model_type', 'version', 'accuracy', 'precision', 'recall', 'f1_score',
            'training_data_size', 'is_active', 'trained_at', 'created_at',
        )
        read_only_fields = fields
