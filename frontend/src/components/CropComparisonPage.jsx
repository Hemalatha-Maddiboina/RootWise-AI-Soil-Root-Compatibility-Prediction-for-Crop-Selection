import React, { useState } from 'react';
import { CROP_EMOJIS } from '../cropMeta';

export default function CropComparisonPage({ prediction, datasetInfo, onNavigate }) {
  const crops = datasetInfo?.crops || [];
  const profiles = datasetInfo?.crop_profiles || {};
  const [selectedCrops, setSelectedCrops] = useState(['Maize', 'Rice', 'Cotton', 'Wheat', 'Chickpea']);

  const toggleCrop = (crop) => {
    setSelectedCrops((prev) =>
      prev.includes(crop) ? (prev.length > 1 ? prev.filter((c) => c !== crop) : prev) : [...prev, crop]
    );
  };

  return (
    <>
      {prediction?.top_recommendations?.length > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <h3>Latest Prediction Comparison (Top 5 vs. Lower Ranked)</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Crop</th>
                  <th>Model Probability</th>
                  <th>Predicted Compatibility</th>
                  <th>Pred. Root Depth</th>
                  <th>Pred. Dry Biomass</th>
                  <th>Pred. Total Length</th>
                  <th>Tier</th>
                </tr>
              </thead>
              <tbody>
                {prediction.top_recommendations.map((r) => (
                  <tr key={r.crop}>
                    <td><b>#{r.rank}</b></td>
                    <td><b>{CROP_EMOJIS[r.crop] || '🌱'} {r.crop}</b></td>
                    <td><b>{r.suitability_probability_pct}%</b></td>
                    <td>{r.predicted_compatibility_score} / 100</td>
                    <td>{r.predicted_root_traits.root_depth_cm} cm</td>
                    <td>{r.predicted_root_traits.root_dry_biomass_g} g</td>
                    <td>{r.predicted_root_traits.total_root_length_cm} cm</td>
                    <td><span className="pill">{r.suitability_tier}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ margin: 0 }}>Dataset Crop Agronomic &amp; Root Profile Comparison</h3>
          {!prediction && (
            <button className="btn sm" onClick={() => onNavigate('recommend')}>
              Run Live Prediction First
            </button>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '14px 0' }}>
          {crops.map((c) => (
            <button
              key={c}
              className={`btn sm ${selectedCrops.includes(c) ? '' : 'outline'}`}
              onClick={() => toggleCrop(c)}
            >
              {CROP_EMOJIS[c] || '🌱'} {c}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>pH IQR</th>
                <th>Nitrogen IQR (mg/kg)</th>
                <th>Moisture IQR (%)</th>
                <th>Temp IQR (°C)</th>
                <th>Rainfall IQR (mm)</th>
                <th>Avg Root Depth</th>
                <th>Avg Biomass</th>
                <th>Preferred Soils</th>
              </tr>
            </thead>
            <tbody>
              {selectedCrops.map((crop) => {
                const p = profiles[crop];
                if (!p) return null;
                const o = p.optimal_ranges;
                return (
                  <tr key={crop}>
                    <td><b>{CROP_EMOJIS[crop] || '🌱'} {crop}</b></td>
                    <td>{o.Soil_pH.q25}–{o.Soil_pH.q75}</td>
                    <td>{o.Nitrogen_mg_kg.q25}–{o.Nitrogen_mg_kg.q75}</td>
                    <td>{o.Soil_Moisture_pct.q25}–{o.Soil_Moisture_pct.q75}%</td>
                    <td>{o.Soil_Temperature_C.q25}–{o.Soil_Temperature_C.q75}°C</td>
                    <td>{o.Annual_Rainfall_mm.q25}–{o.Annual_Rainfall_mm.q75}</td>
                    <td>{p.root_profile.avg_root_depth_cm} cm</td>
                    <td>{p.root_profile.avg_root_biomass_g} g</td>
                    <td>{p.preferred_soils.map((s) => s.soil_type).join(', ')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
