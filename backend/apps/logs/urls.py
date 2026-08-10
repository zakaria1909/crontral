from django.urls import path

from .views import LogExportHistoryView, LogExportView

app_name = 'logs'

urlpatterns = [
    path('export/', LogExportView.as_view(), name='export'),
    path('export-history/', LogExportHistoryView.as_view(), name='export-history'),
]
