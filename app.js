(function () {
  const DATA = window.ROOTWISE_DATA;
  const app = document.getElementById('app');

  const NAV_ITEMS = [
    { id: 'overview', label: 'Overview', icon: '🏠' },
    { id: 'studio', label: 'Soil & Root Studio', icon: '🌱' },
    { id: 'crops', label: '12 Crops Atlas', icon: '🌾' },
    { id: 'compare', label: 'Crop Comparison', icon: '⚖️' },
    { id: 'dataset', label: 'Dataset Explorer', icon: '🗂️' },
    { id: 'analytics', label: 'ML Benchmarks', icon: '📈' },
    { id: 'dictionary', label: 'Data Dictionary', icon: '📘' }
  ];

  const PARAM_DEFS = [
    { key: 'Soil_pH', label: 'Soil pH', unit: 'pH', min: 4.2, max: 9.2, step: 0.05 },
    { key: 'Nitrogen_mg_kg', label: 'Nitrogen (N)', unit: 'mg/kg', min: 5, max: 220, step: 1 },
    { key: 'Phosphorus_mg_kg', label: 'Phosphorus (P)', unit: 'mg/kg', min: 3, max: 78, step: 0.5 },
    { key: 'Potassium_mg_kg', label: 'Potassium (K)', unit: 'mg/kg', min: 10, max: 300, step: 1 },
    { key: 'Soil_Moisture_pct', label: 'Soil Moisture', unit: '%', min: 8, max: 95, step: 0.5 },
    { key: 'Soil_Temperature_C', label: 'Soil Temperature', unit: '°C', min: 8, max: 42, step: 0.5 },
    { key: 'Electrical_Conductivity_dS_m', label: 'Electrical Conductivity', unit: 'dS/m', min: 0.14, max: 8.0, step: 0.05 },
    { key: 'Bulk_Density_g_cm3', label: 'Bulk Density', unit: 'g/cm³', min: 0.9, max: 1.85, step: 0.01 },
    { key: 'Organic_Matter_pct', label: 'Organic Matter', unit: '%', min: 0.2, max: 4.46, step: 0.05 },
    { key: 'Annual_Rainfall_mm', label: 'Annual Rainfall', unit: 'mm/yr', min: 100, max: 2439, step: 10 }
  ];

  const SOIL_PRESETS = [
    {
      name: 'Balanced Alluvial Loam',
      Soil_Type: 'Loamy',
      Soil_pH: 6.5, Nitrogen_mg_kg: 95, Phosphorus_mg_kg: 28, Potassium_mg_kg: 135,
      Soil_Moisture_pct: 52, Soil_Temperature_C: 24, Electrical_Conductivity_dS_m: 1.1,
      Bulk_Density_g_cm3: 1.32, Organic_Matter_pct: 1.9, Annual_Rainfall_mm: 780
    },
    {
      name: 'Black Cotton Semi-Arid',
      Soil_Type: 'Black',
      Soil_pH: 7.3, Nitrogen_mg_kg: 68, Phosphorus_mg_kg: 22, Potassium_mg_kg: 145,
      Soil_Moisture_pct: 40, Soil_Temperature_C: 28, Electrical_Conductivity_dS_m: 1.8,
      Bulk_Density_g_cm3: 1.38, Organic_Matter_pct: 1.6, Annual_Rainfall_mm: 640
    },
    {
      name: 'Paddy Clay Monsoon',
      Soil_Type: 'Clay',
      Soil_pH: 6.1, Nitrogen_mg_kg: 98, Phosphorus_mg_kg: 23, Potassium_mg_kg: 112,
      Soil_Moisture_pct: 74, Soil_Temperature_C: 27, Electrical_Conductivity_dS_m: 1.25,
      Bulk_Density_g_cm3: 1.36, Organic_Matter_pct: 1.8, Annual_Rainfall_mm: 1250
    },
    {
      name: 'Cool Acidic Sandy Loam',
      Soil_Type: 'Sandy loam',
      Soil_pH: 5.7, Nitrogen_mg_kg: 80, Phosphorus_mg_kg: 29, Potassium_mg_kg: 152,
      Soil_Moisture_pct: 60, Soil_Temperature_C: 18, Electrical_Conductivity_dS_m: 1.0,
      Bulk_Density_g_cm3: 1.33, Organic_Matter_pct: 1.75, Annual_Rainfall_mm: 610
    },
    {
      name: 'Saline & Compacted Stress',
      Soil_Type: 'Clay',
      Soil_pH: 8.6, Nitrogen_mg_kg: 24, Phosphorus_mg_kg: 8, Potassium_mg_kg: 52,
      Soil_Moisture_pct: 18, Soil_Temperature_C: 36, Electrical_Conductivity_dS_m: 5.6,
      Bulk_Density_g_cm3: 1.76, Organic_Matter_pct: 0.45, Annual_Rainfall_mm: 240
    }
  ];

  const SOIL_COLORS = {
    'Black': { top: '#433830', mid: '#2f2722', sub: '#211b17' },
    'Clay': { top: '#7a523c', mid: '#63402e', sub: '#4a2f22' },
    'Clay loam': { top: '#7f5b41', mid: '#684933', sub: '#4e3524' },
    'Loamy': { top: '#76593d', mid: '#5f452e', sub: '#453120' },
    'Red': { top: '#9c4b34', mid: '#803a26', sub: '#5e291b' },
    'Sandy': { top: '#c4a66e', mid: '#ad8e55', sub: '#8a6f3f' },
    'Sandy loam': { top: '#a78757', mid: '#8e7044', sub: '#6d5431' },
    'Silty': { top: '#8e7a62', mid: '#76644e', sub: '#574837' }
  };

  const state = {
    page: 'overview',
    selectedCrop: 'Maize',
    atlasCrop: 'Maize',
    atlasFilter: 'All',
    atlasSort: 'Compatibility_Score',
    soil: {
      Soil_Type: 'Sandy loam',
      Soil_pH: 6.3,
      Nitrogen_mg_kg: 102,
      Phosphorus_mg_kg: 28,
      Potassium_mg_kg: 115,
      Soil_Moisture_pct: 55,
      Soil_Temperature_C: 25,
      Electrical_Conductivity_dS_m: 1.15,
      Bulk_Density_g_cm3: 1.38,
      Organic_Matter_pct: 1.6,
      Annual_Rainfall_mm: 650
    },
    datasetFilter: {
      crop: 'All',
      soilType: 'All',
      health: 'All',
      minScore: 0,
      sortBy: 'id',
      sortDir: 'asc',
      pageNum: 1,
      pageSize: 25
    },
    dictFilter: {
      role: 'All',
      query: ''
    },
    analyticsModel: 'ridge'
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    let t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => { t.style.display = 'none'; }, 2600);
  }

  // ---- Prediction Engine (Pure Soil/Env Inputs -> Targets, Zero Leakage) ----
  function featurizeSoil(soilObj) {
    const { scaler } = DATA.livePredictor;
    const f = [1];
    for (const col of DATA.numInputs) {
      const z = (soilObj[col] - scaler[col].mean) / scaler[col].std;
      f.push(z, z * z);
    }
    for (let i = 1; i < DATA.soilTypes.length; i++) {
      f.push(soilObj.Soil_Type === DATA.soilTypes[i] ? 1 : 0);
    }
    return f;
  }

  function dot(w, x) {
    let s = 0;
    for (let i = 0; i < w.length; i++) s += w[i] * x[i];
    return s;
  }

  function predictForCrop(cropName, soilObj) {
    const model = DATA.livePredictor.models[cropName];
    const prof = DATA.cropProfiles[cropName];
    const x = featurizeSoil(soilObj);

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const comp = clamp(dot(model.Compatibility_Score, x), 15, 99.5);
    const depth = clamp(dot(model.Root_Depth_cm, x), prof.metrics.Root_Depth_cm.min * 0.85, prof.metrics.Root_Depth_cm.max * 1.1);
    const biomass = clamp(dot(model.Root_Dry_Biomass_g, x), prof.metrics.Root_Dry_Biomass_g.min * 0.85, prof.metrics.Root_Dry_Biomass_g.max * 1.1);
    const length = clamp(dot(model.Total_Root_Length_cm, x), prof.metrics.Total_Root_Length_cm.min * 0.85, prof.metrics.Total_Root_Length_cm.max * 1.1);
    const nhScore = dot(model.nonHealthy, x);

    let health = 'Healthy';
    if (comp < 64 || nhScore >= 0.62) health = 'Poor';
    else if (nhScore >= DATA.livePredictor.threshold || comp < 75) health = 'Moderate';

    // Identify limiting soil factors compared to crop optimal IQR
    const diagnostics = [];
    for (const p of PARAM_DEFS) {
      const val = soilObj[p.key];
      const m = prof.metrics[p.key];
      let status = 'Optimal';
      let note = `Within top-compatibility IQR (${m.optQ25}–${m.optQ75})`;
      if (val < m.optQ25) {
        const diffRatio = (m.optQ25 - val) / (m.std || 1);
        status = diffRatio > 1.2 ? 'Stress (Low)' : 'Below Optimal';
        note = `Target ~${m.optMean} ${p.unit} (IQR ${m.optQ25}–${m.optQ75})`;
      } else if (val > m.optQ75) {
        const diffRatio = (val - m.optQ75) / (m.std || 1);
        status = diffRatio > 1.2 ? 'Stress (High)' : 'Above Optimal';
        note = `Target ~${m.optMean} ${p.unit} (IQR ${m.optQ25}–${m.optQ75})`;
      }
      diagnostics.push({ key: p.key, label: p.label, unit: p.unit, val, m, status, note });
    }

    const soilAvg = prof.soilMatrix[soilObj.Soil_Type]?.meanScore || 0;
    const stressList = diagnostics.filter(d => d.status.startsWith('Stress'));

    return {
      crop: cropName,
      Compatibility_Score: +comp.toFixed(1),
      Root_Depth_cm: +depth.toFixed(1),
      Root_Dry_Biomass_g: +biomass.toFixed(1),
      Total_Root_Length_cm: +length.toFixed(0),
      Root_Health: health,
      nonHealthyScore: +nhScore.toFixed(2),
      soilTypeMean: soilAvg,
      diagnostics,
      limitingSummary: stressList.length ? stressList.map(s => `${s.label} (${s.status.replace('Stress ', '')})`).slice(0, 2).join(', ') : 'Well-aligned profile'
    };
  }

  function findNearestRows(cropName, soilObj, limit = 3) {
    const cIdx = DATA.crops.indexOf(cropName);
    const sIdx = DATA.soilTypes.indexOf(soilObj.Soil_Type);
    const { scaler } = DATA.livePredictor;
    const candidates = [];

    for (let i = 0; i < DATA.compactRows.length; i++) {
      const r = DATA.compactRows[i];
      if (r[11] !== cIdx) continue;
      let d2 = r[0] === sIdx ? 0 : 1.5;
      for (let j = 0; j < DATA.numInputs.length; j++) {
        const col = DATA.numInputs[j];
        const z1 = (soilObj[col] - scaler[col].mean) / scaler[col].std;
        const z2 = (r[j + 1] - scaler[col].mean) / scaler[col].std;
        d2 += (z1 - z2) ** 2;
      }
      candidates.push({ rowId: i + 1, dist: Math.sqrt(d2), row: r });
    }
    candidates.sort((a, b) => a.dist - b.dist);
    return candidates.slice(0, limit).map(item => decodeRow(item.row, item.rowId, item.dist));
  }

  function decodeRow(r, rowId, dist = null) {
    return {
      id: rowId,
      dist: dist !== null ? +dist.toFixed(2) : null,
      Soil_Type: DATA.soilTypes[r[0]],
      Soil_pH: r[1],
      Nitrogen_mg_kg: r[2],
      Phosphorus_mg_kg: r[3],
      Potassium_mg_kg: r[4],
      Soil_Moisture_pct: r[5],
      Soil_Temperature_C: r[6],
      Electrical_Conductivity_dS_m: r[7],
      Bulk_Density_g_cm3: r[8],
      Organic_Matter_pct: r[9],
      Annual_Rainfall_mm: r[10],
      Crop: DATA.crops[r[11]],
      Root_Depth_cm: r[12],
      Root_Dry_Biomass_g: r[13],
      Total_Root_Length_cm: r[14],
      Root_Health: DATA.healthClasses[r[15]],
      Compatibility_Score: r[16]
    };
  }

  // ---- Procedural SVG Soil Horizon & Root Architecture Visualizer ----
  function renderSoilRootSVG(cropName, soilObj, pred, compactHeight = 360) {
    const prof = DATA.cropProfiles[cropName];
    const col = SOIL_COLORS[soilObj.Soil_Type] || SOIL_COLORS['Loamy'];
    const W = 680;
    const H = compactHeight;
    const groundY = 108;
    const maxDepthCm = 180;
    const usableSoilH = H - groundY - 22;
    const pxPerCm = usableSoilH / maxDepthCm;
    const depthPx = Math.min(usableSoilH - 4, Math.max(24, pred.Root_Depth_cm * pxPerCm));
    const cx = 330;

    // Root color reflects simulated Root_Health
    const rootStroke = pred.Root_Health === 'Healthy' ? '#f3d49b' : pred.Root_Health === 'Moderate' ? '#e5aa6b' : '#cf705d';
    const rootGlow = pred.Root_Health === 'Healthy' ? '#fff0cf' : '#ffd1a3';

    // Sky tint reflects Annual_Rainfall_mm and Soil_Temperature_C
    const rainFactor = Math.min(1, soilObj.Annual_Rainfall_mm / 1800);
    const skyTop = rainFactor > 0.55 ? '#5c8199' : soilObj.Soil_Temperature_C > 30 ? '#79b8d4' : '#74b7ce';
    const skyBot = rainFactor > 0.55 ? '#b3cbd1' : '#dcefd0';

    // Moisture sheen overlay opacity
    const moistAlpha = (soilObj.Soil_Moisture_pct / 100) * 0.38;
    // Compaction horizontal strata lines (higher Bulk_Density_g_cm3 -> denser lines)
    const bdNorm = Math.max(0, Math.min(1, (soilObj.Bulk_Density_g_cm3 - 0.9) / 0.95));
    const strataCount = Math.round(3 + bdNorm * 8);

    // Deterministic pseudo-random helper for consistent SVG geometry
    let s = Math.round(pred.Root_Depth_cm * 13 + pred.Total_Root_Length_cm * 7 + pred.Root_Dry_Biomass_g * 19);
    const prand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    const lengthFactor = Math.max(0.45, Math.min(1.6, pred.Total_Root_Length_cm / 850));
    const biomassFactor = Math.max(0.6, Math.min(1.8, pred.Root_Dry_Biomass_g / 26));
    const spreadPx = (prof.rootSystem === 'Taproot' ? 75 : 115) * (0.7 + lengthFactor * 0.45);

    let rootPaths = '';
    if (prof.rootSystem === 'Taproot') {
      const mainWidth = (2.6 + biomassFactor * 2.2).toFixed(1);
      rootPaths += `<path d="M ${cx} ${groundY} Q ${cx - 5} ${groundY + depthPx * 0.45} ${cx + 2} ${groundY + depthPx}" stroke="${rootStroke}" stroke-width="${mainWidth}" fill="none" stroke-linecap="round"/>`;
      const lateralPairs = Math.round(8 + lengthFactor * 9);
      for (let i = 0; i < lateralPairs; i++) {
        const t = (i + 0.6) / (lateralPairs + 0.5);
        const y0 = groundY + t * depthPx * 0.92;
        const dir = i % 2 === 0 ? 1 : -1;
        const reach = spreadPx * (1 - t * 0.65) * (0.55 + prand() * 0.6);
        const drop = 14 + prand() * 24;
        const x1 = cx + dir * reach;
        const y1 = Math.min(groundY + depthPx + 4, y0 + drop);
        const w = Math.max(0.9, (2.2 - t * 1.2) * (0.7 + biomassFactor * 0.3)).toFixed(1);
        rootPaths += `<path d="M ${cx} ${y0.toFixed(1)} Q ${(cx + dir * reach * 0.45).toFixed(1)} ${(y0 + 4).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${rootStroke}" stroke-width="${w}" fill="none" opacity="0.9" stroke-linecap="round"/>`;
        // Secondary rootlets
        if (i < lateralPairs - 2) {
          const sx = cx + dir * reach * 0.55;
          const sy = y0 + drop * 0.45;
          rootPaths += `<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${(sx + dir * 14).toFixed(1)} ${(sy + 14 + prand() * 10).toFixed(1)}" stroke="${rootGlow}" stroke-width="0.9" fill="none" opacity="0.65" stroke-linecap="round"/>`;
        }
      }
    } else {
      // Fibrous architecture
      const crownBranches = Math.round(10 + lengthFactor * 10);
      for (let i = 0; i < crownBranches; i++) {
        const frac = (i / (crownBranches - 1)) * 2 - 1; // -1 to 1
        const reach = frac * spreadPx * (0.65 + prand() * 0.45);
        const branchDepth = depthPx * (0.45 + (1 - Math.abs(frac) * 0.45) * 0.55) * (0.8 + prand() * 0.25);
        const endY = Math.min(groundY + depthPx, groundY + branchDepth);
        const ctrlX = cx + reach * 0.42;
        const ctrlY = groundY + branchDepth * 0.35;
        const w = (1.1 + biomassFactor * 0.75 * (1 - Math.abs(frac) * 0.35)).toFixed(1);
        rootPaths += `<path d="M ${cx} ${groundY} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${(cx + reach).toFixed(1)} ${endY.toFixed(1)}" stroke="${rootStroke}" stroke-width="${w}" fill="none" opacity="0.92" stroke-linecap="round"/>`;
        // Fine fibrous sub-branches
        const midX = cx + reach * 0.62;
        const midY = groundY + branchDepth * 0.6;
        rootPaths += `<path d="M ${midX.toFixed(1)} ${midY.toFixed(1)} L ${(midX + (prand() - 0.5) * 28).toFixed(1)} ${Math.min(groundY + depthPx, midY + 18 + prand() * 16).toFixed(1)}" stroke="${rootGlow}" stroke-width="0.85" fill="none" opacity="0.6" stroke-linecap="round"/>`;
      }
    }

    // Depth ruler ticks (0, 30, 60, 90, 120, 150, 180 cm)
    let ruler = '';
    for (let cm = 0; cm <= 180; cm += 30) {
      const y = groundY + cm * pxPerCm;
      ruler += `<line x1="48" y1="${y.toFixed(1)}" x2="58" y2="${y.toFixed(1)}" stroke="#8ab098" stroke-width="1" opacity="0.65"/>`;
      ruler += `<text x="42" y="${(y + 4).toFixed(1)}" fill="#a7c4b2" font-size="10.5" text-anchor="end">${cm} cm</text>`;
    }

    // Compaction lines
    let strata = '';
    for (let i = 1; i <= strataCount; i++) {
      const y = groundY + (i / (strataCount + 1)) * usableSoilH;
      strata += `<line x1="65" y1="${y.toFixed(1)}" x2="${W - 20}" y2="${y.toFixed(1)}" stroke="#000" stroke-width="1" stroke-dasharray="6 9" opacity="${(0.08 + bdNorm * 0.16).toFixed(2)}"/>`;
    }

    // Rain streaks if rainfall > 900 mm
    let rainDrops = '';
    if (soilObj.Annual_Rainfall_mm > 900) {
      for (let i = 0; i < 16; i++) {
        const rx = 80 + i * 36;
        const ry = 18 + (i % 3) * 18;
        rainDrops += `<line x1="${rx}" y1="${ry}" x2="${rx - 5}" y2="${ry + 16}" stroke="#e3f3ff" stroke-width="1.3" opacity="0.45"/>`;
      }
    }

    // Canopy leaves
    const canopyColor = pred.Root_Health === 'Healthy' ? '#2c8c56' : pred.Root_Health === 'Moderate' ? '#6d9b44' : '#9c8641';
    const targetDepthY = groundY + depthPx;

    return `
      <svg viewBox="0 0 ${W} ${H}" class="svg-stage" role="img" aria-label="Interactive soil horizon and simulated root profile for ${escapeHtml(cropName)}">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyTop}" />
            <stop offset="100%" stop-color="${skyBot}" />
          </linearGradient>
          <linearGradient id="soilGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${col.top}" />
            <stop offset="48%" stop-color="${col.mid}" />
            <stop offset="100%" stop-color="${col.sub}" />
          </linearGradient>
        </defs>

        <!-- Sky -->
        <rect x="0" y="0" width="${W}" height="${groundY}" fill="url(#skyGrad)" />
        <circle cx="595" cy="40" r="22" fill="#ffe28a" opacity="${rainFactor > 0.65 ? '0.35' : '0.92'}" />
        ${rainDrops}

        <!-- Surface grass strip -->
        <rect x="0" y="${groundY - 7}" width="${W}" height="10" fill="#4f8b4b" />

        <!-- Soil Horizon -->
        <rect x="0" y="${groundY}" width="${W}" height="${H - groundY}" fill="url(#soilGrad)" />
        <rect x="0" y="${groundY}" width="${W}" height="${H - groundY}" fill="#12273a" opacity="${moistAlpha.toFixed(2)}" />
        ${strata}

        <!-- Left Depth Ruler -->
        <line x1="58" y1="${groundY}" x2="58" y2="${H - 16}" stroke="#8ab098" stroke-width="1.2" opacity="0.6"/>
        ${ruler}

        <!-- Above-ground Plant Stem & Canopy -->
        <path d="M ${cx} ${groundY} L ${cx} ${groundY - 46}" stroke="#205f39" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="${cx - 18}" cy="${groundY - 36}" rx="18" ry="8" transform="rotate(-24 ${cx - 18} ${groundY - 36})" fill="${canopyColor}" />
        <ellipse cx="${cx + 18}" cy="${groundY - 36}" rx="18" ry="8" transform="rotate(24 ${cx + 18} ${groundY - 36})" fill="${canopyColor}" />
        <ellipse cx="${cx - 12}" cy="${groundY - 52}" rx="15" ry="7" transform="rotate(-38 ${cx - 12} ${groundY - 52})" fill="#38a468" />
        <ellipse cx="${cx + 12}" cy="${groundY - 52}" rx="15" ry="7" transform="rotate(38 ${cx + 12} ${groundY - 52})" fill="#38a468" />
        <text x="${cx}" y="${groundY - 68}" fill="#143a26" font-size="13" font-weight="800" text-anchor="middle">${prof.emoji} ${escapeHtml(cropName)} (${prof.rootSystem})</text>

        <!-- Simulated Root Architecture -->
        ${rootPaths}

        <!-- Predicted Root Depth Marker -->
        <line x1="64" y1="${targetDepthY.toFixed(1)}" x2="${W - 22}" y2="${targetDepthY.toFixed(1)}" stroke="#ffdf8e" stroke-width="1.4" stroke-dasharray="5 5" opacity="0.85"/>
        <rect x="${W - 196}" y="${(targetDepthY - 21).toFixed(1)}" width="176" height="20" rx="6" fill="rgba(16, 36, 26, 0.85)" stroke="rgba(255, 223, 142, 0.45)"/>
        <text x="${W - 108}" y="${(targetDepthY - 7).toFixed(1)}" fill="#ffe7a8" font-size="11" font-weight="700" text-anchor="middle">Est. Depth: ${pred.Root_Depth_cm} cm</text>

        <!-- Bottom Caption -->
        <text x="72" y="${H - 6}" fill="#d4e6da" font-size="11" opacity="0.9">Soil: ${escapeHtml(soilObj.Soil_Type)} · pH ${soilObj.Soil_pH} · Moisture ${soilObj.Soil_Moisture_pct}% · EC ${soilObj.Electrical_Conductivity_dS_m} dS/m · BD ${soilObj.Bulk_Density_g_cm3} g/cm³</text>
      </svg>
    `;
  }

  // ---- Layout Chrome ----
  function renderShell(activePage, title, subtitle, contentHtml) {
    app.innerHTML = `
      <header class="topbar">
        <div class="brand" onclick="window.__rwNav('overview')">
          <div class="brand-mark">🌱</div>
          <div class="brand-text">
            ROOTWISE AI
            <small>SYNTHETIC SOIL–ROOT EXPLORER</small>
          </div>
        </div>
        <nav class="topnav">
          ${NAV_ITEMS.map(item => `
            <button class="nav-pill ${item.id === activePage ? 'active' : ''}" onclick="window.__rwNav('${item.id}')">
              ${item.icon} ${item.label}
            </button>
          `).join('')}
        </nav>
        <span class="synthetic-badge" title="Simulated data for ML prototyping and coursework — not field-observed">
          ⚠ Synthetic Data (n=10,000)
        </span>
      </header>

      <div class="app-shell">
        <aside class="sidebar">
          <div class="side-label">Workspace</div>
          ${NAV_ITEMS.map(item => `
            <button class="side-link ${item.id === activePage ? 'active' : ''}" onclick="window.__rwNav('${item.id}')">
              <span>${item.icon}</span>
              <span>${item.label}</span>
            </button>
          `).join('')}

          <div class="side-note">
            <b>Scientific Note</b><br/>
            All 10,000 records and root traits are simulated from crop-specific response curves + noise. Not field-observed measurements.
          </div>
        </aside>

        <main class="main">
          <div class="notice-strip">
            <div>
              <b>Synthetic Simulation Environment:</b> Root traits (<code>Root_Depth_cm</code>, <code>Root_Dry_Biomass_g</code>, <code>Total_Root_Length_cm</code>, <code>Root_Health</code>) and <code>Compatibility_Score</code> are generated from synthetic soil–crop curves. High scores reflect learned simulation rules, not real-world agronomic validation.
            </div>
            <button class="btn outline sm" onclick="window.__rwNav('dictionary')">Read Protocol</button>
          </div>

          <div class="pagehead">
            <div>
              <h1>${title}</h1>
              <div class="sub">${subtitle}</div>
            </div>
            <div>
              <span class="pill">12 Crops · 8 Soil Classes · 17 Columns</span>
            </div>
          </div>

          ${contentHtml}
        </main>
      </div>
      <div class="toast" id="toast"></div>
    `;
  }

  // ---- View 1: Overview ----
  function renderOverview() {
    const samplePred = predictForCrop(state.selectedCrop, state.soil);
    const cropRows = DATA.crops.map(c => DATA.cropProfiles[c]);
    const maxDepth = Math.max(...cropRows.map(c => c.metrics.Root_Depth_cm.mean));

    const body = `
      <section class="hero">
        <div>
          <div class="eyebrow">Multi-Crop Soil–Root Compatibility Platform</div>
          <h1>Explore Soil Profiles.<br/><span>Simulate Root Traits.</span><br/>Benchmark ML Models.</h1>
          <p>
            Interactive explorer built directly on <b>10,000 synthetic agricultural records</b> across <b>12 crop species</b> and <b>8 soil classes</b>. Adjust realistic soil chemistry &amp; physics, visualize measured-style root architecture, rank multi-crop compatibility, and inspect the complete 17-column data dictionary.
          </p>
          <div class="hero-actions">
            <button class="btn" onclick="window.__rwNav('studio')">Open Soil &amp; Root Studio →</button>
            <button class="btn light" onclick="window.__rwNav('compare')">Compare All 12 Crops</button>
            <button class="btn outline" onclick="window.__rwNav('dictionary')">Data Dictionary</button>
          </div>
        </div>
        <div class="hero-scene-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#b2d7bf">
            <span><b>Live Conceptual Preview</b> · ${samplePred.crop}</span>
            <span class="pill">${samplePred.Compatibility_Score} / 100 Score</span>
          </div>
          ${renderSoilRootSVG(state.selectedCrop, state.soil, samplePred, 265)}
        </div>
      </section>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Synthetic Records</div>
          <div class="stat-num">10,000</div>
          <div class="stat-foot">RootWise_AI_Synthetic_Soil_Root_Dataset</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Crop Species</div>
          <div class="stat-num">${DATA.crops.length}</div>
          <div class="stat-foot">Taproot &amp; Fibrous root systems</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Soil Parameters</div>
          <div class="stat-num">11 Inputs</div>
          <div class="stat-foot">pH, NPK, Moisture, Temp, EC, BD, OM, Rain</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Held-Out Ridge MAE</div>
          <div class="stat-num">${DATA.evaluation.ridge.regression.Compatibility_Score.mae}</div>
          <div class="stat-foot">Compatibility Score (n=2,000 test split)</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Mean Root Depth &amp; Compatibility Across All 12 Crops</h3>
          <p class="sub" style="margin-top:-6px;margin-bottom:14px">Observed averages across all 10,000 synthetic records.</p>
          ${cropRows.sort((a, b) => b.metrics.Root_Depth_cm.mean - a.metrics.Root_Depth_cm.mean).map(c => {
            const pct = (c.metrics.Root_Depth_cm.mean / maxDepth) * 100;
            return `
              <div style="margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px">
                  <span><b>${c.emoji} ${c.crop}</b> <span class="pill neutral" style="font-size:10.5px;padding:2px 7px">${c.rootSystem}</span></span>
                  <span>Depth <b>${c.metrics.Root_Depth_cm.mean} cm</b> · Bio ${c.metrics.Root_Dry_Biomass_g.mean} g · Score ${c.metrics.Compatibility_Score.mean}</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct.toFixed(1)}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="card">
          <h3>Dataset Soil Classes &amp; Health Distribution</h3>
          <p class="sub" style="margin-top:-6px;margin-bottom:14px">Global breakdown of soil textures and ordinal root health.</p>
          <div style="margin-bottom:18px">
            ${DATA.healthClasses.map(h => {
              const cnt = DATA.compactRows.filter(r => DATA.healthClasses[r[15]] === h).length;
              const pct = ((cnt / DATA.compactRows.length) * 100).toFixed(2);
              const cls = h === 'Healthy' ? '' : h === 'Moderate' ? 'amber' : 'red';
              return `
                <div class="rowline">
                  <span><span class="pill ${cls}">${h}</span></span>
                  <span><b>${cnt.toLocaleString()}</b> records (${pct}%)</span>
                </div>
              `;
            }).join('')}
          </div>

          <h3 style="margin-top:18px">Quick Exploration</h3>
          <div style="display:grid;gap:9px">
            <button class="btn light" onclick="window.__rwNav('studio')">🌱 Adjust Soil Inputs &amp; Simulate Root Traits</button>
            <button class="btn light" onclick="window.__rwNav('crops')">🌾 Browse All 12 Crop Root Profiles</button>
            <button class="btn light" onclick="window.__rwNav('dataset')">🗂️ Filter &amp; Export 10,000 Dataset Rows</button>
            <button class="btn light" onclick="window.__rwNav('analytics')">📈 Inspect Held-Out MAE, RMSE &amp; Confusion Matrix</button>
          </div>
        </div>
      </div>
    `;

    renderShell('overview', 'RootWise AI · Synthetic Soil–Root Platform', 'Interactive multi-crop soil intelligence, simulated measured-style root traits, and data governance.', body);
  }

  // ---- View 2: Interactive Soil & Root Studio ----
  function renderStudio() {
    const body = `
      <div class="studio-layout">
        <div class="card">
          <h3>Soil &amp; Crop Parameters</h3>
          <div class="control-group">
            <div class="control-label"><span>Target Crop (12 Species)</span></div>
            <select class="select-input" id="studio-crop" onchange="window.__rwStudioCrop(this.value)">
              ${DATA.crops.map(c => `<option value="${escapeHtml(c)}" ${c === state.selectedCrop ? 'selected' : ''}>${DATA.cropProfiles[c].emoji} ${c} (${DATA.cropProfiles[c].rootSystem})</option>`).join('')}
            </select>
          </div>

          <div class="control-group">
            <div class="control-label"><span>Soil Type (8 Classes)</span></div>
            <select class="select-input" id="studio-soiltype" onchange="window.__rwStudioParam('Soil_Type', this.value)">
              ${DATA.soilTypes.map(s => `<option value="${escapeHtml(s)}" ${s === state.soil.Soil_Type ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>

          <div style="margin: 12px 0 6px; font-size:12px; font-weight:700; color:var(--muted)">Realistic Presets</div>
          <div class="preset-row">
            <button class="preset-btn" onclick="window.__rwLoadOptimalForCrop()">★ Crop Optimal</button>
            ${SOIL_PRESETS.map((p, idx) => `<button class="preset-btn" onclick="window.__rwApplyPreset(${idx})">${p.name}</button>`).join('')}
          </div>

          ${PARAM_DEFS.map(p => `
            <div class="control-group">
              <div class="control-label">
                <span>${p.label}</span>
                <span class="control-val" id="val-${p.key}">${state.soil[p.key]} ${p.unit}</span>
              </div>
              <input
                type="range"
                class="range-input"
                min="${p.min}"
                max="${p.max}"
                step="${p.step}"
                value="${state.soil[p.key]}"
                oninput="window.__rwStudioParam('${p.key}', parseFloat(this.value))"
              />
            </div>
          `).join('')}

          <button class="btn light" style="width:100%;justify-content:center;margin-top:6px" onclick="window.__rwNav('compare')">
            ⚖️ Rank All 12 Crops for This Soil →
          </button>
        </div>

        <div id="studio-results"></div>
      </div>
    `;

    renderShell('studio', 'Soil & Root Intelligence Studio', 'Adjust realistic soil parameters to simulate compatibility score, root health, and measured-style root traits.', body);
    updateStudioResults();
  }

  function updateStudioResults() {
    const container = document.getElementById('studio-results');
    if (!container) return;

    const pred = predictForCrop(state.selectedCrop, state.soil);
    const prof = DATA.cropProfiles[state.selectedCrop];
    const nearest = findNearestRows(state.selectedCrop, state.soil, 3);
    const healthClass = pred.Root_Health === 'Healthy' ? '' : pred.Root_Health === 'Moderate' ? 'amber' : 'red';
    const scoreBarCls = pred.Compatibility_Score >= 80 ? '' : pred.Compatibility_Score >= 68 ? 'warn' : 'danger';

    container.innerHTML = `
      <div class="visualizer-panel" style="margin-bottom:18px">
        <div class="visualizer-top">
          <div class="visualizer-title">Live Soil Horizon &amp; Simulated Root Architecture · ${prof.emoji} ${pred.crop}</div>
          <span class="pill ${healthClass}">Root Health: ${pred.Root_Health}</span>
        </div>

        ${renderSoilRootSVG(state.selectedCrop, state.soil, pred, 355)}

        <div class="prediction-strip">
          <div class="pred-box">
            <small>Compatibility Score</small>
            <div class="pred-val">${pred.Compatibility_Score} / 100</div>
            <div class="pred-sub">Soil avg: ${pred.soilTypeMean}</div>
          </div>
          <div class="pred-box">
            <small>Root Depth</small>
            <div class="pred-val">${pred.Root_Depth_cm} cm</div>
            <div class="pred-sub">Crop avg: ${prof.metrics.Root_Depth_cm.mean} cm</div>
          </div>
          <div class="pred-box">
            <small>Root Dry Biomass</small>
            <div class="pred-val">${pred.Root_Dry_Biomass_g} g</div>
            <div class="pred-sub">Crop avg: ${prof.metrics.Root_Dry_Biomass_g.mean} g</div>
          </div>
          <div class="pred-box">
            <small>Total Root Length</small>
            <div class="pred-val">${pred.Total_Root_Length_cm} cm</div>
            <div class="pred-sub">Crop avg: ${prof.metrics.Total_Root_Length_cm.mean} cm</div>
          </div>
          <div class="pred-box">
            <small>Root System</small>
            <div class="pred-val" style="font-size:17px">${prof.rootSystem}</div>
            <div class="pred-sub">${prof.season}</div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h3 style="margin:0">Soil-to-Crop Alignment Diagnostics (${pred.crop})</h3>
          <span class="pill ${scoreBarCls === '' ? '' : scoreBarCls === 'warn' ? 'amber' : 'red'}">Score ${pred.Compatibility_Score}/100</span>
        </div>
        <div class="bar-track" style="height:10px;margin-bottom:14px">
          <div class="bar-fill ${scoreBarCls}" style="width:${pred.Compatibility_Score}%"></div>
        </div>
        ${pred.diagnostics.map(d => {
          const pillCls = d.status === 'Optimal' ? '' : d.status.startsWith('Stress') ? 'red' : 'amber';
          return `
            <div class="diag-item">
              <b>${d.label}</b>
              <span class="sub" style="font-size:12.5px">Input: <b>${d.val} ${d.unit}</b> · ${d.note}</span>
              <span style="text-align:right"><span class="pill ${pillCls}">${d.status}</span></span>
            </div>
          `;
        }).join('')}
      </div>

      <div class="card">
        <h3>Closest Synthetic Records in Dataset (n=10,000)</h3>
        <p class="sub" style="margin-top:-6px;margin-bottom:12px">Nearest standardized soil matches for <b>${pred.crop}</b> from <code>RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv</code>.</p>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Row #</th>
                <th>Soil Type</th>
                <th>pH</th>
                <th>Moist %</th>
                <th>EC dS/m</th>
                <th>Depth (cm)</th>
                <th>Biomass (g)</th>
                <th>Length (cm)</th>
                <th>Health</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              ${nearest.map(r => `
                <tr>
                  <td>#${r.id}</td>
                  <td>${r.Soil_Type}</td>
                  <td>${r.Soil_pH}</td>
                  <td>${r.Soil_Moisture_pct}%</td>
                  <td>${r.Electrical_Conductivity_dS_m}</td>
                  <td><b>${r.Root_Depth_cm}</b></td>
                  <td><b>${r.Root_Dry_Biomass_g}</b></td>
                  <td><b>${r.Total_Root_Length_cm}</b></td>
                  <td><span class="pill ${r.Root_Health === 'Healthy' ? '' : r.Root_Health === 'Moderate' ? 'amber' : 'red'}">${r.Root_Health}</span></td>
                  <td><b>${r.Compatibility_Score}</b></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ---- View 3: All 12 Crops Atlas ----
  function renderCropsAtlas() {
    let list = DATA.crops.map(c => DATA.cropProfiles[c]);
    if (state.atlasFilter !== 'All') {
      list = list.filter(c => c.rootSystem === state.atlasFilter);
    }
    list.sort((a, b) => {
      if (state.atlasSort === 'name') return a.crop.localeCompare(b.crop);
      return b.metrics[state.atlasSort].mean - a.metrics[state.atlasSort].mean;
    });

    const active = DATA.cropProfiles[state.atlasCrop] || DATA.cropProfiles['Maize'];
    const soilEntries = Object.entries(active.soilMatrix).sort((a, b) => b[1].meanScore - a[1].meanScore);

    const body = `
      <div class="toolbar">
        <select class="select-input" style="width:auto" onchange="window.__rwAtlasFilter(this.value)">
          <option value="All" ${state.atlasFilter === 'All' ? 'selected' : ''}>All Root Systems (12 Crops)</option>
          <option value="Taproot" ${state.atlasFilter === 'Taproot' ? 'selected' : ''}>Taproot Architecture</option>
          <option value="Fibrous" ${state.atlasFilter === 'Fibrous' ? 'selected' : ''}>Fibrous Architecture</option>
        </select>
        <select class="select-input" style="width:auto" onchange="window.__rwAtlasSort(this.value)">
          <option value="Compatibility_Score" ${state.atlasSort === 'Compatibility_Score' ? 'selected' : ''}>Sort by Mean Compatibility Score</option>
          <option value="Root_Depth_cm" ${state.atlasSort === 'Root_Depth_cm' ? 'selected' : ''}>Sort by Mean Root Depth (cm)</option>
          <option value="Root_Dry_Biomass_g" ${state.atlasSort === 'Root_Dry_Biomass_g' ? 'selected' : ''}>Sort by Mean Dry Biomass (g)</option>
          <option value="Total_Root_Length_cm" ${state.atlasSort === 'Total_Root_Length_cm' ? 'selected' : ''}>Sort by Mean Root Length (cm)</option>
          <option value="name" ${state.atlasSort === 'name' ? 'selected' : ''}>Sort Alphabetically</option>
        </select>
      </div>

      <div class="card" style="margin-bottom:22px;border:2px solid #c7e2cf">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;margin-bottom:14px">
          <div>
            <span class="pill">${active.rootSystem} System · n=${active.count} synthetic samples</span>
            <h2 style="margin:8px 0 4px;font:800 24px Manrope">${active.emoji} ${active.crop} — Synthetic Profile &amp; Root Traits</h2>
            <p class="sub" style="margin:0">${active.rootNote}</p>
          </div>
          <button class="btn" onclick="window.__rwLoadCropToStudio('${escapeHtml(active.crop)}')">
            Test Optimal Soil in Studio →
          </button>
        </div>

        <div class="grid-2">
          <div>
            <h3 style="font-size:15px">Measured-Style Root Traits (Observed in Dataset)</h3>
            <div class="rowline"><span>Root Depth (cm)</span><b>${active.metrics.Root_Depth_cm.mean} cm <span class="sub">(${active.metrics.Root_Depth_cm.min}–${active.metrics.Root_Depth_cm.max})</span></b></div>
            <div class="rowline"><span>Root Dry Biomass (g)</span><b>${active.metrics.Root_Dry_Biomass_g.mean} g <span class="sub">(${active.metrics.Root_Dry_Biomass_g.min}–${active.metrics.Root_Dry_Biomass_g.max})</span></b></div>
            <div class="rowline"><span>Total Root Length (cm)</span><b>${active.metrics.Total_Root_Length_cm.mean} cm <span class="sub">(${active.metrics.Total_Root_Length_cm.min}–${active.metrics.Total_Root_Length_cm.max})</span></b></div>
            <div class="rowline"><span>Compatibility Score</span><b>${active.metrics.Compatibility_Score.mean} / 100 <span class="sub">(${active.metrics.Compatibility_Score.min}–${active.metrics.Compatibility_Score.max})</span></b></div>
            <div class="rowline">
              <span>Root Health Breakdown</span>
              <span>
                <span class="pill">${active.healthCounts.Healthy} Healthy</span>
                <span class="pill amber">${active.healthCounts.Moderate} Moderate</span>
                ${active.healthCounts.Poor ? `<span class="pill red">${active.healthCounts.Poor} Poor</span>` : ''}
              </span>
            </div>

            <h3 style="font-size:15px;margin-top:16px">Optimal Soil Ranges (Top-Scoring Synthetic IQR)</h3>
            <div class="rowline"><span>Preferred Soil Type</span><b>${active.bestSoil}</b></div>
            <div class="rowline"><span>Soil pH</span><b>${active.metrics.Soil_pH.optQ25} – ${active.metrics.Soil_pH.optQ75}</b></div>
            <div class="rowline"><span>N / P / K (mg/kg)</span><b>${active.metrics.Nitrogen_mg_kg.optMean} / ${active.metrics.Phosphorus_mg_kg.optMean} / ${active.metrics.Potassium_mg_kg.optMean}</b></div>
            <div class="rowline"><span>Soil Moisture / Temp</span><b>${active.metrics.Soil_Moisture_pct.optQ25}–${active.metrics.Soil_Moisture_pct.optQ75}% · ${active.metrics.Soil_Temperature_C.optMean}°C</b></div>
            <div class="rowline"><span>Annual Rainfall</span><b>${active.metrics.Annual_Rainfall_mm.optQ25} – ${active.metrics.Annual_Rainfall_mm.optQ75} mm/yr</b></div>
          </div>

          <div>
            <h3 style="font-size:15px">Compatibility Score by Soil Type</h3>
            ${soilEntries.map(([soil, info]) => `
              <div style="margin-bottom:9px">
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:3px">
                  <span><b>${soil}</b> <span class="sub">(n=${info.count})</span></span>
                  <b>${info.meanScore} / 100</b>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${info.meanScore}%"></div></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="grid-3">
        ${list.map(c => `
          <div class="crop-card ${c.crop === state.atlasCrop ? 'selected' : ''}">
            <div class="crop-head">
              <div style="display:flex;gap:10px;align-items:center">
                <span class="crop-emoji">${c.emoji}</span>
                <div>
                  <h3 class="crop-title">${c.crop}</h3>
                  <span class="pill neutral" style="font-size:11px">${c.rootSystem} · Best: ${c.bestSoil}</span>
                </div>
              </div>
              <span class="pill">${c.metrics.Compatibility_Score.mean}</span>
            </div>
            <p class="sub" style="font-size:13px;margin:0">${c.rootNote}</p>
            <div class="mini-metrics">
              <div><small>Depth</small><b>${c.metrics.Root_Depth_cm.mean} cm</b></div>
              <div><small>Biomass</small><b>${c.metrics.Root_Dry_Biomass_g.mean} g</b></div>
              <div><small>Length</small><b>${c.metrics.Total_Root_Length_cm.mean} cm</b></div>
            </div>
            <div style="display:flex;gap:8px;margin-top:auto">
              <button class="btn light sm" style="flex:1;justify-content:center" onclick="window.__rwSelectAtlasCrop('${escapeHtml(c.crop)}')">Inspect Profile</button>
              <button class="btn outline sm" onclick="window.__rwLoadCropToStudio('${escapeHtml(c.crop)}')">Studio →</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    renderShell('crops', '12 Crops & Root Trait Atlas', 'Comprehensive synthetic agronomic and root-architecture profiles across all 12 dataset crops.', body);
  }

  // ---- View 4: Multi-Crop Comparison ----
  function renderCompare() {
    const ranked = DATA.crops
      .map(c => ({ ...predictForCrop(c, state.soil), prof: DATA.cropProfiles[c] }))
      .sort((a, b) => b.Compatibility_Score - a.Compatibility_Score);

    const top = ranked[0];

    const body = `
      <div class="card" style="margin-bottom:18px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:12px">
          <div>
            <h3 style="margin:0">Active Soil Profile Being Evaluated</h3>
            <div class="sub">
              <b>${state.soil.Soil_Type}</b> · pH <b>${state.soil.Soil_pH}</b> · N/P/K <b>${state.soil.Nitrogen_mg_kg}/${state.soil.Phosphorus_mg_kg}/${state.soil.Potassium_mg_kg}</b> mg/kg · Moisture <b>${state.soil.Soil_Moisture_pct}%</b> · Temp <b>${state.soil.Soil_Temperature_C}°C</b> · EC <b>${state.soil.Electrical_Conductivity_dS_m}</b> dS/m · Rain <b>${state.soil.Annual_Rainfall_mm}</b> mm
            </div>
          </div>
          <button class="btn light sm" onclick="window.__rwNav('studio')">Edit Parameters in Studio</button>
        </div>
        <div class="preset-row" style="margin-bottom:0">
          ${SOIL_PRESETS.map((p, idx) => `<button class="preset-btn" onclick="window.__rwApplyPresetAndRefresh(${idx}, 'compare')">${p.name}</button>`).join('')}
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px">
        <div class="card">
          <div class="eyebrow">Top Simulated Match</div>
          <h2 style="margin:6px 0 4px;font:800 28px Manrope">${top.prof.emoji} #1 ${top.crop}</h2>
          <div style="font:800 36px Manrope;color:var(--green);margin:6px 0">${top.Compatibility_Score} <span style="font-size:16px;color:var(--muted);font-weight:600">/ 100 Compatibility</span></div>
          <p class="sub" style="margin:0 0 12px">${top.prof.rootNote}</p>
          <div class="mini-metrics">
            <div><small>Est. Depth</small><b>${top.Root_Depth_cm} cm</b></div>
            <div><small>Est. Biomass</small><b>${top.Root_Dry_Biomass_g} g</b></div>
            <div><small>Est. Length</small><b>${top.Total_Root_Length_cm} cm</b></div>
          </div>
        </div>

        <div class="card">
          <h3>Predicted Compatibility Ranking (All 12 Crops)</h3>
          ${ranked.slice(0, 6).map((item, idx) => `
            <div style="margin-bottom:9px">
              <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:3px">
                <span><b>#${idx + 1} ${item.prof.emoji} ${item.crop}</b></span>
                <span><b>${item.Compatibility_Score}</b>/100 · ${item.Root_Depth_cm} cm depth</span>
              </div>
              <div class="bar-track"><div class="bar-fill ${item.Compatibility_Score < 72 ? 'warn' : ''}" style="width:${item.Compatibility_Score}%"></div></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h3>Side-by-Side 12-Crop Compatibility &amp; Root-Trait Matrix</h3>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Crop</th>
                <th>Root Type</th>
                <th>Pred. Score</th>
                <th>Pred. Health</th>
                <th>Est. Depth (cm)</th>
                <th>Est. Biomass (g)</th>
                <th>Est. Length (cm)</th>
                <th>Soil Avg</th>
                <th>Primary Diagnostic</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${ranked.map((r, i) => `
                <tr>
                  <td><b>#${i + 1}</b></td>
                  <td><b>${r.prof.emoji} ${r.crop}</b></td>
                  <td>${r.prof.rootSystem}</td>
                  <td><b>${r.Compatibility_Score}</b></td>
                  <td><span class="pill ${r.Root_Health === 'Healthy' ? '' : r.Root_Health === 'Moderate' ? 'amber' : 'red'}">${r.Root_Health}</span></td>
                  <td>${r.Root_Depth_cm}</td>
                  <td>${r.Root_Dry_Biomass_g}</td>
                  <td>${r.Total_Root_Length_cm}</td>
                  <td>${r.soilTypeMean}</td>
                  <td class="wrap" style="font-size:12px;color:var(--muted)">${r.limitingSummary}</td>
                  <td><button class="btn light sm" onclick="window.__rwOpenCropWithCurrentSoil('${escapeHtml(r.crop)}')">Inspect</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    renderShell('compare', 'Multi-Crop Ranking & Comparison', 'Simultaneously predict compatibility scores and root traits across all 12 crops for your current soil inputs.', body);
  }

  // ---- View 5: Dataset Explorer (10,000 Rows) ----
  function getFilteredDataset() {
    const f = state.datasetFilter;
    const cropIdx = f.crop === 'All' ? -1 : DATA.crops.indexOf(f.crop);
    const soilIdx = f.soilType === 'All' ? -1 : DATA.soilTypes.indexOf(f.soilType);
    const healthIdx = f.health === 'All' ? -1 : DATA.healthClasses.indexOf(f.health);

    const out = [];
    for (let i = 0; i < DATA.compactRows.length; i++) {
      const r = DATA.compactRows[i];
      if (cropIdx !== -1 && r[11] !== cropIdx) continue;
      if (soilIdx !== -1 && r[0] !== soilIdx) continue;
      if (healthIdx !== -1 && r[15] !== healthIdx) continue;
      if (r[16] < f.minScore) continue;
      out.push({ id: i + 1, r });
    }

    const colMap = {
      id: item => item.id,
      Soil_pH: item => item.r[1],
      Soil_Moisture_pct: item => item.r[5],
      Electrical_Conductivity_dS_m: item => item.r[7],
      Root_Depth_cm: item => item.r[12],
      Root_Dry_Biomass_g: item => item.r[13],
      Total_Root_Length_cm: item => item.r[14],
      Compatibility_Score: item => item.r[16]
    };

    const getter = colMap[f.sortBy] || colMap.id;
    const mult = f.sortDir === 'asc' ? 1 : -1;
    out.sort((a, b) => (getter(a) - getter(b)) * mult);
    return out;
  }

  function renderDataset() {
    const f = state.datasetFilter;
    const filtered = getFilteredDataset();
    const totalPages = Math.max(1, Math.ceil(filtered.length / f.pageSize));
    if (f.pageNum > totalPages) f.pageNum = totalPages;
    const start = (f.pageNum - 1) * f.pageSize;
    const pageRows = filtered.slice(start, start + f.pageSize).map(item => decodeRow(item.r, item.id));

    const sortArrow = col => f.sortBy === col ? (f.sortDir === 'asc' ? ' ▲' : ' ▼') : '';

    const body = `
      <div class="card">
        <div class="toolbar">
          <select class="select-input" style="width:auto" onchange="window.__rwSetDataFilter('crop', this.value)">
            <option value="All">All Crops (12)</option>
            ${DATA.crops.map(c => `<option value="${escapeHtml(c)}" ${f.crop === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>

          <select class="select-input" style="width:auto" onchange="window.__rwSetDataFilter('soilType', this.value)">
            <option value="All">All Soil Types (8)</option>
            ${DATA.soilTypes.map(s => `<option value="${escapeHtml(s)}" ${f.soilType === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>

          <select class="select-input" style="width:auto" onchange="window.__rwSetDataFilter('health', this.value)">
            <option value="All">All Root Health Classes</option>
            ${DATA.healthClasses.map(h => `<option value="${escapeHtml(h)}" ${f.health === h ? 'selected' : ''}>${h}</option>`).join('')}
          </select>

          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:12.5px;font-weight:700;color:var(--muted)">Min Score:</span>
            <input class="text-input" style="width:76px" type="number" min="0" max="99" value="${f.minScore}" onchange="window.__rwSetDataFilter('minScore', parseFloat(this.value)||0)" />
          </div>

          <button class="btn outline sm" style="margin-left:auto" onclick="window.__rwExportFilteredCSV()">
            ⬇ Export Filtered CSV (${filtered.length.toLocaleString()})
          </button>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th class="sortable" onclick="window.__rwSortDataset('id')">Row${sortArrow('id')}</th>
                <th>Crop</th>
                <th>Soil Type</th>
                <th class="sortable" onclick="window.__rwSortDataset('Soil_pH')">pH${sortArrow('Soil_pH')}</th>
                <th>N / P / K</th>
                <th class="sortable" onclick="window.__rwSortDataset('Soil_Moisture_pct')">Moist %${sortArrow('Soil_Moisture_pct')}</th>
                <th>Temp °C</th>
                <th class="sortable" onclick="window.__rwSortDataset('Electrical_Conductivity_dS_m')">EC${sortArrow('Electrical_Conductivity_dS_m')}</th>
                <th class="sortable" onclick="window.__rwSortDataset('Root_Depth_cm')">Depth cm${sortArrow('Root_Depth_cm')}</th>
                <th class="sortable" onclick="window.__rwSortDataset('Root_Dry_Biomass_g')">Biomass g${sortArrow('Root_Dry_Biomass_g')}</th>
                <th class="sortable" onclick="window.__rwSortDataset('Total_Root_Length_cm')">Length cm${sortArrow('Total_Root_Length_cm')}</th>
                <th>Root Health</th>
                <th class="sortable" onclick="window.__rwSortDataset('Compatibility_Score')">Score${sortArrow('Compatibility_Score')}</th>
                <th>Load</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.map(r => `
                <tr>
                  <td>#${r.id}</td>
                  <td><b>${r.Crop}</b></td>
                  <td>${r.Soil_Type}</td>
                  <td>${r.Soil_pH}</td>
                  <td>${r.Nitrogen_mg_kg} / ${r.Phosphorus_mg_kg} / ${r.Potassium_mg_kg}</td>
                  <td>${r.Soil_Moisture_pct}%</td>
                  <td>${r.Soil_Temperature_C}</td>
                  <td>${r.Electrical_Conductivity_dS_m}</td>
                  <td>${r.Root_Depth_cm}</td>
                  <td>${r.Root_Dry_Biomass_g}</td>
                  <td>${r.Total_Root_Length_cm}</td>
                  <td><span class="pill ${r.Root_Health === 'Healthy' ? '' : r.Root_Health === 'Moderate' ? 'amber' : 'red'}">${r.Root_Health}</span></td>
                  <td><b>${r.Compatibility_Score}</b></td>
                  <td><button class="btn light sm" onclick="window.__rwLoadRowToStudio(${r.id})">Studio</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="pagination">
          <span>Showing <b>${filtered.length ? start + 1 : 0}–${Math.min(start + f.pageSize, filtered.length)}</b> of <b>${filtered.length.toLocaleString()}</b> matching synthetic records</span>
          <div style="display:flex;gap:6px">
            <button class="btn outline sm" ${f.pageNum <= 1 ? 'disabled' : ''} onclick="window.__rwSetDataPage(${f.pageNum - 1})">← Prev</button>
            <span style="padding:6px 8px">Page ${f.pageNum} / ${totalPages}</span>
            <button class="btn outline sm" ${f.pageNum >= totalPages ? 'disabled' : ''} onclick="window.__rwSetDataPage(${f.pageNum + 1})">Next →</button>
          </div>
        </div>
      </div>
    `;

    renderShell('dataset', '10,000-Record Synthetic Dataset Explorer', 'Search, filter, sort, and export rows directly from RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv.', body);
  }

  // ---- View 6: ML Benchmarks & Leakage Analysis ----
  function renderAnalytics() {
    const ev = DATA.evaluation;
    const activeModel = ev[state.analyticsModel];
    const cm = activeModel.classification.confusionMatrix;

    const body = `
      <div class="notice-strip" style="background:#fdf6f6;border-color:#efc7ca;border-left-color:#b83842;color:#5c1d22">
        <div>
          <b>Potential Leakage &amp; Interpretation Caution:</b> <code>Compatibility_Score</code> and <code>Root_Health</code> are generated from overlapping latent suitability logic. Accordingly, all benchmark models below strictly exclude root-trait target columns (<code>Root_Depth_cm</code>, <code>Root_Dry_Biomass_g</code>, <code>Total_Root_Length_cm</code>, <code>Root_Health</code>) from the input feature matrix. High test scores show a model learned the synthetic simulation rules—they do not establish real-world agronomic validity.
        </div>
      </div>

      <div class="toolbar">
        <button class="btn ${state.analyticsModel === 'ridge' ? '' : 'outline'}" onclick="window.__rwSwitchModel('ridge')">
          Per-Crop Quadratic Ridge Regression
        </button>
        <button class="btn ${state.analyticsModel === 'knn' ? '' : 'outline'}" onclick="window.__rwSwitchModel('knn')">
          Distance-Weighted k-NN (k=15)
        </button>
        <span class="pill neutral">Held-Out Test Split: ${ev.splitInfo.train.toLocaleString()} Train / ${ev.splitInfo.test.toLocaleString()} Test (Seed ${ev.splitInfo.seed})</span>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Compatibility Score MAE / RMSE</div>
          <div class="stat-num">${activeModel.regression.Compatibility_Score.mae}</div>
          <div class="stat-foot">RMSE: ${activeModel.regression.Compatibility_Score.rmse} (0–100 scale)</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Root Depth MAE / RMSE</div>
          <div class="stat-num">${activeModel.regression.Root_Depth_cm.mae} cm</div>
          <div class="stat-foot">RMSE: ${activeModel.regression.Root_Depth_cm.rmse} cm</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Root Dry Biomass MAE / RMSE</div>
          <div class="stat-num">${activeModel.regression.Root_Dry_Biomass_g.mae} g</div>
          <div class="stat-foot">RMSE: ${activeModel.regression.Root_Dry_Biomass_g.rmse} g</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Root Health Macro-F1</div>
          <div class="stat-num">${activeModel.classification.macroF1}</div>
          <div class="stat-foot">3-class Macro-F1 on held-out test set</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Regression Comparison (Held-Out Test n=${ev.splitInfo.test})</h3>
          <p class="sub" style="margin-top:-6px;margin-bottom:12px">${activeModel.description}</p>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Target Variable</th>
                  <th>Ridge MAE</th>
                  <th>Ridge RMSE</th>
                  <th>k-NN MAE</th>
                  <th>k-NN RMSE</th>
                </tr>
              </thead>
              <tbody>
                ${Object.keys(ev.ridge.regression).map(t => `
                  <tr>
                    <td><code>${t}</code></td>
                    <td><b>${ev.ridge.regression[t].mae}</b></td>
                    <td>${ev.ridge.regression[t].rmse}</td>
                    <td>${ev.knn.regression[t].mae}</td>
                    <td>${ev.knn.regression[t].rmse}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h3>Root Health Confusion Matrix &amp; Per-Class F1 (${activeModel.name})</h3>
          <p class="sub" style="margin-top:-6px;margin-bottom:12px">
            Notice severe class imbalance in the synthetic dataset: 91.21% Healthy, 8.76% Moderate, and only 0.03% Poor (1 sample in the 2,000-row test split).
          </p>
          <table class="cm-table" style="margin-bottom:14px">
            <thead>
              <tr>
                <th>Actual \ Pred</th>
                <th>Healthy</th>
                <th>Moderate</th>
                <th>Poor</th>
              </tr>
            </thead>
            <tbody>
              ${DATA.healthClasses.map(act => `
                <tr>
                  <th>${act}</th>
                  ${DATA.healthClasses.map(pred => `<td class="${act === pred ? 'cm-diag' : ''}">${cm[act][pred]}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr><th>Class</th><th>Support</th><th>Precision</th><th>Recall</th><th>F1-Score</th></tr>
              </thead>
              <tbody>
                ${DATA.healthClasses.map(c => {
                  const st = activeModel.classification.perClass[c];
                  return `<tr><td><b>${c}</b></td><td>${st.support}</td><td>${st.precision}</td><td>${st.recall}</td><td><b>${st.f1}</b></td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    renderShell('analytics', 'ML Benchmarks & Leakage Safeguards', 'Actual held-out 80/20 test evaluation using soil/environmental inputs and Crop only (no target-trait leakage).', body);
  }

  // ---- View 7: Data Dictionary & Scientific Protocol ----
  function renderDictionary() {
    const f = state.dictFilter;
    const q = f.query.trim().toLowerCase();
    const cols = DATA.dataDictionary.filter(d => {
      if (f.role !== 'All' && d.Role !== f.role) return false;
      if (q && !(`${d.Column} ${d.Description} ${d.Units} ${d.Role}`).toLowerCase().includes(q)) return false;
      return true;
    });

    const rolePill = role => {
      if (role === 'Primary target') return 'amber';
      if (role === 'Root-trait target') return 'red';
      if (role === 'Input / grouping') return 'neutral';
      return '';
    };

    const body = `
      <div class="card" style="margin-bottom:18px">
        <div class="toolbar">
          <input
            type="text"
            class="text-input"
            style="max-width:300px"
            placeholder="Search column, unit, or description..."
            value="${escapeHtml(f.query)}"
            oninput="window.__rwDictSearch(this.value)"
          />
          <select class="select-input" style="width:auto" onchange="window.__rwDictRole(this.value)">
            <option value="All" ${f.role === 'All' ? 'selected' : ''}>All Roles (17 Columns)</option>
            <option value="Input" ${f.role === 'Input' ? 'selected' : ''}>Input (11)</option>
            <option value="Input / grouping" ${f.role === 'Input / grouping' ? 'selected' : ''}>Input / grouping (1)</option>
            <option value="Root-trait target" ${f.role === 'Root-trait target' ? 'selected' : ''}>Root-trait target (4)</option>
            <option value="Primary target" ${f.role === 'Primary target' ? 'selected' : ''}>Primary target (1)</option>
          </select>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Column</th>
                <th>Data Type</th>
                <th>Role</th>
                <th>Units</th>
                <th>Observed Range &amp; Mean (n=10,000)</th>
                <th class="wrap">Description</th>
              </tr>
            </thead>
            <tbody>
              ${cols.map(d => `
                <tr>
                  <td><code><b>${d.Column}</b></code></td>
                  <td>${d.Data_Type}</td>
                  <td><span class="pill ${rolePill(d.Role)}">${d.Role}</span></td>
                  <td>${d.Units}</td>
                  <td>${d.stats ? `${d.stats.min} – ${d.stats.max} (mean ${d.stats.mean})` : d.Column === 'Crop' ? '12 species' : d.Column === 'Soil_Type' ? '8 classes' : '3 classes'}</td>
                  <td class="wrap">${d.Description}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-3">
        <div class="card">
          <h3>Important Scientific Note</h3>
          <p class="sub">
            This is synthetic, simulated data created for prototyping, coursework, and ML-pipeline development. It is <b>not</b> field-observed, laboratory-tested, or experimentally validated data. Do not describe the rows as actual measurements. Root traits are simulated measured-style outcomes generated from crop-specific profiles, soil properties, compatibility response curves, and random variation.
          </p>
        </div>

        <div class="card">
          <h3>Suggested Modelling Rules</h3>
          <div class="rowline"><span>1. Primary regression</span><b>Predict Compatibility_Score</b></div>
          <div class="rowline"><span>2. Classification</span><b>Predict Root_Health (Macro-F1)</b></div>
          <div class="rowline"><span>3. Root traits</span><b>Depth, Biomass, Total Length</b></div>
          <div class="rowline"><span>4. Leakage rule</span><b>Exclude target traits from inputs</b></div>
          <div class="rowline"><span>5. Evaluation</span><b>Held-out MAE/RMSE &amp; Confusion Matrix</b></div>
        </div>

        <div class="card">
          <h3>Measurement Units</h3>
          <div class="rowline"><span>Nutrients (N, P, K)</span><b>mg/kg</b></div>
          <div class="rowline"><span>Moisture &amp; Organic Matter</span><b>percent (%)</b></div>
          <div class="rowline"><span>Soil Temperature</span><b>degrees Celsius (°C)</b></div>
          <div class="rowline"><span>Electrical Conductivity</span><b>dS/m</b></div>
          <div class="rowline"><span>Bulk Density</span><b>g/cm³</b></div>
          <div class="rowline"><span>Annual Rainfall &amp; Roots</span><b>mm/year · cm or g</b></div>
        </div>
      </div>
    `;

    renderShell('dictionary', 'Data Dictionary & Scientific Protocol', 'Complete 17-column schema, measurement units, and modelling guidelines for RootWise AI.', body);
  }

  // ---- Navigation & Global Handlers ----
  function render() {
    if (state.page === 'overview') renderOverview();
    else if (state.page === 'studio') renderStudio();
    else if (state.page === 'crops') renderCropsAtlas();
    else if (state.page === 'compare') renderCompare();
    else if (state.page === 'dataset') renderDataset();
    else if (state.page === 'analytics') renderAnalytics();
    else if (state.page === 'dictionary') renderDictionary();
  }

  window.__rwNav = function (pageId) {
    state.page = pageId;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.__rwStudioCrop = function (crop) {
    state.selectedCrop = crop;
    updateStudioResults();
  };

  window.__rwStudioParam = function (key, val) {
    state.soil[key] = val;
    const def = PARAM_DEFS.find(p => p.key === key);
    if (def) {
      const lbl = document.getElementById(`val-${key}`);
      if (lbl) lbl.textContent = `${val} ${def.unit}`;
    }
    updateStudioResults();
  };

  window.__rwApplyPreset = function (idx) {
    const p = SOIL_PRESETS[idx];
    if (!p) return;
    Object.keys(state.soil).forEach(k => { state.soil[k] = p[k]; });
    renderStudio();
    showToast(`Loaded preset: ${p.name}`);
  };

  window.__rwApplyPresetAndRefresh = function (idx, page) {
    const p = SOIL_PRESETS[idx];
    if (!p) return;
    Object.keys(state.soil).forEach(k => { state.soil[k] = p[k]; });
    state.page = page;
    render();
    showToast(`Applied preset: ${p.name}`);
  };

  window.__rwLoadOptimalForCrop = function () {
    const prof = DATA.cropProfiles[state.selectedCrop];
    state.soil.Soil_Type = prof.bestSoil;
    for (const p of PARAM_DEFS) {
      state.soil[p.key] = +prof.metrics[p.key].optMean.toFixed(2);
    }
    renderStudio();
    showToast(`Loaded optimal synthetic soil for ${state.selectedCrop}`);
  };

  window.__rwLoadCropToStudio = function (crop) {
    state.selectedCrop = crop;
    const prof = DATA.cropProfiles[crop];
    state.soil.Soil_Type = prof.bestSoil;
    for (const p of PARAM_DEFS) {
      state.soil[p.key] = +prof.metrics[p.key].optMean.toFixed(2);
    }
    state.page = 'studio';
    render();
    showToast(`Loaded ${crop} with optimal synthetic soil`);
  };

  window.__rwOpenCropWithCurrentSoil = function (crop) {
    state.selectedCrop = crop;
    state.page = 'studio';
    render();
  };

  window.__rwSelectAtlasCrop = function (crop) {
    state.atlasCrop = crop;
    renderCropsAtlas();
    window.scrollTo({ top: 140, behavior: 'smooth' });
  };

  window.__rwAtlasFilter = function (val) {
    state.atlasFilter = val;
    renderCropsAtlas();
  };

  window.__rwAtlasSort = function (val) {
    state.atlasSort = val;
    renderCropsAtlas();
  };

  window.__rwSetDataFilter = function (key, val) {
    state.datasetFilter[key] = val;
    state.datasetFilter.pageNum = 1;
    renderDataset();
  };

  window.__rwSetDataPage = function (p) {
    state.datasetFilter.pageNum = p;
    renderDataset();
  };

  window.__rwSortDataset = function (col) {
    const f = state.datasetFilter;
    if (f.sortBy === col) f.sortDir = f.sortDir === 'asc' ? 'desc' : 'asc';
    else { f.sortBy = col; f.sortDir = 'desc'; }
    renderDataset();
  };

  window.__rwLoadRowToStudio = function (rowId) {
    const r = decodeRow(DATA.compactRows[rowId - 1], rowId);
    state.selectedCrop = r.Crop;
    Object.keys(state.soil).forEach(k => { state.soil[k] = r[k]; });
    state.page = 'studio';
    render();
    showToast(`Loaded synthetic row #${rowId} (${r.Crop} in ${r.Soil_Type})`);
  };

  window.__rwExportFilteredCSV = function () {
    const filtered = getFilteredDataset();
    const lines = [DATA.headers.join(',')];
    for (const item of filtered) {
      const r = decodeRow(item.r, item.id);
      lines.push(DATA.headers.map(h => r[h]).join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RootWise_Filtered_${filtered.length}_rows.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filtered.length} rows to CSV`);
  };

  window.__rwSwitchModel = function (m) {
    state.analyticsModel = m;
    renderAnalytics();
  };

  window.__rwDictSearch = function (val) {
    state.dictFilter.query = val;
    renderDictionary();
    const input = document.querySelector('.toolbar .text-input');
    if (input) {
      input.focus();
      input.setSelectionRange(val.length, val.length);
    }
  };

  window.__rwDictRole = function (val) {
    state.dictFilter.role = val;
    renderDictionary();
  };

  render();
})();
