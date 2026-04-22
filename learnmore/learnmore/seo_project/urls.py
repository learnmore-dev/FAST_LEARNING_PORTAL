from django.urls import path
from . import views

app_name = 'rankchecker'

urlpatterns = [
    # Main pages
    path('', views.index, name='index'),
    path('check/', views.check, name='check'),
    path('bulk/', views.bulk_check, name='bulk_check'),
    path('history/', views.history, name='history'),
    path('dashboard/', views.dashboard, name='dashboard'),
    
    # Detail views
    path('ranking/<int:pk>/', views.ranking_details, name='ranking_details'),
    
    # API endpoints
    path('api/check/', views.api_check_rank, name='api_check'),
    
    # Export
    path('export/', views.export_data, name='export_data'),
]