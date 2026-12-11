import React, { useEffect, useState } from 'react';
import { api } from './api';
import { DEFAULT_SOIL_INPUT } from './cropMeta';
import LandingPage from './components/LandingPage';
import DashboardPage from './components/DashboardPage';
import SoilStudioPage from './components/SoilStudioPage';
import PredictPage from './components/PredictPage';
import ResultsPage from './components/ResultsPage';
import SoilAnalysisPage from './components/SoilAnalysisPage';
import ModelPerformancePage from './components/ModelPerformancePage';
import RootExplorerPage from './components/RootExplorerPage';
import CropComparisonPage from './components/CropComparisonPage';
import HistoryPage from './components/HistoryPage';
import AdminOverviewPage from './components/AdminOverviewPage';
import IoTDatasetsPage from './components/IoTDatasetsPage';
import LiveIoTCameraPage from './components/LiveIoTCameraPage';

const NAV_ITEMS = {
  farmer: [
    ['Overview', 'dashboard', '📊'],
    ['AI Crop Prediction', 'recommend', '✨'],
    ['Live IoT & Camera', 'live-iot', '📡'],
    ['IoT Cloud Datasets', 'iot-datasets', '☁️'],
    ['Prediction Results', 'results', '🏆'],
    ['Soil Studio (3D)', 'soil', '🌱'],
    ['Soil Analysis', 'soil-analysis', '🧪'],
    ['Root Explorer', 'roots', '🌿'],
    ['Crop Comparison', 'compare', '⚖️'],
    ['Model Performance', 'analytics', '📈'],
    ['Prediction History', 'history', '🕘'],
  ],
  admin: [
    ['Admin Overview', 'admin', '📊'],
    ['IoT Cloud Datasets', 'iot-datasets', '☁️'],
    ['Dataset & EDA', 'datasets', '🗂️'],
    ['Model Performance', 'analytics', '📈'],
    ['Crop Knowledge Base', 'knowledge', '🌾'],
    ['Live IoT & Camera', 'live-iot', '📡'],
    ['Prediction History', 'history', '🔎'],
  ],
};

const PAGE_TITLES = {
  dashboard: ['Farmer Dashboard', 'Soil health overview, crop distribution, and ML prediction summary.'],
  recommend: ['AI Crop Prediction', 'Enter soil & environmental parameters for genuine Top-5 crop ranking.'],
  'live-iot': ['Live IoT Simulation & Camera Analyzer', 'Stream live IoT sensor data, capture soil/root photos directly, and run fused ML predictions.'],
  'iot-datasets': ['IoT Cloud Datasets & Combined Retraining', 'Upload cloud IoT CSV/JSON files, preserve the original 10K dataset, and retrain ML models.'],
  results: ['AI Crop Prediction Results', 'Top-5 suitable crops ranked by calibrated ML probability and soil-root compatibility.'],
  soil: ['Soil Intelligence Studio', 'Interactive conceptual soil-root studio synced with dataset parameters.'],
  'soil-analysis': ['Soil Analysis Dashboard', 'Explore soil nutrients, pH, moisture, organic matter, and correlation analytics.'],
  roots: ['Root Explorer', 'Dataset-backed crop root depth, biomass, total length, and soil texture affinity.'],
  compare: ['Crop Comparison', 'Compare predicted crop performance and optimal dataset IQR soil requirements side by side.'],
  analytics: ['Model Performance Dashboard', 'Real held-out test metrics, confusion matrix, and feature importance across 5 ML models.'],
  history: ['Prediction History', 'Persistent SQLite log of previous soil profiles and Top-5 crop recommendations.'],
  admin: ['Admin & ML Registry', 'System health, trained joblib pipelines, and dataset overview.'],
  datasets: ['Dataset Management & Quality', 'Schema inspection, missing values, duplicates, and IQR outlier analysis.'],
  knowledge: ['Crop Knowledge Base', 'Statistical soil envelopes and root characteristics across all 12 dataset crops.'],
};

