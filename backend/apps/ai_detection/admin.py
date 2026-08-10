from django.contrib import admin

from .models import AnomalyPrediction, AIModelVersion


@admin.register(AnomalyPrediction)
class AnomalyPredictionAdmin(admin.ModelAdmin):
    list_display = ('job_execution', 'label', 'model_type', 'anomaly_score', 'confidence', 'created_at')
    list_filter = ('label', 'model_type')
    date_hierarchy = 'created_at'


@admin.register(AIModelVersion)
class AIModelVersionAdmin(admin.ModelAdmin):
    list_display = ('organization', 'model_type', 'version', 'training_data_size', 'is_active', 'trained_at')
    list_filter = ('model_type', 'is_active', 'organization')
