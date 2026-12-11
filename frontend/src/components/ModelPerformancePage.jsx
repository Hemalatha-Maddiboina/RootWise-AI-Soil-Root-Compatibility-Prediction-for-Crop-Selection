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

export default function ModelPerformancePage({ modelPerf }) {
  const models = modelPerf?.models || [];
  const [selectedModelName, setSelectedModelName] = useState(
    modelPerf?.best_model_name || models[0]?.model_name || ''
  );
  const [chartTab, setChartTab] = useState('interactive');

  if (!modelPerf || models.length === 0) {
    return (
      <div className="card">
        <h3>Loading Model Evaluation Metrics...</h3>
      </div>
    );
  }

  const best = models[0];
  const activeModel = models.find((m) => m.model_name === selectedModelName) || best;
  const classNames = modelPerf.class_names || [];

  const comparisonData = models.map((m) => ({
    name: m.model_name.replace('Support Vector Machine', 'SVM').replace('K-Nearest Neighbors', 'KNN'),
    'Top-1 Acc (%)': Number((m.test_accuracy * 100).toFixed(2)),
    'Macro F1 (%)': Number((m.test_f1_macro * 100).toFixed(2)),
    'Top-3 Acc (%)': Number((m.top_3_accuracy * 100).toFixed(2)),
    'Top-5 Acc (%)': Number((m.top_5_accuracy * 100).toFixed(2)),
  }));

  const featImpData = Object.entries(modelPerf.global_feature_importance_pct || {}).map(
    ([feature, importance]) => ({
      feature: feature.replaceAll('_', ' '),
      importance,
    })
  );

  const cm = activeModel.confusion_matrix || [];
  const maxCmVal = Math.max(1, ...cm.flat());

  return (
    <>
      <div className="stats">
        <div className="stat">
          <small>Selected Best Model</small>
          <div className="num" style={{ fontSize: 20 }}>{modelPerf.best_model_name}</div>
          <small>Selected on held-out test set ({modelPerf.dataset_split.test_records} rows)</small>
        </div>
        <div className="stat">
          <small>Test Top-1 / Macro-F1</small>
          <div className="num">
            {(best.test_accuracy * 100).toFixed(2)}%
          </div>
          <small>Macro F1: {(best.test_f1_macro * 100).toFixed(2)}% · 5-Fold CV: {(best.cv_accuracy_mean * 100).toFixed(2)}%</small>
        </div>
        <div className="stat">
          <small>Top-3 / Top-5 Ranking Acc</small>
          <div className="num">{(best.top_5_accuracy * 100).toFixed(2)}%</div>
          <small>Top-3: {(best.top_3_accuracy * 100).toFixed(2)}% (multi-crop suitability)</small>
        </div>
        <div className="stat">
          <small>Compatibility Regressor R²</small>
          <div className="num">{modelPerf.auxiliary_regressors.Compatibility_Score.r2}</div>
          <small>
            MAE: {modelPerf.auxiliary_regressors.Compatibility_Score.mae} pts (Root Depth R²:{' '}
            {modelPerf.auxiliary_regressors.root_morphology.Root_Depth_cm.r2})
          </small>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3>5-Model Evaluation Comparison (Stratified 80/20 Split + 5-Fold CV)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Algorithm</th>
                <th>Train Acc</th>
                <th>Test Acc</th>
                <th>Precision (Macro)</th>
                <th>Recall (Macro)</th>
                <th>F1-Score (Macro)</th>
                <th>Top-3 Acc</th>
                <th>Top-5 Acc</th>
                <th>5-Fold CV Acc</th>
                <th>Latency / Sample</th>
              </tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr
                  key={m.model_name}
                  style={{
                    background: m.model_name === modelPerf.best_model_name ? '#f0f9f3' : 'transparent',
                    cursor: 'pointer',
                  }}
                  onClick={() => setSelectedModelName(m.model_name)}
                >
                  <td>
                    <b>{m.model_name}</b>{' '}
                    {m.model_name === modelPerf.best_model_name && (
                      <span className="pill" style={{ marginLeft: 6 }}>Selected</span>
                    )}
                  </td>
                  <td>{(m.train_accuracy * 100).toFixed(2)}%</td>
                  <td><b>{(m.test_accuracy * 100).toFixed(2)}%</b></td>
                  <td>{(m.test_precision_macro * 100).toFixed(2)}%</td>
                  <td>{(m.test_recall_macro * 100).toFixed(2)}%</td>
                  <td><b>{(m.test_f1_macro * 100).toFixed(2)}%</b></td>
                  <td>{(m.top_3_accuracy * 100).toFixed(2)}%</td>
                  <td><b>{(m.top_5_accuracy * 100).toFixed(2)}%</b></td>
                  <td>
                    {(m.cv_accuracy_mean * 100).toFixed(2)}% ± {(m.cv_accuracy_std * 100).toFixed(2)}%
                  </td>
                  <td>{m.inference_ms_per_sample} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two-equal" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Model Performance Comparison Chart</h3>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -12, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Top-1 Acc (%)" fill="#176b45" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Macro F1 (%)" fill="#2d9b65" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Top-3 Acc (%)" fill="#6bbf8a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Top-5 Acc (%)" fill="#a8ddb5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3>Soil Feature Importance (%)</h3>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <BarChart
                layout="vertical"
                data={featImpData}
                margin={{ top: 6, right: 18, left: 40, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="feature" width={145} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="importance" name="Importance (%)" fill="#176b45" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0 }}>Confusion Matrix &amp; Per-Class Report ({activeModel.model_name})</h3>
            <small className="sub">Select any model above or from the dropdown to inspect its held-out test metrics.</small>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="control"
              style={{ width: 220 }}
              value={activeModel.model_name}
              onChange={(e) => setSelectedModelName(e.target.value)}
            >
              {models.map((m) => (
                <option key={m.model_name} value={m.model_name}>
                  {m.model_name}
                </option>
              ))}
            </select>
            <button
              className={`btn sm ${chartTab === 'interactive' ? '' : 'outline'}`}
              onClick={() => setChartTab('interactive')}
            >
              Interactive Matrix
            </button>
            <button
              className={`btn sm ${chartTab === 'plots' ? '' : 'outline'}`}
              onClick={() => setChartTab('plots')}
            >
              Matplotlib Plots
            </button>
          </div>
        </div>

        {chartTab === 'interactive' ? (
          <div className="two-equal" style={{ marginTop: 16 }}>
            <div className="table-wrap">
              <div
                className="cm-grid"
                style={{ gridTemplateColumns: `100px repeat(${classNames.length}, minmax(34px, 1fr))` }}
              >
                <div />
                {classNames.map((cn) => (
                  <div key={cn} style={{ fontSize: 10, textAlign: 'center', fontWeight: 700, padding: 2 }}>
                    {cn.slice(0, 5)}
                  </div>
                ))}
                {cm.map((row, rIdx) => (
                  <React.Fragment key={classNames[rIdx]}>
                    <div style={{ fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                      {classNames[rIdx]}
                    </div>
                    {row.map((val, cIdx) => {
                      const intensity = val / maxCmVal;
                      const isDiag = rIdx === cIdx;
                      const bg = isDiag
                        ? `rgba(23, 107, 69, ${0.22 + intensity * 0.78})`
                        : `rgba(33, 134, 83, ${intensity * 0.45})`;
                      return (
                        <div
                          key={`${rIdx}-${cIdx}`}
                          className="cm-cell"
                          title={`Actual: ${classNames[rIdx]} | Predicted: ${classNames[cIdx]} | Count: ${val}`}
                          style={{
                            background: bg,
                            color: isDiag && intensity > 0.45 ? '#fff' : '#17251d',
                          }}
                        >
                          {val}
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Crop Class</th>
                    <th>Precision</th>
                    <th>Recall</th>
                    <th>F1-Score</th>
                    <th>Support</th>
                  </tr>
                </thead>
                <tbody>
                  {classNames.map((cn) => {
                    const rep = activeModel.per_class_report?.[cn];
                    if (!rep) return null;
                    return (
                      <tr key={cn}>
                        <td><b>{cn}</b></td>
                        <td>{(rep.precision * 100).toFixed(1)}%</td>
                        <td>{(rep.recall * 100).toFixed(1)}%</td>
                        <td><b>{(rep.f1_score * 100).toFixed(1)}%</b></td>
                        <td>{rep.support}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="two-equal" style={{ marginTop: 16 }}>
            <div>
              <h4>Confusion Matrix (Best Model)</h4>
              <img src={api.reportUrl('confusion_matrix.png')} alt="Confusion Matrix" className="report-img" />
            </div>
            <div>
              <h4>Model Comparison &amp; Feature Importance</h4>
              <img src={api.reportUrl('model_comparison.png')} alt="Model Comparison" className="report-img" style={{ marginBottom: 12 }} />
              <img src={api.reportUrl('feature_importance.png')} alt="Feature Importance" className="report-img" />
            </div>
          </div>
        )}
      </div>

      <div className="two-equal">
        <div className="card">
          <h3>Leakage-Free Auxiliary Regressors (Soil + Crop → Root &amp; Compatibility)</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Target Variable</th>
                <th>R² Score</th>
                <th>MAE</th>
                <th>RMSE</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>Compatibility Score</b> ({modelPerf.auxiliary_regressors.Compatibility_Score.model_name})</td>
                <td><b>{modelPerf.auxiliary_regressors.Compatibility_Score.r2}</b></td>
                <td>{modelPerf.auxiliary_regressors.Compatibility_Score.mae}</td>
                <td>{modelPerf.auxiliary_regressors.Compatibility_Score.rmse}</td>
              </tr>
              {Object.entries(modelPerf.auxiliary_regressors.root_morphology).map(([target, m]) => (
                <tr key={target}>
                  <td><b>{target.replaceAll('_', ' ')}</b></td>
                  <td><b>{m.r2}</b></td>
                  <td>{m.mae}</td>
                  <td>{m.rmse}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>Scientific Methodology &amp; Limitations</h3>
          <ul style={{ margin: 0, paddingLeft: 18, color: '#56665d', lineHeight: 1.7, fontSize: 13 }}>
            {(modelPerf.methodology_notes || []).map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
