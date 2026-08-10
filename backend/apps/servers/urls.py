from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AgentDownloadView, AgentHeartbeatView, ServerResourceMetricViewSet, ServerViewSet

app_name = 'servers'

router = DefaultRouter()
router.register('servers', ServerViewSet, basename='server')
router.register('metrics', ServerResourceMetricViewSet, basename='server-metric')

urlpatterns = [
    path('agent/heartbeat/', AgentHeartbeatView.as_view(), name='agent-heartbeat'),
    path('servers/<uuid:pk>/download-agent/', AgentDownloadView.as_view(), name='download-agent'),
    path('', include(router.urls)),
]
