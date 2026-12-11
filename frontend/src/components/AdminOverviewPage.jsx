import React from 'react';
import { api } from '../api';
import { CROP_EMOJIS } from '../cropMeta';

export default function AdminOverviewPage({ section, datasetInfo, modelPerf, history, onNavigate }) {
  const bestModel = modelPerf?.models?.[0];

  if (section === 'datasets') {
    const outliers = datasetInfo?.outliers_iqr || {};
    return (
      <>
        <div className="stats">
          <div className="stat">
            <small>Total Records</small>
            <div className="num">{datasetInfo?.shape?.rows?.toLocaleString() || '—'}</div>
            <small>{datasetInfo?.shape?.columns || 17} columns</small>
          </div>
          <div className="stat">
            <small>Missing Values</small>
            <div className="num">{datasetInfo?.total_missing ?? 0}</div>
            <small>Zero null cells detected</small>
          </div>
          <div className="stat">
            <small>Duplicate Rows</small>
            <div className="num">{datasetInfo?.duplicate_rows ?? 0}</div>
            <small>100% unique soil observations</small>
          </div>
          <div className="stat">
            <small>Leakage Columns Excluded</small>
            <div className="num">{datasetInfo?.excluded_leakage_columns?.length ?? 5}</div>
            <small>Post-planting root outputs</small>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <h3>Dataset Schema, Preprocessing &amp; IQR Outlier Inspection</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Role</th>
                  <th>Min</th>
                  <th>Median</th>
                  <th>Max</th>
                  <th>IQR Outliers</th>
                </tr>
              </thead>
              <tbody>
                {(datasetInfo?.numerical_columns || []).map((col) => {
                  const s = datasetInfo.numeric_summary[col];
                  const o = outliers[col];
                  const isLeakage = datasetInfo.excluded_leakage_columns?.includes(col);
                  return (
                    <tr key={col}>
                      <td><b>{col}</b></td>
                      <td>
                        <span className={`pill ${isLeakage ? 'warn' : ''}`}>
                          {isLeakage ? 'Post-Planting Outcome' : 'Classifier Input'}
                        </span>
                      </td>
                      <td>{s.min}</td>
                      <td>{s.median}</td>
                      <td>{s.max}</td>
                      <td>{o.count} ({o.percentage}%)</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3>Crop &amp; Soil Class Distribution</h3>
          <img src={api.reportUrl('crop_distribution.png')} alt="Crop and Soil Distribution" className="report-img" />
        </div>
      </>
    );
  }

  if (section === 'knowledge') {
    const profiles = datasetInfo?.crop_profiles || {};
    return (
      <div className="card">
        <h3>Crop &amp; Root Knowledge Base (Derived from Dataset)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>Samples</th>
                <th>Preferred Soils</th>
                <th>Optimal pH IQR</th>
                <th>Avg Root Depth</th>
                <th>Avg Compatibility</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(profiles).map(([crop, prof]) => (
                <tr key={crop}>
                  <td><b>{CROP_EMOJIS[crop] || '🌱'} {crop}</b></td>
                  <td>{prof.sample_count}</td>
                  <td>{prof.preferred_soils.map((s) => `${s.soil_type} (${s.share_pct}%)`).join(', ')}</td>
                  <td>{prof.optimal_ranges.Soil_pH.q25}–{prof.optimal_ranges.Soil_pH.q75}</td>
                  <td>{prof.root_profile.avg_root_depth_cm} cm</td>
                  <td><b>{prof.root_profile.avg_compatibility_score} / 100</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="stats">
        <div className="stat">
          <small>Dataset Version</small>
          <div className="num">10,000</div>
          <small>RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv</small>
        </div>
        <div className="stat">
          <small>Trained Classifiers</small>
          <div className="num">{modelPerf?.models?.length || 5}</div>
          <small>SVM, XGBoost, RF, KNN, Decision Tree</small>
        </div>
        <div className="stat">
          <small>Active Best Classifier</small>
          <div className="num" style={{ fontSize: 19 }}>{modelPerf?.best_model_name || '—'}</div>
          <small>Top-5 Acc: {bestModel ? `${(bestModel.top_5_accuracy * 100).toFixed(1)}%` : '—'}</small>
        </div>
        <div className="stat">
          <small>Prediction Logs</small>
          <div className="num">{history.length}</div>
          <small>Stored in SQLite (rootwise.db)</small>
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h3>Saved ML Pipeline Artifacts (`backend/models/`)</h3>
          <div className="rowline">
            <span>best_crop_classifier.joblib</span>
            <b className="pill">{modelPerf?.best_model_name}</b>
          </div>
          <div className="rowline">
            <span>compatibility_regressor.joblib</span>
            <b className="pill">{modelPerf?.auxiliary_regressors?.Compatibility_Score?.model_name} (R² {modelPerf?.auxiliary_regressors?.Compatibility_Score?.r2})</b>
          </div>
          <div className="rowline">
            <span>root_depth_regressor.joblib</span>
            <b className="pill">R² {modelPerf?.auxiliary_regressors?.root_morphology?.Root_Depth_cm?.r2}</b>
          </div>
          <div className="rowline">
            <span>root_biomass_regressor.joblib</span>
            <b className="pill">R² {modelPerf?.auxiliary_regressors?.root_morphology?.Root_Dry_Biomass_g?.r2}</b>
          </div>
          <div className="rowline">
            <span>root_length_regressor.joblib</span>
            <b className="pill">R² {modelPerf?.auxiliary_regressors?.root_morphology?.Total_Root_Length_cm?.r2}</b>
          </div>
        </div>

        <div className="card">
          <h3>Admin Quick Navigation</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            <button className="btn light" onClick={() => onNavigate('analytics')}>
              Inspect Model Evaluation &amp; Confusion Matrix
            </button>
            <button className="btn light" onClick={() => onNavigate('datasets')}>
              Inspect Dataset Schema &amp; Quality
            </button>
            <button className="btn light" onClick={() => onNavigate('knowledge')}>
              View 12-Crop Knowledge Base
            </button>
            <button className="btn" onClick={() => onNavigate('recommend')}>
              Test Live Prediction Endpoint
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
