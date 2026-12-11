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
