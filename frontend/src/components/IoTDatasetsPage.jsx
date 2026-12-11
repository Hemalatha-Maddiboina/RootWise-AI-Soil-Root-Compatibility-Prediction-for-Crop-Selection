import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { CROP_EMOJIS } from '../cropMeta';

export default function IoTDatasetsPage({
  onRefreshSystem,
  onStreamDatasetToLive,
  showToast,
}) {
  const [datasetsState, setDatasetsState] = useState(null);
  const [name, setName] = useState('');
  const [sourceType, setSourceType] = useState('iot_cloud_export');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [retraining, setRetraining] = useState(false);
  const [batchResult, setBatchResult] = useState(null);
  const [batchLoadingId, setBatchLoadingId] = useState(null);
  const [error, setError] = useState('');

  const loadDatasets = async () => {
    try {
      const data = await api.listDatasets();
      setDatasetsState(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadDatasets();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a CSV or JSON IoT dataset file first.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('name', name.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''));
      formData.append('source_type', sourceType);
      const res = await api.uploadDataset(formData);
      showToast(res.message);
      setName('');
      setSelectedFile(null);
      await loadDatasets();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleToggleTraining = async (ds) => {
    try {
      await api.toggleDatasetTraining(ds.id, !ds.included_in_training);
      await loadDatasets();
      showToast(`${ds.name}: ${!ds.included_in_training ? 'Included in' : 'Excluded from'} retraining`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (ds) => {
    try {
      await api.deleteDataset(ds.id);
      await loadDatasets();
      showToast(`Removed uploaded dataset ${ds.name}`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setError('');
    try {
      const res = await api.retrainModels();
      await loadDatasets();
      await onRefreshSystem();
      showToast(
        `Retrained successfully! Active model: ${res.best_model_name} (${res.training_sources.total_rows.toLocaleString()} total rows)`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setRetraining(false);
    }
  };

  const handleBatchPredict = async (ds) => {
    setBatchLoadingId(ds.id);
    setError('');
    try {
      const res = await api.predictDatasetBatch(ds.id);
      setBatchResult(res);
      showToast(`Predicted ${res.processed_rows} IoT rows from ${ds.name}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBatchLoadingId(null);
    }
  };

  const base = datasetsState?.base_dataset;
  const activeSources = datasetsState?.active_training_sources;
  const uploaded = datasetsState?.uploaded_datasets || [];

  return (
    <>
      {error && <div className="error-banner">{error}</div>}

      <div className="stats">
        <div className="stat">
          <small>Original Base Dataset</small>
          <div className="num">{base?.row_count?.toLocaleString() || '10,000'}</div>
          <small>Always preserved for training</small>
        </div>
        <div className="stat">
          <small>Uploaded IoT Datasets</small>
          <div className="num">{uploaded.length}</div>
          <small>Cloud CSV / JSON sensor exports</small>
        </div>
        <div className="stat">
          <small>Active Model Training Pool</small>
          <div className="num">{activeSources?.total_rows?.toLocaleString() || '10,000'}</div>
          <small>{activeSources?.sources?.length || 1} combined source(s)</small>
        </div>
        <div className="stat">
          <small>Model Retraining</small>
          <div style={{ marginTop: 10 }}>
            <button className="btn sm" onClick={handleRetrain} disabled={retraining}>
              {retraining ? (
                <>
                  <span className="spinner" /> Retraining...
                </>
              ) : (
                'Retrain with Combined Data'
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="two" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Upload Cloud IoT Dataset (CSV / JSON)</h3>
          <p className="sub" style={{ fontSize: 13, marginTop: -6 }}>
            Upload soil sensor logs exported from your cloud IoT storage. The original 10,000-record
            dataset stays intact, and labeled IoT datasets are merged during retraining.
          </p>
          <form onSubmit={handleUpload}>
            <label className="fieldlabel">Dataset Display Name</label>
            <input
              className="control"
              type="text"
              placeholder="e.g., Kharif Field IoT Node-01 Export"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <label className="fieldlabel">IoT Cloud Source Type</label>
            <select
              className="control"
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
            >
              <option value="iot_cloud_export">Cloud IoT Storage Export (AWS / Firebase / ThingSpeak)</option>
              <option value="labeled_field_sync">Labeled Agronomic Field Dataset</option>
              <option value="sensor_stream_log">Unlabeled Live Sensor Log (for Prediction / Replay)</option>
            </select>

            <label className="fieldlabel">Select CSV or JSON File</label>
            <input
              className="control"
              type="file"
              accept=".csv,.json"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <button type="submit" className="btn" disabled={uploading}>
                {uploading ? (
                  <>
                    <span className="spinner" /> Uploading &amp; Normalizing...
                  </>
                ) : (
                  'Upload IoT Dataset'
                )}
              </button>
              <a
                className="btn outline"
                href={api.sampleTemplateUrl()}
                download="iot_cloud_sample_export.csv"
                style={{ textDecoration: 'none' }}
              >
                Download Sample IoT CSV
              </a>
            </div>
          </form>
        </div>

        <div className="card">
          <h3>Supported IoT Sensor Columns</h3>
          <p className="sub" style={{ fontSize: 13, marginTop: -6 }}>
            Headers are auto-mapped from standard IoT sensor keys (e.g. <code>ph</code>, <code>n</code>,{' '}
            <code>p</code>, <code>k</code>, <code>moisture</code>, <code>temp</code>, <code>ec</code>,{' '}
            <code>rainfall</code>, <code>soil_type</code>).
          </p>
          <div className="rowline">
            <span>Soil &amp; Climate Inputs (Required)</span>
            <b>11 parameters</b>
          </div>
          <div className="rowline">
            <span>Crop Label (<code>Crop</code> / <code>label</code>)</span>
            <b>Required only for retraining</b>
          </div>
          <div className="rowline">
            <span>Unlabeled IoT Sensor CSVs</span>
            <b>Batch Predict &amp; Live Replay</b>
          </div>
          <div className="rowline">
            <span>Base Dataset Protection</span>
            <b className="pill">10,000 rows preserved</b>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3>Dataset Registry (Base + Uploaded IoT Datasets)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Dataset Name</th>
                <th>Source</th>
                <th>Rows</th>
                <th>Labels</th>
                <th>Training Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ background: '#f5fbf6' }}>
                <td>
                  <b>{base?.name || 'Original Base Dataset'}</b>
                  <br />
                  <small className="sub">{base?.filename}</small>
                </td>
                <td>Base Repository</td>
                <td><b>10,000</b></td>
                <td><span className="pill">Labeled (12 crops)</span></td>
                <td><span className="pill">Always Included</span></td>
                <td><span className="sub" style={{ fontSize: 12 }}>Protected</span></td>
              </tr>
              {uploaded.map((ds) => (
                <tr key={ds.id}>
                  <td>
                    <b>{ds.name}</b>
                    <br />
                    <small className="sub">{ds.filename}</small>
                  </td>
                  <td>{ds.source_type}</td>
                  <td><b>{ds.row_count}</b></td>
                  <td>
                    <span className={`pill ${ds.has_crop_labels ? '' : 'warn'}`}>
                      {ds.has_crop_labels ? 'Labeled (Retrainable)' : 'Sensor-Only'}
                    </span>
                  </td>
                  <td>
                    {ds.has_crop_labels ? (
                      <button
                        className={`btn sm ${ds.included_in_training ? '' : 'outline'}`}
                        onClick={() => handleToggleTraining(ds)}
                      >
                        {ds.included_in_training ? 'Included ✓' : 'Excluded'}
                      </button>
                    ) : (
                      <span className="pill neutral">Inference Only</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className="btn light sm"
                        onClick={() => onStreamDatasetToLive(ds)}
                      >
                        Live Replay
                      </button>
                      <button
                        className="btn outline sm"
                        disabled={batchLoadingId === ds.id}
                        onClick={() => handleBatchPredict(ds)}
                      >
                        {batchLoadingId === ds.id ? 'Predicting...' : 'Batch Predict'}
                      </button>
                      <button
                        className="btn outline sm"
                        onClick={() => handleDelete(ds)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {batchResult && (
        <div className="card">
          <h3>
            Batch ML Predictions: {batchResult.dataset_name} ({batchResult.processed_rows} rows)
          </h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Soil</th>
                  <th>pH / Moist</th>
                  <th>Predicted #1 Crop</th>
                  <th>Probability</th>
                  <th>Compatibility</th>
                  <th>Top 3 Ranked</th>
                </tr>
              </thead>
              <tbody>
                {batchResult.results.map((r) => (
                  <tr key={r.row_index}>
                    <td>#{r.row_index}</td>
                    <td>{r.soil_type}</td>
                    <td>{r.soil_ph} · {r.moisture_pct}%</td>
                    <td>
                      <b>{CROP_EMOJIS[r.predicted_top_crop] || '🌱'} {r.predicted_top_crop}</b>
                      {r.actual_crop && (
                        <small className="sub" style={{ display: 'block' }}>
                          Label: {r.actual_crop}
                        </small>
                      )}
                    </td>
                    <td>{r.probability_pct}%</td>
                    <td>{r.compatibility_score} / 100</td>
                    <td>
                      {r.top_3.map((t, idx) => (
                        <span key={t.crop} className="pill neutral" style={{ marginRight: 4, fontSize: 11 }}>
                          #{idx + 1} {t.crop} ({t.prob}%)
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
