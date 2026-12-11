import React, { useState } from 'react';
import { CROP_EMOJIS, SOIL_COLORS } from '../cropMeta';

export default function SoilStudioPage({
  soilInput,
  setSoilInput,
  datasetInfo,
  onRunWithStudio,
  showToast,
}) {
  const [weather, setWeather] = useState('Sunny');
  const [previewCrop, setPreviewCrop] = useState('Maize');

  const soilTypes = datasetInfo?.soil_types || Object.keys(SOIL_COLORS);
  const crops = datasetInfo?.crops || Object.keys(CROP_EMOJIS);

  const soilColor = SOIL_COLORS[soilInput.Soil_Type] || '#6f553b';
  const moist = Number(soilInput.Soil_Moisture_pct);
  const temp = Number(soilInput.Soil_Temperature_C);
  const cropProfile = datasetInfo?.crop_profiles?.[previewCrop];

  const skyBg =
    weather === 'Sunny'
      ? 'linear-gradient(#70b9d2,#d5e8bd)'
      : weather === 'Cloudy'
      ? 'linear-gradient(#8799a4,#d2d9d2)'
      : 'linear-gradient(#637f91,#a9bdc0)';

  const rootGlyph =
    cropProfile?.root_profile?.avg_root_depth_cm > 120
      ? '╱╲│╱╲│╱╲'
      : cropProfile?.root_profile?.avg_root_depth_cm > 85
      ? '╱╲ ╱╲ ╱'
      : '╲╱╲╱';

  return (
    <div className="workspace">
      <div className="input-card">
        <h3>Environment Inputs</h3>
        <label className="fieldlabel">Soil Type (Dataset Categories)</label>
        <select
          className="control"
          value={soilInput.Soil_Type}
          onChange={(e) => setSoilInput((prev) => ({ ...prev, Soil_Type: e.target.value }))}
        >
          {soilTypes.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <label className="fieldlabel">
          <span>Soil Moisture</span>
          <span className="rangeval">{moist}%</span>
        </label>
        <input
          className="range"
          type="range"
          min="8"
          max="95"
          step="1"
          value={moist}
          onChange={(e) =>
            setSoilInput((prev) => ({ ...prev, Soil_Moisture_pct: Number(e.target.value) }))
          }
        />

        <label className="fieldlabel">
          <span>Soil Temperature</span>
          <span className="rangeval">{temp}°C</span>
        </label>
        <input
          className="range"
          type="range"
          min="8"
          max="42"
          step="0.5"
          value={temp}
          onChange={(e) =>
            setSoilInput((prev) => ({ ...prev, Soil_Temperature_C: Number(e.target.value) }))
          }
        />

        <label className="fieldlabel">
          <span>Soil pH</span>
          <span className="rangeval">{soilInput.Soil_pH}</span>
        </label>
        <input
          className="range"
          type="range"
          min="4.2"
          max="9.2"
          step="0.1"
          value={soilInput.Soil_pH}
          onChange={(e) => setSoilInput((prev) => ({ ...prev, Soil_pH: Number(e.target.value) }))}
        />

        <label className="fieldlabel">Weather Context</label>
        <select className="control" value={weather} onChange={(e) => setWeather(e.target.value)}>
          <option>Sunny</option>
          <option>Cloudy</option>
          <option>Rainy</option>
        </select>

        <label className="fieldlabel">Reference Crop / Root Profile</label>
        <select
          className="control"
          value={previewCrop}
          onChange={(e) => setPreviewCrop(e.target.value)}
        >
          {crops.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {cropProfile && (
          <div style={{ marginTop: 14, padding: 12, background: '#f6faf6', borderRadius: 10, fontSize: 12 }}>
            <b>{previewCrop} Dataset Root Avg:</b>
            <div>Depth: {cropProfile.root_profile.avg_root_depth_cm} cm · Biomass: {cropProfile.root_profile.avg_root_biomass_g} g</div>
            <div>Total Length: {cropProfile.root_profile.avg_total_root_length_cm} cm</div>
          </div>
        )}

        <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
          <button
            className="btn"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={onRunWithStudio}
          >
            Send to AI Crop Predictor →
          </button>
          <button
            className="btn light"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => showToast(`Studio synced: ${soilInput.Soil_Type}, pH ${soilInput.Soil_pH}, ${moist}% moisture`)}
          >
            Sync Profile Parameters
          </button>
        </div>
      </div>

      <div className="visual">
        <div className="scene-sky" style={{ background: skyBg }} />
        <div className="scene-sun" style={{ opacity: weather === 'Sunny' ? 1 : 0.15 }} />
        <div className="scene-cloud" style={{ opacity: weather === 'Sunny' ? 0 : 1 }}>
          ☁️ ☁️
        </div>
        <div className="scene-rain" style={{ opacity: weather === 'Rainy' ? 1 : 0 }}>
          ╱ ╱ ╱ ╱ ╱
        </div>
        <div className="plant3d">{CROP_EMOJIS[previewCrop] || '🌱'}</div>
        <div
          className="ground"
          style={{
            background: `linear-gradient(${moist > 65 ? '#483b2e' : soilColor}, ${soilColor})`,
            filter: `brightness(${0.72 + moist / 280})`,
          }}
        />
        <div
          className="rootshape"
          style={{
            transform: `translateX(-50%) scale(${0.78 + moist / 220})`,
          }}
        >
          {rootGlyph}
        </div>
        <div className="visual-title">LIVE SOIL-ROOT ENVIRONMENT STUDIO</div>
        <div className="scene-caption">
          <span>
            {soilInput.Soil_Type} Soil · pH {soilInput.Soil_pH} · {moist}% moisture
          </span>
          <span>
            {weather === 'Sunny' ? '☀️' : weather === 'Cloudy' ? '☁️' : '🌧️'} {weather} · {temp}°C
          </span>
        </div>
      </div>
    </div>
  );
}
