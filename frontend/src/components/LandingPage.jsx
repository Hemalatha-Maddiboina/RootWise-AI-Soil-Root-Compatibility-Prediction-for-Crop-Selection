import React from 'react';
import { EnterpriseHeroArtwork } from './CropIllustration';

export default function LandingPage({ onNavigate, onSwitchRole, datasetInfo, modelPerf }) {
  const totalRecords = datasetInfo?.shape?.rows?.toLocaleString() || '10,000';
  const cropCount = datasetInfo?.crops?.length || 12;
  const bestModel = modelPerf?.best_model_name || 'Support Vector Machine';
  const top5Acc = modelPerf?.models?.[0]?.top_5_accuracy
    ? `${(modelPerf.models[0].top_5_accuracy * 100).toFixed(1)}%`
    : '95.7%';

  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">Enterprise AgriTech Platform · ML &amp; IoT Integrated</div>
          <h1>
            Grow Smarter.
            <br />
            <span>Root Deeper.</span>
            <br />
            Harvest Better.
          </h1>
          <p>
            An advanced AI platform that predicts crop-soil compatibility by analyzing subterranean
            root architecture, soil chemistry, and environmental climate. Powered by machine learning trained
            on <strong>{totalRecords}</strong> multi-parameter records across <strong>{cropCount}</strong> crops.
          </p>
          <div className="hero-actions">
            <button className="btn" onClick={() => onNavigate('recommend')}>
              Run AI Crop Prediction →
            </button>
            <button className="btn light" onClick={() => onNavigate('live-iot')}>
              Live IoT &amp; Camera Studio
            </button>
            <button className="btn outline" onClick={() => onNavigate('dashboard')}>
              Farmer Dashboard
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
            <span className="pill">Dataset: {totalRecords} Records</span>
            <span className="pill">Auto-Selected Model: {bestModel}</span>
            <span className="pill">Top-5 Suitability: {top5Acc}</span>
          </div>
        </div>

        <div>
          <EnterpriseHeroArtwork />
        </div>
      </section>

      {/* Floating KPI Strip */}
      <div className="metric-strip">
        <div className="metric-strip-inner">
          <div className="metric-strip-item">
            <small>REPRESENTED CROPS</small>
            <strong>{cropCount} Major Crops</strong>
          </div>
          <div className="metric-strip-item">
            <small>SOIL PARAMETERS</small>
            <strong>11 Nutrients &amp; Physical</strong>
          </div>
          <div className="metric-strip-item">
            <small>ACTIVE ML ENGINE</small>
            <strong style={{ fontSize: 18 }}>{bestModel}</strong>
          </div>
          <div className="metric-strip-item">
            <small>TOP-5 TEST ACCURACY</small>
            <strong>{top5Acc}</strong>
          </div>
        </div>
      </div>

      <section className="section" style={{ marginTop: 28 }}>
        <div className="eyebrow">Platform Architecture</div>
        <h2>Automated Best-Algorithm Selection &amp; Real-Time Intelligence</h2>
        <p className="sub">
          RootWise AI continuously evaluates multiple state-of-the-art machine learning models across held-out
          test data and automatically deploys the highest-performing algorithm for live predictions.
        </p>

        <div className="grid">
          <div className="feature" style={{ border: '2px solid #bce3cb', background: '#f8fdf9' }}>
            <div className="ico">🏆</div>
            <h3>Automated Best-Model Engine</h3>
            <p>
              When training on the base 10,000 dataset or new cloud IoT uploads, the platform benchmarks
              5 algorithms (SVM, XGBoost, Random Forest, KNN, Decision Tree) and <b>automatically selects the best model</b>
              to generate final predictions.
            </p>
          </div>
          <div className="feature">
            <div className="ico">📡</div>
            <h3>Cloud IoT Ingestion</h3>
            <p>
              Directly ingest real-time telemetry from IoT field probes or upload cloud CSV/JSON exports with
              automatic header mapping, preserving the original base dataset.
            </p>
          </div>
          <div className="feature">
            <div className="ico">📷</div>
            <h3>Computer Vision Soil Analysis</h3>
            <p>
              Capture soil and root photos live with your camera. Computer-vision extracts redness, humus,
              texture roughness, and canopy cover, fusing them with live sensor readings.
            </p>
          </div>
          <div className="feature">
            <div className="ico">🌱</div>
            <h3>Subterranean Root Modeling</h3>
            <p>
              Estimates root depth, biomass, and total length for each candidate crop using auxiliary
              leakage-free regressors conditioned on soil chemistry and crop species.
            </p>
          </div>
          <div className="feature">
            <div className="ico">📊</div>
            <h3>Model Governance &amp; Metrics</h3>
            <p>
              Inspect complete evaluation transparency: 12×12 confusion matrix, stratified cross-validation,
              per-class precision/recall/F1, and feature importance.
            </p>
          </div>
          <div className="feature">
            <div className="ico">🕘</div>
            <h3>Persistent Prediction History</h3>
            <p>
              Every soil test, live IoT reading, and camera analysis is recorded in SQLite with full input profiles,
              Top-5 ranked crops, compatibility scores, and timestamps.
            </p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <b>ROOT WISE AI · SMART AGRI-TECH PLATFORM</b>
        <span>
          Final Year Major Project · Automated Multi-Crop Soil-Root Compatibility
        </span>
      </footer>
    </>
  );
}
