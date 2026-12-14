import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';

const LABELS = {
  connecting: 'Connecting',
  connected: 'Connected',
  disconnected: 'Disconnected',
  unavailable: 'Data unavailable',
  sensor_error: 'Sensor error',
};

const SENSORS = [
  ['Soil_pH', 'pH', ''],
  ['Soil_Moisture_pct', 'Moisture', '%'],
  ['Soil_Temperature_C', 'Temperature', '°C'],
  ['Nitrogen_mg_kg', 'N', ' mg/kg'],
  ['Phosphorus_mg_kg', 'P', ' mg/kg'],
  ['Potassium_mg_kg', 'K', ' mg/kg'],
  ['Electrical_Conductivity_dS_m', 'EC', ' dS/m'],
];

const MANUAL = [
  ['Bulk_Density_g_cm3', 'Bulk density (g/cm³)'],
  ['Organic_Matter_pct', 'Organic matter (%)'],
  ['Annual_Rainfall_mm', 'Annual rainfall (mm)'],
];

export default function HardwarePanel({ deviceId, soilTypes, onReading }) {
  const [state, setState] = useState({ status: 'connecting' });
  const [form, setForm] = useState({});
  const [message, setMessage] = useState('');
  const onReadingRef = useRef(onReading);
  onReadingRef.current = onReading;

  useEffect(() => {
    let stopped = false;
    let timer;
    let lastSeen = '';
    setState({ status: 'connecting' });
    setForm({});
    onReadingRef.current(null);

    const poll = async (first) => {
      try {
        const data = await api.getHardware(deviceId);
        if (stopped) return;
        setState(data);
        if (first) setForm(data.profile || {});
        const prediction = data.prediction;
        const key = prediction
          ? `${data.last_seen || ''}:${prediction.model_used || ''}:${JSON.stringify(prediction.input_parameters || {})}`
          : '';
        if (key !== lastSeen) {
          lastSeen = key;
          onReadingRef.current(prediction);
        }
      } catch {
        if (stopped) return;
        setState({ status: 'unavailable' });
        lastSeen = '';
        onReadingRef.current(null);
      }
      if (!stopped) timer = setTimeout(() => poll(false), 3000);
    };
    poll(true);
    return () => {
      stopped = true;
      clearTimeout(timer);
      onReadingRef.current(null);
    };
  }, [deviceId]);

  const save = async () => {
    try {
      await api.saveHardwareProfile({ ...form, device_id: deviceId });
      setMessage('Saved. Predictions use these from the next reading.');
    } catch (err) {
      setMessage(err.message);
    }
  };

  const field = (key) => ({
    className: 'control',
    value: form[key] ?? '',
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <div style={{ marginTop: 12 }}>
      <span className={`pill ${state.status === 'connected' ? '' : 'neutral'}`}>
        {LABELS[state.status]}
      </span>
      {state.source === 'hardware_test' && (
        <div className="error-banner">TEST DATA from the software simulator, not physical sensors.</div>
      )}
      {state.cloud_error && <div className="error-banner">{state.cloud_error}</div>}
      {state.errors?.length > 0 && <div className="error-banner">{state.errors.join('; ')}</div>}

      <p className="sub">
        Device: <b>{deviceId}</b> · Last updated:{' '}
        {state.last_seen ? new Date(state.last_seen).toLocaleString() : 'never'}
        {state.status === 'disconnected' && ' (values below are old)'}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {SENSORS.map(([key, label, unit]) => (
          <div key={key}>
            {label}: <b>{state.readings?.[key] != null ? `${state.readings[key]}${unit}` : '—'}</b>
          </div>
        ))}
      </div>

      <h4>Manual / laboratory values (not measured by sensors)</h4>
      <div className="input-grid-2">
        <label className="fieldlabel">
          Soil type
          <select {...field('Soil_Type')}>
            <option value="">-- choose --</option>
            {soilTypes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {MANUAL.map(([key, label]) => (
          <label className="fieldlabel" key={key}>
            {label}
            <input type="number" step="any" {...field(key)} />
          </label>
        ))}
      </div>
      <button className="btn light" onClick={save}>Save site values</button>
      {message && <small className="sub"> {message}</small>}

      {state.status === 'connected' && state.prediction && (
        <>
          <h4>Top 5 crops</h4>
          <ol>
            {state.prediction.top_recommendations.map((c) => (
              <li key={c.crop}>
                <b>{c.crop}</b>: suitability {c.suitability_probability_pct}%, compatibility{' '}
                {c.predicted_compatibility_score}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