export default function App() {
  const [page, setPage] = useState('landing');
  const [role, setRole] = useState('farmer');
  const [health, setHealth] = useState(null);
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [modelPerf, setModelPerf] = useState(null);
  const [history, setHistory] = useState([]);
  const [soilInput, setSoilInput] = useState({ ...DEFAULT_SOIL_INPUT });
  const [prediction, setPrediction] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [predictError, setPredictError] = useState('');
  const [replayDataset, setReplayDataset] = useState(null);
  const [bootError, setBootError] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  const refreshHistory = async () => {
    try {
      const data = await api.predictionHistory(50);
      setHistory(data.history || []);
    } catch {
      // handled on boot / actions
    }
  };

  const loadInitial = async () => {
    try {
      const [h, d, m, hist] = await Promise.all([
        api.health(),
        api.datasetInfo(),
        api.modelPerformance(),
        api.predictionHistory(50),
      ]);
      setHealth(h);
      setDatasetInfo(d);
      setModelPerf(m);
      setHistory(hist.history || []);
    } catch (err) {
      setBootError(err.message || 'Unable to connect to Django API server on port 8000.');
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const navigate = (targetPage) => {
    setPage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const switchRole = (nextRole) => {
    setRole(nextRole);
    navigate(nextRole === 'admin' ? 'admin' : 'dashboard');
  };

  const handlePredict = async (payload) => {
    setPredictLoading(true);
    setPredictError('');
    try {
      const result = await api.predict(payload);
      setPrediction(result);
      await refreshHistory();
      showToast(`Top recommendation: ${result.top_recommendations[0].crop}`);
      navigate('results');
    } catch (err) {
      setPredictError(err.message);
    } finally {
      setPredictLoading(false);
    }
  };

  const handleLoadHistoryDetail = async (id) => {
    try {
      const detail = await api.predictionDetail(id);
      setPrediction(detail);
      setSoilInput(detail.input_parameters);
      setRole('farmer');
      navigate('results');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleDeleteHistory = async (id) => {
    try {
      await api.deletePrediction(id);
      await refreshHistory();
      showToast(`Deleted prediction #${id}`);
    } catch (err) {
      showToast(`Delete failed: ${err.message}`);
    }
  };

  const topbar = (
    <header className="top">
      <div className="brand" onClick={() => navigate('landing')}>
        🌱 ROOT WISE AI
        <small>SMART AGRICULTURE INTELLIGENCE</small>
      </div>
      <nav className="topnav">
        <a
          href="#home"
          className={page === 'landing' ? 'active-top' : ''}
          onClick={(e) => {
            e.preventDefault();
            navigate('landing');
          }}
        >
          Home
        </a>
        <a
          href="#farmer"
          className={page !== 'landing' && role === 'farmer' ? 'active-top' : ''}
          onClick={(e) => {
            e.preventDefault();
            switchRole('farmer');
          }}
        >
          Farmer Portal
        </a>
        <a
          href="#admin"
          className={page !== 'landing' && role === 'admin' ? 'active-top' : ''}
          onClick={(e) => {
            e.preventDefault();
            switchRole('admin');
          }}
        >
          Admin &amp; ML Portal
        </a>
      </nav>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span className={`pill ${health?.status === 'healthy' ? '' : 'danger'}`}>
          {health?.status === 'healthy' ? `ML Ready · ${health.model_loaded}` : 'Connecting API...'}
        </span>
        <button className="btn light sm" onClick={() => { setRole('farmer'); navigate('recommend'); }}>
          Predict Crops
        </button>
      </div>
    </header>
  );

  if (page === 'landing') {
    return (
      <>
        {topbar}
        {bootError && (
          <div style={{ padding: '14px 6% 0' }}>
            <div className="error-banner">{bootError}</div>
          </div>
        )}
        <LandingPage
          onNavigate={(p) => {
            setRole('farmer');
            navigate(p);
          }}
          onSwitchRole={switchRole}
          datasetInfo={datasetInfo}
          modelPerf={modelPerf}
        />
        {toastMsg && <div className="toast">{toastMsg}</div>}
      </>
    );
  }

  const navItems = NAV_ITEMS[role] || NAV_ITEMS.farmer;
  const [title, subtitle] = PAGE_TITLES[page] || ['RootWise AI', 'Soil-root compatibility dashboard.'];

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return (
          <DashboardPage
            datasetInfo={datasetInfo}
            modelPerf={modelPerf}
            history={history}
            onNavigate={navigate}
            onLoadHistoryDetail={handleLoadHistoryDetail}
          />
        );
      case 'soil':
        return (
          <SoilStudioPage
            soilInput={soilInput}
            setSoilInput={setSoilInput}
            datasetInfo={datasetInfo}
            onRunWithStudio={() => navigate('recommend')}
            showToast={showToast}
          />
        );
      case 'recommend':
        return (
          <PredictPage
            soilInput={soilInput}
            setSoilInput={setSoilInput}
            datasetInfo={datasetInfo}
            modelPerf={modelPerf}
            loading={predictLoading}
            error={predictError}
            onSubmitPredict={handlePredict}
          />
        );
      case 'live-iot':
        return (
          <LiveIoTCameraPage
            soilInput={soilInput}
            setSoilInput={setSoilInput}
            datasetInfo={datasetInfo}
            replayDataset={replayDataset}
            onOpenResults={(pred) => {
              setPrediction(pred);
              navigate('results');
            }}
            onRefreshHistory={refreshHistory}
            showToast={showToast}
          />
        );
      case 'iot-datasets':
        return (
          <IoTDatasetsPage
            onRefreshSystem={loadInitial}
            onStreamDatasetToLive={(ds) => {
              setReplayDataset(ds);
              navigate('live-iot');
            }}
            showToast={showToast}
          />
        );
      case 'results':
        return (
          <ResultsPage
            prediction={prediction}
            onNavigate={navigate}
            showToast={showToast}
          />
        );
      case 'soil-analysis':
        return <SoilAnalysisPage datasetInfo={datasetInfo} />;
      case 'roots':
        return <RootExplorerPage datasetInfo={datasetInfo} onNavigate={navigate} />;
      case 'compare':
        return (
          <CropComparisonPage
            prediction={prediction}
            datasetInfo={datasetInfo}
            onNavigate={navigate}
          />
        );
      case 'analytics':
        return <ModelPerformancePage modelPerf={modelPerf} />;
      case 'history':
        return (
          <HistoryPage
            history={history}
            onLoadDetail={handleLoadHistoryDetail}
            onDeleteRecord={handleDeleteHistory}
            onNavigate={navigate}
          />
        );
      case 'admin':
      case 'datasets':
      case 'knowledge':
        return (
          <AdminOverviewPage
            section={page}
            datasetInfo={datasetInfo}
            modelPerf={modelPerf}
            history={history}
            onNavigate={navigate}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      {topbar}
      <div className="app-shell">
        <aside className="sidebar">
          <div className="side-title">
            {role === 'admin' ? 'ML & DATA ADMINISTRATION' : 'FARMER WORKSPACE'}
          </div>
          <nav className="nav">
            {navItems.map(([label, key, icon]) => (
              <a
                key={key}
                href={`#${key}`}
                className={page === key ? 'active' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(key);
                }}
              >
                <span>{icon}</span>
                <span>{label}</span>
              </a>
            ))}
            <div className="side-title">PORTAL</div>
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                navigate('landing');
              }}
            >
              <span>↩</span>
              <span>Public Website</span>
            </a>
            <a
              href="#switch"
              onClick={(e) => {
                e.preventDefault();
                switchRole(role === 'admin' ? 'farmer' : 'admin');
              }}
            >
              <span>⇄</span>
              <span>Switch to {role === 'admin' ? 'Farmer' : 'Admin'}</span>
            </a>
          </nav>
        </aside>

        <main className="main">
          {bootError && <div className="error-banner">{bootError}</div>}
          <div className="pagehead">
            <div>
              <h1>{title}</h1>
              <div className="sub">{subtitle}</div>
            </div>
            <span className={`pill ${role === 'admin' ? 'admin-tag' : ''}`}>
              {role === 'admin' ? 'ADMIN & ML CONSOLE' : 'LIVE ML WORKSPACE'}
            </span>
          </div>
          {renderPage()}
        </main>
      </div>
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
