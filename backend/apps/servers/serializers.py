import secrets

from rest_framework import serializers

from .models import Server, ServerResourceMetric


class ServerSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = Server
        fields = (
            'id', 'name', 'host', 'ip_address', 'ssh_port', 'agent_api_key',
            'os_info', 'status', 'last_heartbeat',
            'created_by', 'created_by_username', 'created_at', 'updated_at',
        )
        read_only_fields = ('id', 'agent_api_key', 'status', 'last_heartbeat', 'created_by', 'created_at', 'updated_at')

    def create(self, validated_data):
        validated_data['agent_api_key'] = secrets.token_hex(32)
        validated_data['created_by'] = self.context['request'].user
        validated_data['organization'] = self.context['request'].user.organization
        return super().create(validated_data)


class ServerResourceMetricSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServerResourceMetric
        fields = (
            'id', 'server', 'cpu_usage_percent', 'ram_usage_percent',
            'disk_usage_percent', 'load_average', 'recorded_at', 'created_at',
        )
        read_only_fields = ('id', 'created_at')


class AgentHeartbeatSerializer(serializers.Serializer):
    """Body yang dikirim agent tiap interval (mis. tiap 30 detik)."""
    cpu_usage_percent = serializers.FloatField()
    ram_usage_percent = serializers.FloatField()
    disk_usage_percent = serializers.FloatField(required=False, allow_null=True)
    load_average = serializers.FloatField(required=False, allow_null=True)
    recorded_at = serializers.DateTimeField()
