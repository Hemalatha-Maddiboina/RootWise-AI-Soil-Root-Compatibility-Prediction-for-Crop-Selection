from django.contrib import admin
from .models import DatasetUpload, IoTTelemetryRecord, PredictionRecord, SoilImageAnalysis


@admin.register(PredictionRecord)
class PredictionRecordAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "created_at",
        "soil_type",
        "soil_ph",
        "top_crop",
        "top_probability_pct",
        "top_compatibility_score",
        "model_used",
    )
    list_filter = ("soil_type", "top_crop", "model_used")
    search_fields = ("soil_type", "top_crop")


@admin.register(DatasetUpload)
class DatasetUploadAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "row_count", "has_crop_labels", "included_in_training", "uploaded_at")
    list_filter = ("has_crop_labels", "included_in_training")


@admin.register(IoTTelemetryRecord)
class IoTTelemetryRecordAdmin(admin.ModelAdmin):
    list_display = ("id", "device_id", "source", "soil_type", "top_crop", "top_probability_pct", "created_at")


@admin.register(SoilImageAnalysis)
class SoilImageAnalysisAdmin(admin.ModelAdmin):
    list_display = ("id", "image_filename", "suggested_soil_type", "visual_moisture_cue", "green_cover_pct", "created_at")
