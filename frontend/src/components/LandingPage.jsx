import React from 'react';

export default function LandingPage({ onNavigate, onSwitchRole, datasetInfo, modelPerf }) {
  const totalRecords = datasetInfo?.shape?.rows?.toLocaleString() || '10,000';
  const cropCount = datasetInfo?.crops?.length || 12;
  const bestModel = modelPerf?.best_model_name || 'Trained ML Classifier';
  const top5Acc = modelPerf?.models?.[0]?.top_5_accuracy
    ? `${(modelPerf.models[0].top_5_accuracy * 100).toFixed(1)}%`
    : '95.7%';

  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">AI-powered soil-root crop intelligence</div>
          <h1>
            Grow Smarter.
            <br />
            <span>Root Deeper.</span>
            <br />
            Harvest Better.
          </h1>
          <p>
            Analyze your soil&apos;s chemical and physical properties, evaluate soil-root compatibility,
            and receive data-driven multi-crop recommendations powered by machine learning trained on{' '}
            <strong>{totalRecords}</strong> soil-root observations across{' '}
            <strong>{cropCount}</strong> crop classes.
          </p>
          <div className="hero-actions">
            <button className="btn" onClick={() => onNavigate('recommend')}>
              Run AI Crop Prediction →
            </button>
            <button className="btn light" onClick={() => onNavigate('dashboard')}>
              Explore Farmer Portal
            </button>
            <button className="btn outline" onClick={() => onSwitchRole('admin')}>
              Model Analytics &amp; Admin
            </button>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 24 }}>
            <span className="pill">Dataset: {totalRecords} Records</span>
            <span className="pill">Model: {bestModel}</span>
            <span className="pill">Top-5 Test Accuracy: {top5Acc}</span>
          </div>
        </div>
        <div className="hero-art">
          <div className="sun" />
          <div className="field" />
          <div className="earth" />
          <div className="plant">🌱</div>
          <div className="roots">╱╲╱╲</div>
        </div>
      </section>

      <section className="section">
        <div className="eyebrow">Platform capabilities</div>
        <h2>One platform. Smarter growing decisions.</h2>
        <p className="sub">
          An integrated B.Tech CSE-AIML system connecting soil chemistry, root morphology, environmental
          rainfall context, and explainable multiclass machine learning predictions.
        </p>
        <div className="grid">
          <div className="feature">
            <div className="ico">🧪</div>
            <h3>Soil Intelligence</h3>
            <p>
              Capture pH, NPK nutrients, moisture, temperature, EC, bulk density, organic matter,
              soil texture, and annual rainfall in one validated profile.
            </p>
          </div>
          <div className="feature">
            <div className="ico">🌿</div>
            <h3>Root Compatibility</h3>
            <p>
              Predict crop-specific root depth, dry biomass, total root length, and soil-root
              compatibility scores using leakage-free regression models.
            </p>
          </div>
          <div className="feature">
            <div className="ico">🤖</div>
            <h3>Top-5 Crop Ranking</h3>
            <p>
              Rank all {cropCount} crops with calibrated multiclass probabilities and transparent
              IQR parameter alignment explanations.
            </p>
          </div>
          <div className="feature">
            <div className="ico">📊</div>
            <h3>Model Performance</h3>
            <p>
              Compare SVM, XGBoost, Random Forest, KNN, and Decision Tree across stratified
              test metrics, 5-fold CV, confusion matrices, and feature importance.
            </p>
          </div>
          <div className="feature">
            <div className="ico">🌍</div>
            <h3>Soil Analysis Dashboard</h3>
            <p>
              Explore nutrient distributions, pH ranges, organic matter, and correlation heatmaps
              across all 8 soil textures in the dataset.
            </p>
          </div>
          <div className="feature">
            <div className="ico">🕘</div>
            <h3>Persistent History</h3>
            <p>
              Store every soil assessment and Top-5 crop recommendation in SQLite for full
              auditability, comparison, and report review.
            </p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <b>ROOT WISE AI</b>
        <span>
          Soil-Root Compatibility Prediction for Crop Selection · Trained on {totalRecords} CSV Records
        </span>
      </footer>
    </>
  );
}
