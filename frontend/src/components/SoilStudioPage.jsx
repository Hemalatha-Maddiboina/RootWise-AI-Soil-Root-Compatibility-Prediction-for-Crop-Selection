import React, { useState } from 'react';
import { CROP_EMOJIS, SOIL_COLORS } from '../cropMeta';

import { RealisticCropPlant, RealisticRootSystem } from './CropIllustration';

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
      ? 'linear-gradient(#8ec5d6, #eaf3df)'
      : weather === 'Cloudy'
      ? 'linear-gradient(#8799a4, #d2d9d2)'
      : 'linear-gradient(#637f91, #a9bdc0)';

  const avgDepth = cropProfile?.root_profile?.avg_root_depth_cm || 100;
  const avgBiomass = cropProfile?.root_profile?.avg_root_biomass_g || 25;
  const nutrientControls = [
    { key: 'Nitrogen_mg_kg', label: 'Nitrogen (N)', unit: 'mg/kg', min: 0, max: 350, step: 0.5 },
    { key: 'Phosphorus_mg_kg', label: 'Phosphorus (P)', unit: 'mg/kg', min: 0, max: 150, step: 0.5 },
    { key: 'Potassium_mg_kg', label: 'Potassium (K)', unit: 'mg/kg', min: 0, max: 450, step: 1 },
    { key: 'Electrical_Conductivity_dS_m', label: 'Electrical Conductivity (EC)', unit: 'dS/m', min: 0.05, max: 15, step: 0.05 },
  ];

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

        <div className="eyebrow" style={{ marginTop: 16, marginBottom: 8 }}>
          Nutrients &amp; Salinity
        </div>
        {nutrientControls.map((field) => (
          <React.Fragment key={field.key}>
            <label className="fieldlabel">
              <span>{field.label}</span>
              <span className="rangeval">
                {soilInput[field.key]} {field.unit}
              </span>
            </label>
            <input
              className="range"
              type="range"
              min={field.min}
              max={field.max}
              step={field.step}
              value={soilInput[field.key]}
              onChange={(e) =>
                setSoilInput((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
              }
            />
          </React.Fragment>
        ))}

        <label className="fieldlabel">Weather Context</label>
        <select className="control" value={weather} onChange={(e) => setWeather(e.target.value)}>
          <option>Sunny</option>
          <option>Cloudy</option>
          <option>Rainy</option>
        </select>

        <label className="fieldlabel">Reference Botanical Crop Model</label>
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
            <b>{previewCrop} Botanical Profile:</b>
            <div style={{ marginTop: 3 }}>
              Avg Depth: <b>{avgDepth} cm</b> · Avg Biomass: <b>{avgBiomass} g</b>
            </div>
            <div>Total Length: <b>{cropProfile.root_profile.avg_total_root_length_cm} cm</b></div>
          </div>
        )}

        <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
          <button
            className="btn"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={onRunWithStudio}
          >
            Predict with Studio Profile →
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

      <div className="visual" style={{ minHeight: 520 }}>
        {/* Sky */}
        <div className="scene-sky" style={{ background: skyBg }} />
        {/* Sun */}
        <div
          className="scene-sun"
          style={{
            opacity: weather === 'Sunny' ? 1 : 0.15,
            boxShadow: '0 0 40px rgba(255, 225, 138, 0.9)',
          }}
        />
        {/* Clouds */}
        <div className="scene-cloud" style={{ opacity: weather === 'Sunny' ? 0 : 0.95, top: '14%' }}>
          ☁️ ☁️
        </div>
        {/* Rain */}
        <div className="scene-rain" style={{ opacity: weather === 'Rainy' ? 0.9 : 0 }}>
          ╱ ╱ ╱ ╱ ╱ ╱ ╱ ╱
        </div>

        {/* Studio Badge */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 16,
            zIndex: 6,
            background: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(8px)',
            borderRadius: 8,
            padding: '5px 12px',
            fontSize: 11.5,
            fontWeight: 700,
            color: '#156641',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          BOTANICAL SOIL-ROOT CHAMBER · {previewCrop.toUpperCase()}
        </div>

        {/* Realistic Crop Shoot (Above-Ground Foliage) */}
        <div
          style={{
            position: 'absolute',
            left: '52%',
            bottom: '52%',
            transform: 'translateX(-50%)',
            zIndex: 4,
          }}
        >
          <RealisticCropPlant crop={previewCrop} height={145} />
        </div>

        {/* Ground Surface Dividing Line */}
        <div
          style={{
            position: 'absolute',
            top: '48%',
            left: 0,
            right: 0,
            height: 6,
            background: '#3e6b18',
            borderBottom: '2px solid #28470e',
            zIndex: 3,
          }}
        />

        {/* Subterranean Soil Layer */}
        <div
          className="ground"
          style={{
            background: `linear-gradient(${moist > 60 ? '#382a1d' : soilColor}, ${soilColor})`,
            filter: `brightness(${0.72 + moist / 280})`,
          }}
        />

        {/* Soil Depth Graduation Ruler */}
        <div
          style={{
            position: 'absolute',
            top: '49%',
            bottom: 30,
            left: 14,
            width: 44,
            zIndex: 5,
            borderRight: '1px dashed rgba(255,255,255,0.4)',
            fontSize: 10,
            color: 'rgba(255,255,255,0.85)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            fontFamily: 'monospace',
          }}
        >
          <span>— 0 cm</span>
          <span>— 30 cm</span>
          <span>— 60 cm</span>
          <span>— 90 cm</span>
          <span>— 120 cm</span>
          <span>— 150 cm</span>
        </div>

        {/* Realistic Subterranean Root System */}
        <div
          style={{
            position: 'absolute',
            top: '48.5%',
            left: '52%',
            transform: 'translateX(-50%)',
            zIndex: 4,
          }}
        >
          <RealisticRootSystem
            crop={previewCrop}
            depthCm={avgDepth}
            biomassG={avgBiomass}
            moisturePct={moist}
            height={215}
          />
        </div>

        {/* Bottom Caption Bar */}
        <div className="scene-caption" style={{ zIndex: 6 }}>
          <span>
            <b>{soilInput.Soil_Type} Soil</b> · pH {soilInput.Soil_pH} · {moist}% moisture
          </span>
          <span>
            {weather === 'Sunny' ? '☀️' : weather === 'Cloudy' ? '☁️' : '🌧️'} {weather} · {temp}°C
          </span>
        </div>
      </div>
    </div>
  );
}
