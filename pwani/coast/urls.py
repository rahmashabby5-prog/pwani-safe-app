from django.urls import path
from . import views

urlpatterns = [
    path('', views.landingpage, name='home'),
    path('landing/', views.landingpage, name='landing'),
    path('report/', views.report_incident, name='report'),
    path('analytics/', views.analytics, name='analytics'),
    path('secure/', views.secure, name='secure'),
    path('officer/', views.officer, name='officer'),
    path('officer/logout/', views.officer_logout, name='officer_logout'),
    path('officer/update-status/<int:report_id>/', views.update_report_status, name='update_report_status'),
    path('api/analyze-incident-photo/', views.analyze_incident_photo, name='analyze_incident_photo'),
]
