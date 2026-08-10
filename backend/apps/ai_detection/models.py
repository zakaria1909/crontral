import uuid

from django.db import models

from apps.cron_jobs.models import JobExecution


class PredictionLabel(models.TextChoices):
    NORMAL = 'normal', 'Normal'
    WARNING = 'warning', 'Warning'
    CRITICAL = 'critical', 'Critical'


class AIModelType(models.TextChoices):
    RULE_BASED = 'rule_based', 'Rule-based (heuristik)'
    ISOLATION_FOREST = 'isolation_forest', 'Isolation Forest'
    RANDOM_FOREST = 'random_forest', 'Random Forest'
    LSTM = 'lstm', 'LSTM'


class AnomalyPrediction(models.Model):
    """
    Hasil prediksi AI untuk satu JobExecution.
    Sidebar: AI Detection > Predictions / Anomaly Detection / Recommendations.

    Fitur yang dipakai (sesuai alur AI Detection):
      - duration_seconds       -> dari JobExecution
      - exit_code              -> dari JobExecution
      - fail_frequency_7d      -> dihitung dari histori job dalam 7 hari
      - hour_of_day            -> dari started_at
      - cpu_usage_percent      -> dari JobExecution
      - ram_usage_percent      -> dari JobExecution
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job_execution = models.OneToOneField(JobExecution, on_delete=models.CASCADE, related_name='anomaly_prediction')

    model_type = models.CharField(max_length=30, choices=AIModelType.choices, default=AIModelType.ISOLATION_FOREST)
    label = models.CharField(max_length=20, choices=PredictionLabel.choices)
    anomaly_score = models.FloatField(help_text='Skor mentah dari model, makin rendah/tinggi = makin anomali tergantung model')
    confidence = models.FloatField(null=True, blank=True)

    # Snapshot feature vector yang dipakai saat prediksi (untuk audit & retraining)
    features = models.JSONField(
        default=dict,
        help_text='{"duration": .., "exit_code": .., "fail_frequency_7d": .., "hour_of_day": .., "cpu": .., "ram": ..}',
    )
    recommendation = models.TextField(null=True, blank=True, help_text='Saran perbaikan otomatis dari sistem')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'anomaly_predictions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['label']),
            models.Index(fields=['-created_at']),
        ]

    def __str__(self):
        return f'{self.job_execution.cron_job.name} -> {self.label} ({self.anomaly_score:.3f})'


class AIModelVersion(models.Model):
    """
    Sidebar: AI Detection > Model Performance.
    Melacak versi model yang sudah dilatih & metrik evaluasinya.
    Di-scope per organization karena pola job tiap organization beda-beda.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey('accounts.Organization', on_delete=models.CASCADE, related_name='ai_models', null=True)
    model_type = models.CharField(max_length=30, choices=AIModelType.choices)
    version = models.CharField(max_length=50)

    accuracy = models.FloatField(null=True, blank=True)
    precision = models.FloatField(null=True, blank=True)
    recall = models.FloatField(null=True, blank=True)
    f1_score = models.FloatField(null=True, blank=True)

    training_data_size = models.PositiveIntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=False, help_text='Model versi ini yang sedang dipakai untuk prediksi live')

    trained_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_model_versions'
        ordering = ['-trained_at']
        unique_together = ('organization', 'model_type', 'version')

    def __str__(self):
        return f'{self.model_type} v{self.version}'
