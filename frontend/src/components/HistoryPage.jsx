import React from 'react';
import { CROP_EMOJIS } from '../cropMeta';

export default function HistoryPage({ history, onLoadDetail, onDeleteRecord, onNavigate }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0 }}>Prediction History (SQLite Persistent Storage)</h3>
          <p className="sub" style={{ margin: '4px 0 0', fontSize: 13 }}>
            Every prediction run stores input soil parameters, Top-5 recommended crops, compatibility scores, and timestamp.
          </p>
        </div>
        <button className="btn sm" onClick={() => onNavigate('recommend')}>
          + New Prediction
        </button>
      </div>

      {history.length === 0 ? (
        <div style={{ padding: '24px 0' }}>
          <p className="sub">No predictions have been saved yet.</p>
          <button className="btn" onClick={() => onNavigate('recommend')}>
            Run First AI Prediction →
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Date (UTC)</th>
                <th>Soil Profile</th>
                <th>Top Crop &amp; Score</th>
                <th>Top-5 Ranked Crops</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map((rec) => {
                const inp = rec.input_parameters;
                const formattedDate = new Date(rec.created_at).toLocaleString();
                return (
                  <tr key={rec.id}>
                    <td>#{rec.id}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{formattedDate}</td>
                    <td style={{ fontSize: 12 }}>
                      <b>{inp.Soil_Type}</b> · pH {inp.Soil_pH}
                      <br />
                      <span className="sub">
                        N:{inp.Nitrogen_mg_kg} P:{inp.Phosphorus_mg_kg} K:{inp.Potassium_mg_kg} · Moist:{inp.Soil_Moisture_pct}%
                      </span>
                    </td>
                    <td>
                      <b>
                        {CROP_EMOJIS[rec.top_crop] || '🌱'} {rec.top_crop}
                      </b>
                      <br />
                      <span className="pill">
                        {rec.top_probability_pct}% prob · {rec.top_compatibility_score}/100
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {rec.top_recommendations.map((c) => (
                          <span key={c.crop} className="pill neutral" style={{ fontSize: 11 }}>
                            #{c.rank} {c.crop} ({c.suitability_probability_pct}%)
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn light sm" onClick={() => onLoadDetail(rec.id)}>
                          View
                        </button>
                        <button className="btn outline sm" onClick={() => onDeleteRecord(rec.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
