import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { CROP_EMOJIS } from '../cropMeta';

function tierClass(tier) {
  if (tier === 'Highly Suitable' || tier === 'Suitable') return 'pill';
  if (tier === 'Moderate Fit') return 'pill warn';
  return 'pill neutral';
}

function statusPillClass(status) {
  if (status === 'Optimal') return 'pill';
  if (status === 'Acceptable') return 'pill warn';
  return 'pill danger';
}

export default function ResultsPage({ prediction, onNavigate, showToast }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showLowerRanked, setShowLowerRanked] = useState(true);

  if (!prediction || !prediction.top_recommendations?.length) {
    return (
      <div className="card">
        <h3>No Prediction Run Yet</h3>
        <p className="sub">
          Enter your soil parameters in AI Crop Prediction to get genuine Top-5 model recommendations.
        </p>
        <button className="btn" onClick={() => onNavigate('recommend')}>
          Go to Soil Input Form →
        </button>
      </div>
    );
  }

  const top5 = prediction.top_recommendations;
  const lower = prediction.lower_ranked_crops || [];
  const top1 = top5[0];
  const inspectedCrop = prediction.all_crops_ranked?.[selectedIndex] || top1;

  const chartData = top5.map((item) => ({
    crop: item.crop,
    'Suitability Prob (%)': item.suitability_probability_pct,
    'Compatibility (/100)': item.predicted_compatibility_score,
  }));

  const rootChartData = top5.map((item) => ({
    crop: item.crop,
    'Root Depth (cm)': item.predicted_root_traits.root_depth_cm,
    'Dry Biomass (g)': item.predicted_root_traits.root_dry_biomass_g,
  }));

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(prediction, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rootwise-prediction-${prediction.prediction_id || 'report'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Prediction report exported as JSON');
  };

  return (
    <>
      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
          <div>
            <div className="eyebrow">
              #1 Top Match · {prediction.model_used} · Saved #{prediction.prediction_id}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 42 }}>{CROP_EMOJIS[top1.crop] || '🌱'}</span>
              <h2 style={{ margin: 0, fontSize: 32, fontFamily: 'Manrope, sans-serif' }}>{top1.crop}</h2>
              <span className={tierClass(top1.suitability_tier)}>{top1.suitability_tier}</span>
            </div>
            <p className="sub" style={{ marginTop: 10, maxWidth: 760 }}>
              {top1.explanation}
            </p>
          </div>
          <div style={{ textAlign: 'right', minWidth: 210 }}>
            <small className="sub">Predicted Compatibility Score</small>
            <div className="result-score">{top1.predicted_compatibility_score} / 100</div>
            <div className="sub" style={{ fontSize: 13 }}>
              Classifier Probability: <b>{top1.suitability_probability_pct}%</b>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <button className="btn light" onClick={() => onNavigate('compare')}>
            Compare Top Crops Side-by-Side
          </button>
          <button className="btn outline" onClick={handleExportJson}>
            Export Report (JSON)
          </button>
          <button className="btn outline" onClick={() => window.print()}>
            Print Report
          </button>
          <button className="btn outline" onClick={() => onNavigate('recommend')}>
            New Soil Analysis
          </button>
        </div>
      </div>

      <h3 style={{ fontFamily: 'Manrope, sans-serif', margin: '8px 0 14px' }}>
        Top 5 Recommended Crops (Ranked by Trained Model Probability)
      </h3>
      <div className="cropgrid" style={{ marginBottom: 18 }}>
        {top5.map((item, idx) => (
          <div
            key={item.crop}
            className={`crop ${selectedIndex === idx ? 'selected-crop' : ''}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setSelectedIndex(idx)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="emoji">{CROP_EMOJIS[item.crop] || '🌱'}</span>
              <span className={tierClass(item.suitability_tier)}>
                #{item.rank} · {item.suitability_tier}
              </span>
            </div>
            <h3 style={{ margin: '10px 0 4px' }}>{item.crop}</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span className="sub">Suitability Prob</span>
              <b>{item.suitability_probability_pct}%</b>
            </div>
            <div className="scorebar">
              <i style={{ width: `${Math.min(100, Math.max(4, item.suitability_probability_pct))}%` }} />
            </div>
            <div className="rowline">
              <span>Compatibility Score</span>
              <b>{item.predicted_compatibility_score} / 100</b>
            </div>
            <div className="rowline">
              <span>Pred. Root Depth</span>
              <b>{item.predicted_root_traits.root_depth_cm} cm</b>
            </div>
            <div className="rowline">
              <span>Pred. Root Biomass</span>
              <b>{item.predicted_root_traits.root_dry_biomass_g} g</b>
            </div>
            <p className="sub" style={{ fontSize: 12, marginTop: 10, marginBottom: 0 }}>
              Click card to inspect full soil compatibility breakdown
            </p>
          </div>
        ))}
      </div>

      <div className="two-equal" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Top 5 Probability vs. Compatibility Score</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Suitability Prob (%)" fill="#176b45" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Compatibility (/100)" fill="#6bbf8a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3>Predicted Root Architecture (Top 5 Crops)</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={rootChartData} margin={{ top: 10, right: 10, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Root Depth (cm)" fill="#218653" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Dry Biomass (g)" fill="#8b5a2b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              Soil Compatibility Analysis: {CROP_EMOJIS[inspectedCrop.crop] || '🌱'} {inspectedCrop.crop} (Rank #{inspectedCrop.rank})
            </h3>
            <p className="sub" style={{ fontSize: 13, margin: '6px 0 0' }}>
              {inspectedCrop.explanation}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="pill">pH IQR: {inspectedCrop.suitable_soil_conditions.soil_pH_iqr}</span>
            <span className="pill">Moisture IQR: {inspectedCrop.suitable_soil_conditions.moisture_iqr}</span>
            <span className="pill">Rainfall IQR: {inspectedCrop.suitable_soil_conditions.rainfall_iqr}</span>
          </div>
        </div>

        <div className="table-wrap" style={{ marginTop: 14 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Soil / Env Feature</th>
                <th>Your Input</th>
                <th>Dataset Optimal IQR (25%–75%)</th>
                <th>Feature Importance</th>
                <th>Alignment Status</th>
              </tr>
            </thead>
            <tbody>
              {inspectedCrop.parameter_checks.map((chk) => (
                <tr key={chk.feature}>
                  <td><b>{chk.label}</b></td>
                  <td>
                    {chk.user_value} {chk.unit}
                  </td>
                  <td>
                    {chk.optimal_range} {chk.unit}
                  </td>
                  <td>{chk.importance_pct.toFixed(1)}%</td>
                  <td>
                    <span className={statusPillClass(chk.status)}>{chk.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Lower-Ranked Crops (Ranks 6–12)</h3>
          <button className="btn outline sm" onClick={() => setShowLowerRanked((v) => !v)}>
            {showLowerRanked ? 'Hide Table' : 'Show Table'}
          </button>
        </div>
        <p className="sub" style={{ fontSize: 13, marginTop: 6 }}>
          {prediction.ranking_note}
        </p>
        {showLowerRanked && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Crop</th>
                  <th>Model Probability</th>
                  <th>Predicted Compatibility</th>
                  <th>Pred. Root Depth</th>
                  <th>Suitability Tier</th>
                  <th>Primary Limiting Observation</th>
                </tr>
              </thead>
              <tbody>
                {lower.map((item) => (
                  <tr
                    key={item.crop}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedIndex(item.rank - 1)}
                  >
                    <td>#{item.rank}</td>
                    <td>
                      <b>
                        {CROP_EMOJIS[item.crop] || '🌱'} {item.crop}
                      </b>
                    </td>
                    <td>{item.suitability_probability_pct}%</td>
                    <td>{item.predicted_compatibility_score} / 100</td>
                    <td>{item.predicted_root_traits.root_depth_cm} cm</td>
                    <td>
                      <span className={tierClass(item.suitability_tier)}>{item.suitability_tier}</span>
                    </td>
                    <td style={{ fontSize: 12, color: '#64736a' }}>
                      {item.limiting_factors?.[0] || 'Lower relative likelihood vs top candidates'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
