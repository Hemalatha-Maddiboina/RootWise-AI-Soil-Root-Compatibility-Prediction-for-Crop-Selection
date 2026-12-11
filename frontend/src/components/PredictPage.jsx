import React from 'react';
import {
  DEFAULT_SOIL_INPUT,
  INPUT_FIELD_GROUPS,
  SOIL_PRESETS,
} from '../cropMeta';

export default function PredictPage({
  soilInput,
  setSoilInput,
  datasetInfo,
  loading,
  error,
  onSubmitPredict,
}) {
  const soilTypes = datasetInfo?.soil_types || [
    'Black',
    'Clay',
    'Clay loam',
    'Loamy',
    'Red',
    'Sandy',
    'Sandy loam',
    'Silty',
  ];
  const numericSummary = datasetInfo?.numeric_summary || {};

  const handleFieldChange = (key, rawVal) => {
    setSoilInput((prev) => ({
      ...prev,
      [key]: rawVal === '' ? '' : Number(rawVal),
    }));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmitPredict(soilInput);
  };

  return (
    <form onSubmit={handleFormSubmit}>
      {error && <div className="error-banner">{error}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0 }}>Quick Soil Presets (Dataset-Grounded Scenarios)</h3>
            <span className="sub" style={{ fontSize: 13 }}>
              Load realistic soil profiles or customize any parameter below.
            </span>
          </div>
          <button
            type="button"
            className="btn outline sm"
            onClick={() => setSoilInput({ ...DEFAULT_SOIL_INPUT })}
          >
            Reset to Defaults
          </button>
        </div>
        <div className="preset-row">
          {SOIL_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              className="btn light sm"
              onClick={() => setSoilInput({ ...preset.values })}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h3>Soil &amp; Environmental Parameters</h3>

          <label className="fieldlabel">
            <span>Soil Texture / Type</span>
            <span className="pill">{soilTypes.length} Dataset Classes</span>
          </label>
          <select
            className="control"
            value={soilInput.Soil_Type}
            onChange={(e) => setSoilInput((prev) => ({ ...prev, Soil_Type: e.target.value }))}
            required
          >
            {soilTypes.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {INPUT_FIELD_GROUPS.map((group) => (
            <div key={group.title} style={{ marginTop: 20 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                {group.title}
              </div>
              <div className="input-grid-2">
                {group.fields.map((f) => {
                  const dsStats = numericSummary[f.key];
                  return (
                    <div key={f.key}>
                      <label className="fieldlabel" htmlFor={`input-${f.key}`}>
                        <span>{f.label}</span>
                        <span className="sub" style={{ fontSize: 11, fontWeight: 500 }}>
                          {f.unit}
                        </span>
                      </label>
                      <input
                        id={`input-${f.key}`}
                        className="control"
                        type="number"
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        value={soilInput[f.key]}
                        onChange={(e) => handleFieldChange(f.key, e.target.value)}
                        required
                      />
                      {dsStats && (
                        <small className="sub" style={{ fontSize: 11 }}>
                          Dataset range: {dsStats.min}–{dsStats.max} (mean {dsStats.mean})
                        </small>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div style={{ marginTop: 22, display: 'flex', gap: 12, alignItems: 'center' }}>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" /> Running Trained ML Pipeline...
                </>
              ) : (
                'Predict Top 5 Suitable Crops →'
              )}
            </button>
          </div>
        </div>

        <div className="card">
          <h3>How Multi-Crop AI Prediction Works</h3>
          <div className="rowline">
            <span>1. Preprocessing</span>
            <b>StandardScaler + OneHotEncoder</b>
          </div>
          <div className="rowline">
            <span>2. Crop Classifier</span>
            <b>Calibrated Multiclass Probabilities</b>
          </div>
          <div className="rowline">
            <span>3. Compatibility Regressor</span>
            <b>Soil-Root Score (0–100)</b>
          </div>
          <div className="rowline">
            <span>4. Root Morphology</span>
            <b>Depth, Biomass &amp; Length Prediction</b>
          </div>
          <div className="rowline">
            <span>5. Persistence</span>
            <b>Auto-saved to SQLite History</b>
          </div>

          <div style={{ marginTop: 18, padding: 14, borderRadius: 12, background: '#f6faf6', fontSize: 13 }}>
            <b>Zero Data Leakage Guarantee:</b>
            <p className="sub" style={{ margin: '6px 0 0', fontSize: 12 }}>
              Post-planting outcomes (<code>Root_Depth_cm</code>, <code>Root_Dry_Biomass_g</code>,{' '}
              <code>Total_Root_Length_cm</code>, <code>Root_Health</code>, and{' '}
              <code>Compatibility_Score</code>) are strictly excluded from crop classifier inputs.
              Every recommendation is generated live by the serialized scikit-learn/XGBoost pipelines.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
