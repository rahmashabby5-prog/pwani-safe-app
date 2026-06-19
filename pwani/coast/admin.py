from django.contrib import admin

from .models import PollutionReport


@admin.register(PollutionReport)
class PollutionReportAdmin(admin.ModelAdmin):
    list_display = (
        'case_number',
        'pollution_type',
        'location',
        'severity',
        'reporter_type',
        'status',
        'incident_date',
        'created_at',
    )
    list_filter = (
        'pollution_type',
        'severity',
        'reporter_type',
        'status',
        'incident_date',
        'created_at',
    )
    search_fields = (
        'case_number',
        'location',
        'description',
        'ai_category',
    )
    ordering = ('-created_at',)
    list_editable = ('status',)
    readonly_fields = ('created_at', 'updated_at')
