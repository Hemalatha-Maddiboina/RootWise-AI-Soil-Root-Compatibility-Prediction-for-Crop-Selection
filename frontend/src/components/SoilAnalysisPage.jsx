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
import { api } from '../api';

export default function SoilAnalysisPage({ datasetInfo }) {
  const soilStats = datasetInfo?.soil_type_stats || {};
  const soilTypes = Object.keys(soilStats);
  const [selectedSoil, setSelectedSoil] = useState(soilTypes[0] || 'Loamy');

  const nutrientChartData = soilTypes.map((st) => ({
    soil: st,
    Nitrogen: soilStats[st].avg_nitrogen,
    Phosphorus: soilStats[st].avg_phosphorus,
    Potassium: soilStats[st].avg_potassium,
  }));

  const physicalChartData = soilTypes.map((st) => ({
    soil: st,
    'Moisture (%)': soilStats[st].avg_moisture,
    'Soil pH': soilStats[st].avg_ph,
    'Organic Matter (%)': soilStats[st].avg_organic_matter,
  }));

  const currentStats = soilStats[selectedSoil] || soilStats[soilTypes[0]];

  return (
    <>
      <div className="stats">
        <div className="stat">
          <small>Total Soil Observations</small>
          <div className="num">{datasetInfo?.shape?.rows?.toLocaleString() || '—'}</div>
          <small>{soilTypes.length} distinct soil textures</small>
        </div>
        <div className="stat">
          <small>Dataset Mean pH</small>
          <div className="num">{datasetInfo?.numeric_summary?.Soil_pH?.mean ?? '—'}</div>
          <small>Range {datasetInfo?.numeric_summary?.Soil_pH?.min}–{datasetInfo?.numeric_summary?.Soil_pH?.max}</small>
        </div>
        <div className="stat">
          <small>Dataset Mean Moisture</small>
          <div className="num">{datasetInfo?.numeric_summary?.Soil_Moisture_pct?.mean ?? '—'}%</div>
          <small>Mean Organic Matter: {datasetInfo?.numeric_summary?.Organic_Matter_pct?.mean ?? '—'}%</small>
        </div>
        <div className="stat">
          <small>Data Quality</small>
          <div className="num">{datasetInfo?.total_missing === 0 ? '100%' : 'Checked'}</div>
          <small>{datasetInfo?.total_missing ?? 0} missing · {datasetInfo?.duplicate_rows ?? 0} duplicates</small>
        </div>
      </div>

      <div className="two-equal" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Average Soil NPK Levels by Soil Texture (mg/kg)</h3>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={nutrientChartData} margin={{ top: 10, right: 10, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="soil" angle={-20} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Nitrogen" fill="#176b45" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Phosphorus" fill="#2d9b65" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Potassium" fill="#82c99b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3>Moisture, Soil pH &amp; Organic Matter by Soil Texture</h3>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={physicalChartData} margin={{ top: 10, right: 10, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="soil" angle={-20} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Moisture (%)" fill="#218653" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Soil pH" fill="#b48a4e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Organic Matter (%)" fill="#4d7a64" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="two" style={{ marginBottom: 18 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ margin: 0 }}>Soil Texture Breakdown</h3>
            <select
              className="control"
              style={{ width: 200 }}
              value={selectedSoil}
              onChange={(e) => setSelectedSoil(e.target.value)}
            >
              {soilTypes.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          {currentStats && (
            <div style={{ marginTop: 14 }}>
              <div className="rowline">
                <span>Dataset Observations</span>
                <b>{currentStats.count.toLocaleString()} records</b>
              </div>
              <div className="rowline">
                <span>Average pH / Bulk Density</span>
                <b>{currentStats.avg_ph} pH · {currentStats.avg_bulk_density} g/cm³</b>
              </div>
              <div className="rowline">
                <span>Average N / P / K (mg/kg)</span>
                <b>{currentStats.avg_nitrogen} / {currentStats.avg_phosphorus} / {currentStats.avg_potassium}</b>
              </div>
              <div className="rowline">
                <span>Average Moisture / Organic Matter</span>
                <b>{currentStats.avg_moisture}% / {currentStats.avg_organic_matter}%</b>
              </div>
              <div className="rowline">
                <span>Average Soil-Root Compatibility</span>
                <b>{currentStats.avg_compatibility} / 100</b>
              </div>
              <div style={{ marginTop: 14 }}>
                <small className="sub">Most frequent crops observed on {selectedSoil} soil:</small>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {currentStats.top_crops.map((tc) => (
                    <span key={tc.crop} className="pill">
                      {tc.crop} ({tc.count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3>Soil Feature Statistical Summary (N = 10,000)</h3>
          <div className="table-wrap" style={{ maxHeight: 310, overflowY: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Min</th>
                  <th>Mean</th>
                  <th>IQR (Q25–Q75)</th>
                  <th>Max</th>
                </tr>
              </thead>
              <tbody>
                {(datasetInfo?.input_features || [])
                  .filter((f) => f !== 'Soil_Type')
                  .map((f) => {
                    const s = datasetInfo.numeric_summary[f];
                    return (
                      <tr key={f}>
                        <td><b>{f.replaceAll('_', ' ')}</b></td>
                        <td>{s.min}</td>
                        <td>{s.mean}</td>
                        <td>{s.q25}–{s.q75}</td>
                        <td>{s.max}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="two-equal">
        <div className="card">
          <h3>Soil Parameter Distributions (Generated by Python EDA)</h3>
          <img
            src={api.reportUrl('soil_distributions.png')}
            alt="Soil Parameter Distributions"
            className="report-img"
          />
        </div>
        <div className="card">
          <h3>Correlation Heatmap (Soil &amp; Root Features)</h3>
          <img
            src={api.reportUrl('correlation_heatmap.png')}
            alt="Correlation Heatmap"
            className="report-img"
          />
        </div>
      </div>
    </>
  );
}
