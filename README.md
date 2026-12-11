# RootWise AI – Soil-Root Compatibility Prediction for Crop Selection

**RootWise AI** is an end-to-end Machine Learning and Full-Stack Web Application built for a final-year B.Tech CSE-AIML major project. It transforms the original `Root_Wise_AI_UI_Prototype` design into a genuine, data-driven agricultural intelligence platform trained on the 10,000-record `RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv` dataset.

---

## 1. Key Features

- **Genuine ML-Driven Multi-Crop Recommendation (`POST /api/predict`)**:
  - Uses pre-planting soil & environmental parameters (`Soil_Type`, `Soil_pH`, `Nitrogen_mg_kg`, `Phosphorus_mg_kg`, `Potassium_mg_kg`, `Soil_Moisture_pct`, `Soil_Temperature_C`, `Electrical_Conductivity_dS_m`, `Bulk_Density_g_cm3`, `Organic_Matter_pct`, `Annual_Rainfall_mm`).
  - Ranks **all 12 dataset crop classes** (`Chickpea`, `Cotton`, `Groundnut`, `Maize`, `Pearl millet`, `Potato`, `Rice`, `Sorghum`, `Soybean`, `Sugarcane`, `Tomato`, `Wheat`) using calibrated multiclass probabilities (`predict_proba`) and presents the **Top 5 suitable crops** plus transparent lower-ranked crops (ranks 6–12).
- **Leakage-Free Soil-Root Compatibility & Root Morphology Prediction**:
  - Post-planting root outcomes (`Root_Depth_cm`, `Root_Dry_Biomass_g`, `Total_Root_Length_cm`, `Root_Health`, `Compatibility_Score`) are strictly excluded from crop-classifier inputs to prevent data leakage.
  - Separate crop-conditioned regressors trained on `(11 soil features + Candidate Crop)` predict expected `Compatibility_Score` (0–100), `Root_Depth_cm`, `Root_Dry_Biomass_g`, and `Total_Root_Length_cm` for each candidate crop on the user's exact soil.
- **Data-Grounded Explainability**:
  - Evaluates every soil parameter against the crop's actual dataset interquartile range (25th–75th percentile) and soil-type distribution, highlighting `Optimal`, `Acceptable`, and `Limiting` factors alongside model feature importance.
- **IoT Cloud Dataset Upload & Combined Retraining (`/api/datasets/upload`, `/api/datasets/retrain`)**:
  - Upload CSV or JSON soil sensor exports from cloud IoT storage (with automatic column alias normalization for `ph`, `n`, `p`, `k`, `moisture`, `temp`, `ec`, `rainfall`, `soil_type`, `crop`, etc.).
  - Preserves the original 10,000-record dataset (`RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv`) intact and merges selected labeled IoT datasets for combined retraining.
  - Supports batch ML prediction and live simulation replay on uploaded unlabeled or labeled IoT datasets.
- **Live IoT Sensor Simulation & Telemetry Ingestion (`/api/iot/ingest`)**:
  - Stream real-time simulated sensor drift or replay uploaded cloud IoT dataset rows at configurable intervals with live updating Recharts telemetry and Top-5 crop recommendations.
- **Direct Camera Capture & Computer-Vision Sensor Fusion (`/api/analyze-image`)**:
  - Capture soil/root-zone photos directly via browser camera (`getUserMedia`) or upload images, extract RGB/HSV/iron-redness/dark-humus/ExG green cover/texture-roughness metrics using Pillow & NumPy, fuse them with live IoT sensor readings, and run the trained ML models.
