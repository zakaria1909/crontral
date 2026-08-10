from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AgentJobsListView, CronJobViewSet, JobExecutionReportView, JobExecutionViewSet, SchedulerView

app_name = 'cron_jobs'

router = DefaultRouter()
router.register('jobs', CronJobViewSet, basename='cron-job')
router.register('executions', JobExecutionViewSet, basename='job-execution')

urlpatterns = [
    path('scheduler/', SchedulerView.as_view(), name='scheduler'),
    path('agent/jobs/', AgentJobsListView.as_view(), name='agent-jobs'),
    path('agent/report/', JobExecutionReportView.as_view(), name='agent-report'),
    path('', include(router.urls)),
]
