import React, { useEffect, useRef, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../api';
import HardwarePanel from './HardwarePanel';
import { CROP_EMOJIS, SOIL_COLORS } from '../cropMeta';

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, Number(val.toFixed(2))));
}

export default function LiveIoTCameraPage({
  soilInput,
  setSoilInput,
  datasetInfo,
  replayDataset,
  onOpenResults,
  onRefreshHistory,
  showToast,
}) {
  // Live IoT simulation state
  const [simMode, setSimMode] = useState(replayDataset ? 'dataset' : 'synthetic');
  const [uploadedDatasets, setUploadedDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(replayDataset?.id || '');
  const [replayRows, setReplayRows] = useState([]);
  const replayIdxRef = useRef(0);

  const [isStreaming, setIsStreaming] = useState(false);
  const [intervalSec, setIntervalSec] = useState(3);
  const [deviceId, setDeviceId] = useState('IOT-CLOUD-NODE-01');
  const [liveReading, setLiveReading] = useState({ ...soilInput });
  const [livePrediction, setLivePrediction] = useState(null);
  const [telemetryFeed, setTelemetryFeed] = useState([]);
  const [streamError, setStreamError] = useState('');
  // Fresh, valid hardware input (null when offline); only this may be fused in hardware mode
  const [hardwareInput, setHardwareInput] = useState(null);
  const isHardware = simMode === 'hardware';

  const handleHardware = (prediction) => {
    setHardwareInput(prediction?.input_parameters || null);
    setLivePrediction(prediction);
    if (prediction) setSoilInput(prediction.input_parameters);
  };

  // Camera & image analysis state
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedDataUrl, setCapturedDataUrl] = useState('');
  const [applyCameraSoilType, setApplyCameraSoilType] = useState(true);
  const [applyCameraMoisture, setApplyCameraMoisture] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [imageAnalysisResult, setImageAnalysisResult] = useState(null);
  const [pastAnalyses, setPastAnalyses] = useState([]);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        const [dsData, imgHist, telHist] = await Promise.all([
          api.listDatasets(),
          api.listImageAnalyses(),
          api.getTelemetry(),
        ]);
        setUploadedDatasets(dsData.uploaded_datasets || []);
        setPastAnalyses(imgHist.analyses || []);
        const nonHardwareTelemetry = (telHist.telemetry || []).filter(
          (t) => !String(t.source).startsWith('hardware')
        );
        if (nonHardwareTelemetry.length > 0 && telemetryFeed.length === 0) {
          const latest = nonHardwareTelemetry[0];
          const latestReading = {
            Soil_Type: latest.Soil_Type,
            Soil_pH: latest.Soil_pH,
            Nitrogen_mg_kg: latest.Nitrogen_mg_kg,
            Phosphorus_mg_kg: latest.Phosphorus_mg_kg,
            Potassium_mg_kg: latest.Potassium_mg_kg,
            Soil_Moisture_pct: latest.Soil_Moisture_pct,
            Soil_Temperature_C: latest.Soil_Temperature_C,
            Electrical_Conductivity_dS_m: latest.Electrical_Conductivity_dS_m,
            Bulk_Density_g_cm3: latest.Bulk_Density_g_cm3,
            Organic_Matter_pct: latest.Organic_Matter_pct,
            Annual_Rainfall_mm: latest.Annual_Rainfall_mm,
          };
          setLiveReading(latestReading);
          setSoilInput(latestReading);

          api
            .ingestIoT({
              ...latestReading,
              device_id: latest.device_id,
              source: latest.source,
              save_to_history: false,
              log_telemetry: false,
            })
            .then((prediction) => setLivePrediction(prediction))
            .catch((err) => setStreamError(err.message));

          const formatted = nonHardwareTelemetry
            .reverse().slice(-15).map((t) => ({
            time: new Date(t.created_at).toLocaleTimeString(),
            Moisture: t.Soil_Moisture_pct,
            Temp: t.Soil_Temperature_C,
            pHx10: Number((t.Soil_pH * 10).toFixed(1)),
            TopProb: t.top_probability_pct,
            Crop: t.top_crop,
          }));
          setTelemetryFeed(formatted);
        }
      } catch {
        // non-fatal on initial load
      }
    }
    init();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (replayDataset?.id) {
      setSimMode('dataset');
      setSelectedDatasetId(String(replayDataset.id));
    }
  }, [replayDataset]);

  useEffect(() => {
    if (simMode === 'dataset' && selectedDatasetId) {
      api
        .datasetRows(selectedDatasetId, 100)
        .then((res) => {
          setReplayRows(res.rows || []);
          replayIdxRef.current = 0;
        })
        .catch((err) => setStreamError(err.message));
    }
  }, [simMode, selectedDatasetId]);

  const sendTelemetryTick = async (readingOverride = null, saveToHistory = false) => {
    setStreamError('');
    try {
      let nextReading = readingOverride;
      if (!nextReading) {
        if (simMode === 'dataset' && replayRows.length > 0) {
          const row = replayRows[replayIdxRef.current % replayRows.length];
          replayIdxRef.current += 1;
          nextReading = {
            Soil_Type: row.Soil_Type,
            Soil_pH: Number(row.Soil_pH),
            Nitrogen_mg_kg: Number(row.Nitrogen_mg_kg),
            Phosphorus_mg_kg: Number(row.Phosphorus_mg_kg),
            Potassium_mg_kg: Number(row.Potassium_mg_kg),
            Soil_Moisture_pct: Number(row.Soil_Moisture_pct),
            Soil_Temperature_C: Number(row.Soil_Temperature_C),
            Electrical_Conductivity_dS_m: Number(row.Electrical_Conductivity_dS_m),
            Bulk_Density_g_cm3: Number(row.Bulk_Density_g_cm3),
            Organic_Matter_pct: Number(row.Organic_Matter_pct),
            Annual_Rainfall_mm: Number(row.Annual_Rainfall_mm),
          };
        } else {
          // Realistic bounded IoT sensor drift from current live reading
          nextReading = {
            ...liveReading,
            Soil_pH: clamp(liveReading.Soil_pH + (Math.random() - 0.5) * 0.16, 4.2, 9.0),
            Nitrogen_mg_kg: clamp(liveReading.Nitrogen_mg_kg + (Math.random() - 0.5) * 4.5, 10, 215),
            Phosphorus_mg_kg: clamp(liveReading.Phosphorus_mg_kg + (Math.random() - 0.5) * 2.0, 5, 75),
            Potassium_mg_kg: clamp(liveReading.Potassium_mg_kg + (Math.random() - 0.5) * 5.0, 15, 290),
            Soil_Moisture_pct: clamp(liveReading.Soil_Moisture_pct + (Math.random() - 0.5) * 3.2, 10, 92),
            Soil_Temperature_C: clamp(liveReading.Soil_Temperature_C + (Math.random() - 0.5) * 0.9, 10, 40),
            Electrical_Conductivity_dS_m: clamp(
              liveReading.Electrical_Conductivity_dS_m + (Math.random() - 0.5) * 0.12,
              0.2,
              7.5
            ),
            Organic_Matter_pct: clamp(liveReading.Organic_Matter_pct + (Math.random() - 0.5) * 0.08, 0.3, 4.3),
          };
        }
      }

      setLiveReading(nextReading);
      setSoilInput(nextReading);

      const res = await api.ingestIoT({
        ...nextReading,
        device_id: deviceId,
        source: simMode === 'dataset' ? 'cloud_iot_replay' : 'live_simulation',
        save_to_history: saveToHistory,
        log_telemetry: true,
      });

      setLivePrediction(res);
      const top1 = res.top_recommendations[0];
      setTelemetryFeed((prev) => [
        ...prev.slice(-19),
        {
          time: new Date().toLocaleTimeString(),
          Moisture: nextReading.Soil_Moisture_pct,
          Temp: nextReading.Soil_Temperature_C,
          pHx10: Number((nextReading.Soil_pH * 10).toFixed(1)),
          TopProb: top1.suitability_probability_pct,
          Crop: top1.crop,
        },
      ]);

      if (saveToHistory) {
        await onRefreshHistory();
        showToast(`Saved live IoT snapshot (${top1.crop} ${top1.suitability_probability_pct}%)`);
      }
    } catch (err) {
      setStreamError(err.message);
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    if (!isStreaming) return undefined;
    const id = setInterval(() => {
      sendTelemetryTick();
    }, intervalSec * 1000);
    return () => clearInterval(id);
  });

  // Camera controls
  const startCamera = async () => {
    setCameraError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Browser camera API is unavailable here. Use "Upload Soil/Root Photo" below.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError(err.message || 'Unable to access camera. You can upload a soil/root photo instead.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedDataUrl(dataUrl);
    showToast('Captured image frame from camera');
    handleAnalyzeCaptured(dataUrl);
  };

  const handlePhotoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setCapturedDataUrl(dataUrl);
      showToast(`Loaded image ${file.name}`);
      handleAnalyzeCaptured(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeCaptured = async (imageDataUrl = capturedDataUrl) => {
    if (!imageDataUrl) {
      setCameraError('Please capture a camera frame or upload a soil/root image first.');
      return;
    }
    if (isHardware && !hardwareInput) {
      setCameraError('No fresh hardware reading to fuse. Connect the device or switch mode.');
      return;
    }
    setAnalyzingImage(true);
    setCameraError('');
    try {
      const res = await api.analyzeImage({
        image_base64: imageDataUrl,
        soil_data: isHardware ? hardwareInput : liveReading,
        apply_camera_soil_type: applyCameraSoilType,
        apply_camera_moisture: applyCameraMoisture,
        save_to_history: true,
      });
      setImageAnalysisResult(res);
      setLivePrediction(res.prediction);
      setLiveReading(res.prediction.input_parameters);
      setSoilInput(res.prediction.input_parameters);
      await onRefreshHistory();
      const imgs = await api.listImageAnalyses();
      setPastAnalyses(imgs.analyses || []);
      showToast(
        `Analyzed image (${res.cv_analysis.suggested_soil_type} soil) + fused ML top crop: ${res.prediction.top_recommendations[0].crop}`
      );
    } catch (err) {
      setCameraError(err.message);
    } finally {
      setAnalyzingImage(false);
    }
  };

  const soilTypes = datasetInfo?.soil_types || Object.keys(SOIL_COLORS);

  return (
    <>
      <div className="two-equal" style={{ marginBottom: 18 }}>
        {/* LIVE IOT SIMULATION PANEL */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ margin: 0 }}>Live IoT Sensor Data</h3>
            <span className={`pill ${isStreaming ? '' : 'neutral'}`}>
              {isHardware ? 'HARDWARE MODE' : isStreaming ? 'STREAMING LIVE' : 'IDLE'}
            </span>
          </div>

          {streamError && (
            <div className="error-banner" style={{ marginTop: 12 }}>
              {streamError}
            </div>
          )}

          <div className="input-grid-2" style={{ marginTop: 12 }}>
            <div>
              <label className="fieldlabel">Data Collection Mode</label>
              <select
                className="control"
                value={simMode}
                onChange={(e) => {
                  setIsStreaming(false);
                  setSimMode(e.target.value);
                }}
              >
                <option value="synthetic">Live IoT Sensor Drift Simulation</option>
                <option value="dataset">CSV/JSON Upload &amp; Replay</option>
                <option value="hardware">Physical IoT Hardware</option>
              </select>
            </div>
            <div>
              <label className="fieldlabel">IoT Device / Node ID</label>
              <input
                className="control"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
              />
            </div>
          </div>

          {isHardware ? (
            <HardwarePanel deviceId={deviceId} soilTypes={soilTypes} onReading={handleHardware} />
          ) : simMode === 'dataset' ? (
            <div style={{ marginTop: 10 }}>
              <label className="fieldlabel">Upload CSV/JSON Soil Readings</label>
              <input
                className="control"
                type="file"
                accept=".csv,.json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const form = new FormData();
                  form.append('file', file);
                  try {
                    await api.uploadDataset(form);
                    const data = await api.listDatasets();
                    setUploadedDatasets(data.uploaded_datasets || []);
                    showToast(`Uploaded ${file.name}. Select it below.`);
                  } catch (err) {
                    setStreamError(err.message);
                  }
                }}
              />
              <label className="fieldlabel">Select Uploaded IoT Dataset</label>
              <select
                className="control"
                value={selectedDatasetId}
                onChange={(e) => setSelectedDatasetId(e.target.value)}
              >
                <option value="">-- Choose an uploaded IoT dataset --</option>
                {uploadedDatasets.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.name} ({ds.row_count} rows)
                  </option>
                ))}
              </select>
              {uploadedDatasets.length === 0 && (
                <small className="sub">No uploaded IoT datasets yet. Upload one in IoT Cloud Datasets.</small>
              )}
            </div>
          ) : (
            <div className="input-grid-2" style={{ marginTop: 10 }}>
              <div>
                <label className="fieldlabel">Base Soil Type</label>
                <select
                  className="control"
                  value={liveReading.Soil_Type}
                  onChange={(e) =>
                    setLiveReading((prev) => ({ ...prev, Soil_Type: e.target.value }))
                  }
                >
                  {soilTypes.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="fieldlabel">Sampling Interval</label>
                <select
                  className="control"
                  value={intervalSec}
                  onChange={(e) => setIntervalSec(Number(e.target.value))}
                >
                  <option value={2}>Every 2 seconds</option>
                  <option value={3}>Every 3 seconds</option>
                  <option value={5}>Every 5 seconds</option>
                </select>
              </div>
            </div>
          )}

          {!isHardware && (
            <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button
              className="btn"
              onClick={() => {
                if (!isStreaming) {
                  sendTelemetryTick(null, false);
                }
                setIsStreaming((s) => !s);
              }}
              disabled={simMode === 'dataset' && replayRows.length === 0}
            >
              {isStreaming ? 'Pause Live Stream' : 'Start Live Simulation'}
            </button>
            <button
              className="btn light"
              onClick={() => sendTelemetryTick(null, false)}
              disabled={simMode === 'dataset' && replayRows.length === 0}
            >
              Step 1 Reading
            </button>
            <button
              className="btn outline"
              onClick={() => sendTelemetryTick(liveReading, true)}
            >
              Save Snapshot
            </button>
          </div>

          <div style={{ marginTop: 16, padding: 12, background: '#f6faf6', borderRadius: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
              CURRENT LIVE TELEMETRY ({liveReading.Soil_Type})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 12 }}>
              <div>pH: <b>{liveReading.Soil_pH}</b></div>
              <div>Moist: <b>{liveReading.Soil_Moisture_pct}%</b></div>
              <div>Temp: <b>{liveReading.Soil_Temperature_C}°C</b></div>
              <div>N: <b>{liveReading.Nitrogen_mg_kg}</b></div>
              <div>P: <b>{liveReading.Phosphorus_mg_kg}</b></div>
              <div>K: <b>{liveReading.Potassium_mg_kg}</b></div>
              <div>EC: <b>{liveReading.Electrical_Conductivity_dS_m}</b></div>
              <div>OM: <b>{liveReading.Organic_Matter_pct}%</b></div>
              <div>Rain: <b>{liveReading.Annual_Rainfall_mm}mm</b></div>
            </div>
          </div>
            </>
          )}
        </div>

        {/* DIRECT CAMERA CAPTURE & CV + SENSOR FUSION */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ margin: 0 }}>Camera Soil/Root Capture &amp; Fusion</h3>
            <span className={`pill ${cameraActive ? '' : 'neutral'}`}>
              {cameraActive ? 'CAMERA LIVE' : 'READY'}
            </span>
          </div>

          {cameraError && (
            <div className="error-banner" style={{ marginTop: 12 }}>
              {cameraError}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            {!cameraActive ? (
              <button className="btn" onClick={startCamera}>
                Open Camera
              </button>
            ) : (
              <>
                <button className="btn" onClick={capturePhoto} disabled={analyzingImage}>
                  {analyzingImage ? 'Predicting from Photo…' : 'Capture & Predict'}
                </button>
                <button className="btn outline" onClick={stopCamera}>
                  Stop Camera
                </button>
              </>
            )}
            <label className="btn light" style={{ margin: 0 }}>
              Upload Soil/Root Photo &amp; Predict
              <input
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={handlePhotoFileUpload}
                disabled={analyzingImage}
              />
            </label>
          </div>

          <div className="two-equal" style={{ marginTop: 12 }}>
            <div>
              <small className="sub">Live Camera Feed</small>
              <div
                style={{
                  background: '#172a20',
                  borderRadius: 12,
                  minHeight: 165,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  marginTop: 4,
                }}
              >
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  style={{ width: '100%', maxHeight: 180, display: cameraActive ? 'block' : 'none', objectFit: 'cover' }}
                />
                {!cameraActive && (
                  <span style={{ color: '#a8c2b3', fontSize: 12, padding: 12, textAlign: 'center' }}>
                    Click &quot;Open Camera&quot; or upload a soil/root photo
                  </span>
                )}
              </div>
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>

            <div>
              <small className="sub">Captured Frame for Analysis</small>
              <div
                style={{
                  background: '#f4f7f4',
                  border: '1px dashed #c8d6cc',
                  borderRadius: 12,
                  minHeight: 165,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  marginTop: 4,
                }}
              >
                {capturedDataUrl ? (
                  <img
                    src={capturedDataUrl}
                    alt="Captured soil/root"
                    style={{ width: '100%', maxHeight: 180, objectFit: 'cover' }}
                  />
                ) : (
                  <span className="sub" style={{ fontSize: 12, padding: 12, textAlign: 'center' }}>
                    No captured image yet
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 6, marginTop: 12, fontSize: 13 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={applyCameraSoilType}
                onChange={(e) => setApplyCameraSoilType(e.target.checked)}
              />
              Use camera-detected Soil Type in fused ML prediction
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={applyCameraMoisture}
                onChange={(e) => setApplyCameraMoisture(e.target.checked)}
              />
              Blend camera surface moisture reflectance with IoT probe moisture
            </label>
          </div>

          <button
            className="btn"
            style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
            disabled={!capturedDataUrl || analyzingImage}
            onClick={() => handleAnalyzeCaptured()}
          >
            {analyzingImage ? (
              <>
                <span className="spinner" /> Analyzing Image &amp; Fusing with Live IoT...
              </>
            ) : (
              'Analyze Photo Again + Fuse with Live IoT Data →'
            )}
          </button>
        </div>
      </div>

      {/* TELEMETRY CHART + LIVE TOP-5 PREDICTIONS */}
      <div className="two-equal" style={{ marginBottom: 18 }}>
        <div className="card">
          <h3>Real-Time IoT Telemetry &amp; Crop Probability</h3>
          {telemetryFeed.length === 0 ? (
            <p className="sub">Start the live simulation or click &quot;Step 1 Reading&quot; to stream telemetry.</p>
          ) : (
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <LineChart data={telemetryFeed} margin={{ top: 8, right: 10, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5ece6" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="Moisture" stroke="#176b45" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Temp" stroke="#c57b27" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="TopProb" name="Top Crop Prob (%)" stroke="#218653" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 style={{ margin: 0 }}>Live Top-5 ML Recommendations</h3>
            {livePrediction && (
              <button className="btn light sm" onClick={() => onOpenResults(livePrediction)}>
                Full Breakdown →
              </button>
            )}
          </div>
          {!livePrediction ? (
            <p className="sub" style={{ marginTop: 12 }}>
              Waiting for live sensor reading or fused camera analysis...
            </p>
          ) : (
            <div style={{ marginTop: 10 }}>
              {livePrediction.top_recommendations.map((rec) => (
                <div className="rowline" key={rec.crop}>
                  <div>
                    <b>
                      #{rec.rank} {CROP_EMOJIS[rec.crop] || '🌱'} {rec.crop}
                    </b>
                    <div className="sub" style={{ fontSize: 11 }}>
                      Pred. Depth: {rec.predicted_root_traits.root_depth_cm} cm · Biomass: {rec.predicted_root_traits.root_dry_biomass_g} g
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="pill">{rec.suitability_probability_pct}% prob</span>
                    <div className="sub" style={{ fontSize: 11, marginTop: 2 }}>
                      Compat: {rec.predicted_compatibility_score}/100
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* COMPUTER VISION ANALYSIS RESULT */}
      {imageAnalysisResult && (
        <div className="card" style={{ marginBottom: 18 }}>
          <h3>Latest Camera Computer-Vision &amp; Sensor Fusion Analysis</h3>
          <div className="two">
            <div>
              <div className="rowline">
                <span>Detected Soil Texture Cue</span>
                <b className="pill">{imageAnalysisResult.cv_analysis.suggested_soil_type}</b>
              </div>
              <div className="rowline">
                <span>Visual Reasoning</span>
                <span style={{ fontSize: 13 }}>{imageAnalysisResult.cv_analysis.soil_classification_reason}</span>
              </div>
              <div className="rowline">
                <span>Visual Surface Moisture Cue</span>
                <b>{imageAnalysisResult.cv_analysis.visual_moisture_cue}</b>
              </div>
              <div className="rowline">
                <span>Organic Humus Tone</span>
                <b>{imageAnalysisResult.cv_analysis.organic_tone_cue}</b>
              </div>
              <div className="rowline">
                <span>Green Root-Crown / Canopy Cover</span>
                <b>{imageAnalysisResult.cv_analysis.metrics.green_cover_pct}%</b>
              </div>
              <div className="rowline">
                <span>Brightness / Redness / Texture Roughness</span>
                <b>
                  {imageAnalysisResult.cv_analysis.metrics.brightness_pct}% /{' '}
                  {imageAnalysisResult.cv_analysis.metrics.redness_index} /{' '}
                  {imageAnalysisResult.cv_analysis.metrics.texture_roughness}
                </b>
              </div>
            </div>
            <div>
              <img
                src={imageAnalysisResult.image_url}
                alt="Analyzed capture"
                className="report-img"
                style={{ maxHeight: 230, objectFit: 'cover' }}
              />
              <p className="sub" style={{ fontSize: 11, marginTop: 8 }}>
                {imageAnalysisResult.cv_analysis.cv_disclaimer}
              </p>
            </div>
          </div>
        </div>
      )}

      {pastAnalyses.length > 0 && (
        <div className="card">
          <h3>Recent Camera Soil/Root Analyses</h3>
          <div className="cropgrid">
            {pastAnalyses.slice(0, 3).map((item) => (
              <div className="crop" key={item.id}>
                <img
                  src={item.image_url}
                  alt={item.suggested_soil_type}
                  style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 10, marginBottom: 10 }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b>{item.suggested_soil_type} Soil</b>
                  <span className="pill">{item.top_recommendations?.[0]?.crop}</span>
                </div>
                <small className="sub" style={{ display: 'block', marginTop: 4 }}>
                  {item.visual_moisture_cue} · Green cover: {item.green_cover_pct}%
                </small>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