- **Interactive Dashboards (Preserving Original Prototype Visual Identity)**:
  - **Public Landing Page & Farmer/Admin Portals** matching the green/earthy palette and layout of `Root_Wise_AI_UI_Prototype`.
  - **Soil Intelligence Studio (3D Concept)** synced with all 8 dataset soil textures and 12 crop root profiles.
  - **Soil Analysis Dashboard** with interactive nutrient/pH/moisture/organic-matter charts and Matplotlib/Seaborn EDA figures.
  - **Model Performance Dashboard** displaying real test metrics, 5-fold stratified CV results, interactive 12×12 confusion matrix, per-class precision/recall/F1 report, and feature importance.
  - **Prediction History** backed by **SQLite** (`backend/database/rootwise.db`) with view and delete support.

---

## 2. Project Structure

```text
RootWise-AI/
├── backend/
│   ├── manage.py                # Django CLI entry point
│   ├── rootwise_project/        # Django settings, root URLs (serves API + React dist), WSGI
│   ├── crop_api/                # Django app: PredictionRecord ORM model, REST views, admin
│   ├── app.py                   # Optional legacy Flask REST API
│   ├── preprocessing.py         # Dataset schema inspection, EDA stats, ColumnTransformer, validation
│   ├── train_model.py           # Stratified 80/20 split, 5-fold CV, 5 classifiers, 4 regressors, PNG plots
│   ├── predict.py               # Joblib inference pipeline, Top-5 ranking, IQR alignment explanations
│   ├── requirements.txt         # Python dependencies (Django, django-cors-headers, scikit-learn, xgboost...)
│   ├── dataset/
│   │   └── RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv
│   ├── models/
│   │   ├── best_crop_classifier.joblib
│   │   ├── label_encoder.joblib
│   │   ├── compatibility_regressor.joblib
│   │   ├── root_depth_regressor.joblib
│   │   ├── root_biomass_regressor.joblib
│   │   ├── root_length_regressor.joblib
│   │   ├── dataset_info.json
│   │   └── model_performance.json
│   ├── reports/
│   │   ├── soil_distributions.png
│   │   ├── crop_distribution.png
│   │   ├── correlation_heatmap.png
│   │   ├── feature_importance.png
│   │   ├── model_comparison.png
│   │   └── confusion_matrix.png
│   └── database/
│       └── rootwise_django.db
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api.js
│       ├── cropMeta.js
│       ├── index.css
│       ├── main.jsx
│       ├── App.jsx
│       └── components/
│           ├── LandingPage.jsx
│           ├── DashboardPage.jsx
│           ├── SoilStudioPage.jsx
│           ├── PredictPage.jsx
│           ├── ResultsPage.jsx
│           ├── SoilAnalysisPage.jsx
│           ├── ModelPerformancePage.jsx
│           ├── RootExplorerPage.jsx
│           ├── CropComparisonPage.jsx
│           ├── HistoryPage.jsx
│           └── AdminOverviewPage.jsx
└── README.md
```

---

## 3. Dataset & Machine Learning Evaluation Summary

- **Dataset**: `10,000` records × `17` columns (`0` missing values, `0` duplicate rows).
- **Soil Types (8)**: `Black`, `Clay`, `Clay loam`, `Loamy`, `Red`, `Sandy`, `Sandy loam`, `Silty`.
- **Crop Classes (12)**: `Chickpea`, `Cotton`, `Groundnut`, `Maize`, `Pearl millet`, `Potato`, `Rice`, `Sorghum`, `Soybean`, `Sugarcane`, `Tomato`, `Wheat`.
- **Split**: Stratified 80/20 train/test split (`8,000` train / `2,000` held-out test) + 5-fold stratified CV on training set.

### Classifier Comparison (Held-Out Test Set, N = 2,000)

| Model | Train Acc | Test Acc | Macro F1 | Top-3 Acc | Top-5 Acc | 5-Fold CV Acc |
|---|---:|---:|---:|---:|---:|---:|
| **Support Vector Machine (Selected)** | 64.98% | **55.75%** | **55.36%** | **86.35%** | 95.70% | 56.41% |
| XGBoost | 76.88% | 55.35% | 55.00% | 86.30% | **95.75%** | **56.86%** |
| Random Forest | 94.76% | 55.30% | 54.60% | 84.60% | 94.75% | 56.07% |
| K-Nearest Neighbors | 100.00% | 50.90% | 50.32% | 80.30% | 90.35% | 50.45% |
| Decision Tree | 67.49% | 43.60% | 43.45% | 67.50% | 78.30% | 42.45% |

