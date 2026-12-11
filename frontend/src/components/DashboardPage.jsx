import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { CROP_EMOJIS } from '../cropMeta';

export default function DashboardPage({ datasetInfo, modelPerf, history, onNavigate, onLoadHistoryDetail }) {
  const bestModel = modelPerf?.models?.[0];
  const numericSummary = datasetInfo?.numeric_summary || {};
  const cropDistData = Object.entries(datasetInfo?.crop_distribution || {}).map(([crop, count]) => ({
    crop,
    count,
  }));

  const soilAvgCompat = Object.entries(datasetInfo?.soil_type_stats || {}).map(([soil, st]) => ({
    soil,
    avgCompat: st.avg_compatibility,
    count: st.count,
  }));

  return (
    <>
      <div className="stats">
        <div className="stat">
          <small>Dataset Records</small>
          <div className="num">{datasetInfo?.shape?.rows?.toLocaleString() || '—'}</div>
          <small>{datasetInfo?.shape?.columns || 17} schema columns · 0 missing</small>
        </div>
        <div className="stat">
          <small>Supported Crops</small>
          <div className="num">{datasetInfo?.crops?.length || '—'}</div>
          <small>All dataset crop classes ranked</small>
        </div>
        <div className="stat">
          <small>Best Model ({modelPerf?.best_model_name || 'ML'})</small>
          <div className="num">
            {bestModel ? `${(bestModel.top_5_accuracy * 100).toFixed(1)}%` : '—'}
          </div>
          <small>
            Top-5 Test Acc · Top-1: {bestModel ? `${(bestModel.test_accuracy * 100).toFixed(1)}%` : '—'}
          </small>
        </div>
        <div className="stat">
          <small>Saved Predictions</small>
          <div className="num">{history.length}</div>
          <small>Persisted in SQLite database</small>
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h3>Crop Class Distribution in Training Dataset</h3>
          <p className="sub" style={{ marginTop: -8, marginBottom: 14, fontSize: 13 }}>
            Balanced multi-class distribution across all {cropDistData.length} crops (790–875 records each).
          </p>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={cropDistData} margin={{ top: 8, right: 12, left: -12, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="crop" angle={-28} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Records" fill="#176b45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3>Soil Health Overview (Dataset Baseline)</h3>
          <div className="rowline">
            <span>Mean Soil pH</span>
            <b>{numericSummary.Soil_pH?.mean ?? '—'} (IQR {numericSummary.Soil_pH?.q25}–{numericSummary.Soil_pH?.q75})</b>
          </div>
          <div className="rowline">
            <span>Mean Nitrogen (N)</span>
            <b>{numericSummary.Nitrogen_mg_kg?.mean ?? '—'} mg/kg</b>
          </div>
          <div className="rowline">
            <span>Mean Phosphorus (P)</span>
            <b>{numericSummary.Phosphorus_mg_kg?.mean ?? '—'} mg/kg</b>
          </div>
          <div className="rowline">
            <span>Mean Potassium (K)</span>
            <b>{numericSummary.Potassium_mg_kg?.mean ?? '—'} mg/kg</b>
          </div>
          <div className="rowline">
            <span>Mean Moisture / Organic Matter</span>
            <b>
              {numericSummary.Soil_Moisture_pct?.mean ?? '—'}% / {numericSummary.Organic_Matter_pct?.mean ?? '—'}%
            </b>
          </div>
          <div className="rowline">
            <span>Mean Compatibility Score</span>
            <b>{numericSummary.Compatibility_Score?.mean ?? '—'} / 100</b>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <button className="btn" onClick={() => onNavigate('recommend')}>
              Predict Crops →
            </button>
            <button className="btn light" onClick={() => onNavigate('soil')}>
              Open Soil Studio
            </button>
          </div>
        </div>
      </div>

      <div className="two-equal" style={{ marginTop: 18 }}>
        <div className="card">
          <h3>Recent Prediction Runs (SQLite)</h3>
          {history.length === 0 ? (
            <p className="sub">
              No predictions stored yet. Submit a soil profile in <b>AI Crop Prediction</b> to save your first result.
            </p>
          ) : (
            history.slice(0, 5).map((item) => (
              <div className="rowline" key={item.id}>
                <div>
                  <b>
                    {CROP_EMOJIS[item.top_crop] || '🌱'} {item.top_crop}
                  </b>{' '}
                  <span className="sub" style={{ fontSize: 12 }}>
                    · {item.input_parameters.Soil_Type} · pH {item.input_parameters.Soil_pH}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="pill">{item.top_probability_pct}% prob</span>
                  <button className="btn light sm" onClick={() => onLoadHistoryDetail(item.id)}>
                    View
                  </button>
                </div>
              </div>
            ))
          )}
          <div style={{ marginTop: 14 }}>
            <button className="btn outline sm" onClick={() => onNavigate('history')}>
              View Full History →
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Soil Texture Avg Compatibility</h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={soilAvgCompat} margin={{ top: 8, right: 12, left: -12, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="soil" tick={{ fontSize: 11 }} />
                <YAxis domain={[75, 92]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="avgCompat" name="Avg Compatibility" fill="#218653" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}
