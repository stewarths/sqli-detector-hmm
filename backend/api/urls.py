from django.urls import path

from .views import (
    SQLIDetectionAPIView, 
    HealthCheckView,
    dataset_list,
    dataset_create,
    dataset_delete,
    dataset_stats,
    evaluation_metrics_api,
    detection_logs_list,
    dataset_update,
    log_label_update,
    user_list,
    user_detail,
    user_create,
    user_update,
    user_delete,
    dashboard_stats,
)

urlpatterns = [
    path('sqli/', SQLIDetectionAPIView.as_view(), name='detect_sqli'),
    path('health/', HealthCheckView.as_view(), name='health_check'),
    
    path('dataset/', dataset_list, name='dataset_list'),
    path('dataset/create/', dataset_create, name='dataset_create'),
    path('dataset/<int:dataset_id>/delete/', dataset_delete, name='dataset_delete'),
    path('dataset/<int:dataset_id>/update/', dataset_update, name='dataset_update'),
    path('dataset/stats/', dataset_stats, name='dataset_stats'),
    
    path('metrics/evaluation/', evaluation_metrics_api, name='evaluation_metrics'),
    path('logs/', detection_logs_list, name='detection_logs_list'),
    path('logs/<int:log_id>/label/', log_label_update, name='log_label_update'),
    
    path('users/', user_list, name='user_list'),
    path('users/<int:user_id>/', user_detail, name='user_detail'),
    path('users/create/', user_create, name='user_create'),
    path('users/<int:user_id>/update/', user_update, name='user_update'),
    path('users/<int:user_id>/delete/', user_delete, name='user_delete'),
    
    path('dashboard/stats/', dashboard_stats, name='dashboard_stats'),
]