> **Why Top-5 Accuracy is ~95.7% while Top-1 Accuracy is ~55.8%**: Each dataset row assigns a single observed crop label, even though overlapping soil nutrient/pH/moisture ranges can genuinely support 3–5 different crops. Probability-based multiclass ranking captures this agronomic overlap directly without fabricating artificial multi-label scores.

### Auxiliary Crop-Conditioned Regressors (Soil + Crop → Outcome, Held-Out Test Set)

- **Compatibility Score (`XGBRegressor`)**: R² = `0.5644`, MAE = `3.64`, RMSE = `4.56`
- **Root Depth (`Root_Depth_cm`)**: R² = `0.9306`, MAE = `6.30 cm`, RMSE = `8.20 cm`
- **Root Dry Biomass (`Root_Dry_Biomass_g`)**: R² = `0.8794`, MAE = `2.48 g`, RMSE = `3.25 g`
- **Total Root Length (`Total_Root_Length_cm`)**: R² = `0.7573`, MAE = `90.21 cm`, RMSE = `116.78 cm`

---

## 4. Installation & Execution Commands (Windows PowerShell)

### Option A: Run Django Backend + React Vite Dev Server (Recommended for Development)

**Terminal 1 – Django Backend (`http://127.0.0.1:8000`):**
```powershell
cd C:\Users\Dell\.gemini\antigravity\scratch\RootWise-AI\backend
.\.venv\Scripts\Activate.ps1
# Run migrations (creates database/rootwise_django.db)
python manage.py migrate
# (Optional: re-run training & EDA plots)
python train_model.py
# Start Django development server
python manage.py runserver 127.0.0.1:8000
```

**Terminal 2 – Frontend (React + Vite on `http://localhost:5173`):**
```powershell
cd C:\Users\Dell\.gemini\antigravity\scratch\RootWise-AI\frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to Django at `http://127.0.0.1:8000`.

### Option B: Single-Server Demo (Django serving built `frontend/dist`)

```powershell
cd C:\Users\Dell\.gemini\antigravity\scratch\RootWise-AI\frontend
npm run build
cd ..\backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```
Then open `http://127.0.0.1:8000` in your browser.

---

## 5. REST API Endpoints

- `GET /api/health` – Backend health, active model name, dataset size, and prediction count.
- `GET /api/dataset-info` – Dataset schema, missing/duplicate checks, IQR outliers, crop & soil distributions, and per-crop envelopes.
- `GET /api/model-performance` – Metrics for all 5 classifiers, confusion matrices, per-class reports, feature importances, and auxiliary regressor metrics.
- `POST /api/predict` – Validates soil input JSON, runs trained classifier + regressors, stores record in SQLite, returns Top-5 and all 12 ranked crops.
- `GET /api/prediction-history` – Returns stored predictions from SQLite.
- `GET /api/prediction-history/<id>` & `DELETE /api/prediction-history/<id>` – Fetch full prediction payload or delete a record.
- `GET /api/reports/<filename>` – Serves generated EDA and model evaluation PNG charts.
- `GET /api/datasets`, `POST /api/datasets/upload`, `POST /api/datasets/retrain`, `POST /api/datasets/<id>/predict-batch` – Manage preserved base + uploaded IoT cloud datasets, run batch predictions, and retrain ML models on combined datasets.
- `POST /api/iot/ingest`, `GET /api/iot/telemetry` – Ingest live IoT sensor readings and return real-time ML recommendations.
- `POST /api/analyze-image`, `GET /api/image-analyses` – Analyze camera-captured/uploaded soil & root images with computer vision and fuse with live sensor data.
