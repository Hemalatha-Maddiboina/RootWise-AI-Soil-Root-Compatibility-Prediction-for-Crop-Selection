const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  datasetInfo: () => request('/dataset-info'),
  modelPerformance: () => request('/model-performance'),
  predict: (payload) =>
    request('/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  predictionHistory: (limit = 50) => request(`/prediction-history?limit=${limit}`),
  predictionDetail: (id) => request(`/prediction-history/${id}`),
  deletePrediction: (id) =>
    request(`/prediction-history/${id}`, {
      method: 'DELETE',
    }),
  reportUrl: (filename) => `${API_BASE}/reports/${filename}`,

  // IoT Cloud Datasets & Retraining
  listDatasets: () => request('/datasets'),
  uploadDataset: (formData) =>
    request('/datasets/upload', {
      method: 'POST',
      body: formData,
    }),
  toggleDatasetTraining: (id, includedInTraining) =>
    request(`/datasets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ included_in_training: includedInTraining }),
    }),
  deleteDataset: (id) =>
    request(`/datasets/${id}`, {
      method: 'DELETE',
    }),
  datasetRows: (id, limit = 100) => request(`/datasets/${id}/rows?limit=${limit}`),
  predictDatasetBatch: (id) =>
    request(`/datasets/${id}/predict-batch`, {
      method: 'POST',
    }),
  retrainModels: () =>
    request('/datasets/retrain', {
      method: 'POST',
    }),
  sampleTemplateUrl: () => `${API_BASE}/datasets/sample-template`,

  // Live IoT Simulation & Telemetry
  ingestIoT: (payload) =>
    request('/iot/ingest', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getTelemetry: () => request('/iot/telemetry'),
  getHardware: (deviceId) => request(`/iot/hardware?device_id=${encodeURIComponent(deviceId)}`),
  saveHardwareProfile: (payload) =>
    request('/iot/hardware', { method: 'POST', body: JSON.stringify(payload) }),

  // Camera Capture & CV + Sensor Fusion
  analyzeImage: (payload) =>
    request('/analyze-image', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  listImageAnalyses: () => request('/image-analyses'),
};
