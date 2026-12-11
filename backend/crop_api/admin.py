from django.contrib import admin
from .models import PredictionRecord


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
