from django.urls import path
from . import iot_hardware, views

urlpatterns = [
    path("health", views.health, name="api-health"),
    path("dataset-info", views.dataset_info, name="api-dataset-info"),
    path("model-performance", views.model_performance, name="api-model-performance"),
    path("predict", views.predict, name="api-predict"),
    path("prediction-history", views.prediction_history, name="api-prediction-history"),
    path("prediction-history/<int:pred_id>", views.prediction_history_detail, name="api-prediction-detail"),
    path("reports/<str:filename>", views.serve_report_image, name="api-report-image"),
    # IoT Cloud Dataset Upload, Batch Prediction & Combined Retraining
    path("datasets", views.list_datasets, name="api-datasets"),
    path("datasets/upload", views.upload_iot_dataset, name="api-dataset-upload"),
    path("datasets/retrain", views.retrain_models, name="api-dataset-retrain"),
    path("datasets/sample-template", views.sample_iot_template, name="api-dataset-template"),
    path("datasets/<int:ds_id>", views.dataset_detail, name="api-dataset-detail"),
    path("datasets/<int:ds_id>/rows", views.dataset_rows, name="api-dataset-rows"),
    path("datasets/<int:ds_id>/predict-batch", views.dataset_predict_batch, name="api-dataset-predict-batch"),
    # Live IoT Sensor Simulation & Telemetry Ingestion
    path("iot/ingest", views.iot_ingest, name="api-iot-ingest"),
    path("iot/telemetry", views.iot_ingest, name="api-iot-telemetry"),
    path("iot/hardware", iot_hardware.hardware_state, name="api-iot-hardware"),
    # Direct Camera Capture & Computer Vision + Sensor Fusion
    path("analyze-image", views.analyze_image, name="api-analyze-image"),
    path("image-analyses", views.list_image_analyses, name="api-image-analyses"),
    path("media/captures/<str:filename>", views.serve_capture_image, name="api-capture-image"),
]
