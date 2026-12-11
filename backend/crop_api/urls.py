from django.urls import path
from . import views

urlpatterns = [
    path("health", views.health, name="api-health"),
    path("dataset-info", views.dataset_info, name="api-dataset-info"),
    path("model-performance", views.model_performance, name="api-model-performance"),
    path("predict", views.predict, name="api-predict"),
    path("prediction-history", views.prediction_history, name="api-prediction-history"),
    path("prediction-history/<int:pred_id>", views.prediction_history_detail, name="api-prediction-detail"),
    path("reports/<str:filename>", views.serve_report_image, name="api-report-image"),
]
