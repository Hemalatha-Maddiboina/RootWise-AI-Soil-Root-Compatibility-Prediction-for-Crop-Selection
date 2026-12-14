from django.db import models


class PredictionRecord(models.Model):
    """Stores soil input profiles and ML-generated multi-crop predictions."""

    created_at = models.DateTimeField(auto_now_add=True)
    soil_type = models.CharField(max_length=50)
    soil_ph = models.FloatField()
    nitrogen_mg_kg = models.FloatField()
    phosphorus_mg_kg = models.FloatField()
    potassium_mg_kg = models.FloatField()
    soil_moisture_pct = models.FloatField()
    soil_temperature_c = models.FloatField()
    ec_ds_m = models.FloatField()
    bulk_density_g_cm3 = models.FloatField()
    organic_matter_pct = models.FloatField()
    annual_rainfall_mm = models.FloatField()

    top_crop = models.CharField(max_length=80)
    top_probability_pct = models.FloatField()
    top_compatibility_score = models.FloatField()
    model_used = models.CharField(max_length=120)

    input_json = models.TextField()
    top_recommendations_json = models.TextField()
    full_result_json = models.TextField()

    class Meta:
        ordering = ["-id"]

    def __str__(self) -> str:
        return f"#{self.id} {self.top_crop} ({self.soil_type}, pH {self.soil_ph})"


class DatasetUpload(models.Model):
    """Tracks cloud/IoT datasets uploaded by the user alongside the base 10K dataset."""

    uploaded_at = models.DateTimeField(auto_now_add=True)
    name = models.CharField(max_length=120)
    filename = models.CharField(max_length=200)
    file_path = models.CharField(max_length=400)
    source_type = models.CharField(max_length=60, default="iot_cloud_upload")
    row_count = models.IntegerField(default=0)
    has_crop_labels = models.BooleanField(default=False)
    included_in_training = models.BooleanField(default=True)
    schema_summary_json = models.TextField(default="{}")

    class Meta:
        ordering = ["-id"]

    def __str__(self) -> str:
        return f"{self.name} ({self.row_count} rows, labeled={self.has_crop_labels})"


class IoTTelemetryRecord(models.Model):
    """Stores incoming or simulated live IoT sensor readings and real-time crop predictions."""

    created_at = models.DateTimeField(auto_now_add=True)
    device_id = models.CharField(max_length=80, default="IOT-SOIL-NODE-01")
    source = models.CharField(max_length=50, default="live_simulation")
    soil_type = models.CharField(max_length=50)
    soil_ph = models.FloatField()
    nitrogen_mg_kg = models.FloatField()
    phosphorus_mg_kg = models.FloatField()
    potassium_mg_kg = models.FloatField()
    soil_moisture_pct = models.FloatField()
    soil_temperature_c = models.FloatField()
    ec_ds_m = models.FloatField()
    bulk_density_g_cm3 = models.FloatField()
    organic_matter_pct = models.FloatField()
    annual_rainfall_mm = models.FloatField()
    top_crop = models.CharField(max_length=80)
    top_probability_pct = models.FloatField()
    top_compatibility_score = models.FloatField()

    class Meta:
        ordering = ["-id"]


class SoilImageAnalysis(models.Model):
    """Stores camera-captured or uploaded soil/root photos, CV cues, and fused ML predictions."""

    created_at = models.DateTimeField(auto_now_add=True)
    image_filename = models.CharField(max_length=200)
    suggested_soil_type = models.CharField(max_length=50)
    visual_moisture_cue = models.CharField(max_length=80)
    green_cover_pct = models.FloatField(default=0.0)
    cv_metrics_json = models.TextField(default="{}")
    fused_input_json = models.TextField(default="{}")
    combined_prediction_json = models.TextField(default="{}")

    class Meta:
        ordering = ["-id"]


class HardwareDevice(models.Model):
    """Latest state of a physical (or test) IoT node, plus its manual site values."""

    device_id = models.CharField(max_length=80, unique=True)
    source = models.CharField(max_length=50, blank=True)
    last_seen = models.DateTimeField(null=True)
    measured_at = models.DateTimeField(null=True)
    readings = models.JSONField(default=dict)
    errors = models.JSONField(default=list)
    profile = models.JSONField(default=dict)
    prediction = models.JSONField(null=True)
