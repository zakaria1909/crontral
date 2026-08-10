from rest_framework import serializers

from .models import LogExportRequest


class LogExportRequestSerializer(serializers.ModelSerializer):
    requested_by_username = serializers.CharField(source='requested_by.username', read_only=True)

    class Meta:
        model = LogExportRequest
        fields = ('id', 'format', 'filters', 'requested_by_username', 'created_at')
        read_only_fields = fields
