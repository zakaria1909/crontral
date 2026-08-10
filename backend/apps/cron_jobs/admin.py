from django.contrib import admin

from .models import CronJob, JobExecution


@admin.register(CronJob)
class CronJobAdmin(admin.ModelAdmin):
    list_display = ('name', 'server', 'cron_expression', 'status', 'created_by', 'created_at')
    list_filter = ('status', 'server')
    search_fields = ('name', 'command')


@admin.register(JobExecution)
class JobExecutionAdmin(admin.ModelAdmin):
    list_display = ('cron_job', 'status', 'exit_code', 'started_at', 'finished_at', 'duration_seconds')
    list_filter = ('status', 'cron_job__server')
    date_hierarchy = 'started_at'
