const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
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
};
