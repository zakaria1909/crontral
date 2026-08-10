from rest_framework import exceptions
from rest_framework.authentication import BaseAuthentication

from .models import Server


class AuthenticatedAgent:
    """Wrapper supaya lolos permission IsAuthenticated tanpa jadi User Django beneran."""
    is_authenticated = True

    def __init__(self, server: Server):
        self.server = server

    def __str__(self):
        return f'agent:{self.server.name}'


class AgentAPIKeyAuthentication(BaseAuthentication):
    """
    Dipakai oleh agent yang jalan di tiap server untuk kirim heartbeat/metric/hasil
    eksekusi cron ke Central API. Header: X-Agent-Key: <agent_api_key>
    """

    def authenticate(self, request):
        api_key = request.headers.get('X-Agent-Key')
        if not api_key:
            return None

        try:
            server = Server.objects.get(agent_api_key=api_key)
        except Server.DoesNotExist:
            raise exceptions.AuthenticationFailed('X-Agent-Key tidak valid.')

        return (AuthenticatedAgent(server), None)
