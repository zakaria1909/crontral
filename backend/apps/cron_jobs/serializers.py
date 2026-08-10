from rest_framework import serializers

from .models import CronJob, ExecutionStatus, JobExecution


class CronJobSerializer(serializers.ModelSerializer):
    server_name = serializers.CharField(source='server.name', read_only=True)
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = CronJob
        fields = (
            'id', 'name', 'description', 'server', 'server_name', 'command',
            'cron_expression', 'timeout_seconds', 'status',
            'created_by', 'created_by_username', 'created_at', 'updated_at',
        )
        read_only_fields = ('id', 'created_by', 'created_at', 'updated_at')

    def validate_server(self, server):
        request_user = self.context['request'].user
        if server.organization_id != request_user.organization_id:
            raise serializers.ValidationError('Server tidak ditemukan di organization kamu.')
        return server

    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)


class JobExecutionSerializer(serializers.ModelSerializer):
    cron_job_name = serializers.CharField(source='cron_job.name', read_only=True)
    server_name = serializers.CharField(source='cron_job.server.name', read_only=True)

    class Meta:
        model = JobExecution
        fields = (
            'id', 'cron_job', 'cron_job_name', 'server_name', 'status', 'exit_code',
            'started_at', 'finished_at', 'duration_seconds',
            'stdout_log', 'stderr_log', 'cpu_usage_percent', 'ram_usage_percent', 'created_at',
        )
        read_only_fields = fields


class JobExecutionReportSerializer(serializers.Serializer):
    """
    Body yang dikirim agent setelah selesai (atau mulai) menjalankan sebuah cron job.
    Kalau finished_at diisi, status wajib 'success'/'failed'.
    """
    cron_job = serializers.PrimaryKeyRelatedField(queryset=CronJob.objects.all())
    status = serializers.ChoiceField(choices=ExecutionStatus.choices)
    exit_code = serializers.IntegerField(required=False, allow_null=True)
    started_at = serializers.DateTimeField()
    finished_at = serializers.DateTimeField(required=False, allow_null=True)
    duration_seconds = serializers.FloatField(required=False, allow_null=True)
    stdout_log = serializers.CharField(required=False, allow_blank=True)
    stderr_log = serializers.CharField(required=False, allow_blank=True)
    cpu_usage_percent = serializers.FloatField(required=False, allow_null=True)
    ram_usage_percent = serializers.FloatField(required=False, allow_null=True)

    def validate(self, attrs):
        if attrs['status'] != ExecutionStatus.RUNNING and not attrs.get('finished_at'):
            raise serializers.ValidationError({'finished_at': 'Wajib diisi kalau status sudah success/failed.'})
        return attrs
