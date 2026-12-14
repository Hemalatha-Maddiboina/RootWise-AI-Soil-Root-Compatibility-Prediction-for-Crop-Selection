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

## 4. Installation & Execution (Windows PowerShell)

### Requirements

- Python 3.8–3.11 and `pip`
- Node.js with `npm`
- Git (to clone the repository)

The trained model artifacts and base CSV dataset are included in the repository. Model retraining is optional; normal startup uses the existing artifacts.

### First-time setup

Clone the repository and move into its root directory:

```powershell
git clone https://github.com/Hemalatha-Maddiboina/RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection.git
cd RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection
```

Create a Python virtual environment, install backend dependencies, and initialize the local SQLite database:

```powershell
py -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install --upgrade pip
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe backend\manage.py migrate
```

Install the JavaScript dependencies:

```powershell
cd frontend
npm install
cd ..
```

Django registers a SQLite `JSON_VALID` function for Python installations whose bundled SQLite library lacks JSON1 support. This is required by Django JSON fields in the hardware and telemetry tables.

### Recommended: development servers

Start the backend and frontend in **two PowerShell terminals**.

**Terminal 1 — backend API (`http://127.0.0.1:8000`):**

```powershell
cd C:\path\to\RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection
backend\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

**Terminal 2 — Vite frontend (`http://127.0.0.1:5173`):**

```powershell
cd C:\path\to\RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection\frontend
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`. Vite forwards `/api/*` requests to Django. Keep both terminals open while using the app; press `Ctrl+C` in each terminal to stop its server.

#### Start both services from one PowerShell terminal

After first-time setup, run the following commands line by line from the repository root. The backend opens in a separate window, while the frontend runs in the current terminal:

```powershell
cd C:\path\to\RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection
Start-Process -FilePath "$PWD\backend\.venv\Scripts\python.exe" -ArgumentList "manage.py runserver 127.0.0.1:8000" -WorkingDirectory "$PWD\backend"
Set-Location frontend
npm run dev -- --host 127.0.0.1
```

### Single-server demo

To serve the production-built React app and API through Django:

```powershell
cd C:\path\to\RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection\frontend
npm run build
cd ..\backend
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Open `http://127.0.0.1:8000`.

### Optional: retrain models and regenerate reports

Run this only when you want to rebuild models from the dataset. Training may take several minutes and replaces the existing model artifacts:

```powershell
cd C:\path\to\RootWise-AI-Soil-Root-Compatibility-Prediction-for-Crop-Selection\backend
..\.venv\Scripts\python.exe train_model.py
```

### Hardware mode and prediction behavior

In the Farmer Portal, select **Physical IoT Hardware**, enter the device ID, and save the manual/laboratory site values (soil type, bulk density, organic matter, and annual rainfall). A crop prediction requires both these site values and a valid sensor reading containing moisture, temperature, EC, pH, nitrogen, phosphorus, and potassium.

When site values are saved after a reading has arrived, the backend immediately recalculates the Top-5 prediction using the most recently stored sensor values. This updates the device state without creating an extra telemetry-history row. If site values are saved before the first sensor reading, the prediction is generated when the next valid reading arrives.

For ESP32 authentication, configure the device ID and a private key in the backend process before starting Django:

```powershell
$env:ROOTWISE_IOT_DEVICES = "ESP32-FIELD-01:replace-with-a-long-random-key"
backend\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Use the same device ID and key in the firmware. Do not expose the key in public repositories or use the development server on an untrusted public network. See [hardware/README.md](./hardware/README.md) for wiring, firmware, ThingSpeak setup, and simulated hardware testing.

### Troubleshooting

- **Frontend cannot reach the API:** confirm Django is running on port `8000` and Vite on `5173`, then reload the page.
- **Hardware status says disconnected:** check the device ID, authentication key, network connection, and latest sensor timestamp. A saved site profile alone cannot provide live sensor readings.
- **No Top-5 recommendation:** verify that all four site values are saved and all seven sensor values are valid. In hardware mode, a prediction is emitted only after both sets of values are available.
- **SQLite reports `JSON_VALID` errors:** install dependencies in the documented virtual environment and restart Django so the SQLite compatibility function is registered.
- **Camera access fails:** grant browser camera permission or upload a photo. Camera access generally requires localhost or HTTPS.
- **Frontend dependency/build issue:** from `frontend`, run `npm install`; use `npm run build` to check the production bundle.
- **Check backend health:** open `http://127.0.0.1:8000/api/health`.

---

## 5. REST API Endpoints

- `GET /api/iot/hardware?device_id=<id>`, `POST /api/iot/hardware` – Read hardware state or save manual site values; saving values recomputes a prediction when a sensor reading is already stored.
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
