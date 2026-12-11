const fs = require('fs');
const path = require('path');

const CSV_PATH = path.join(__dirname, '..', 'data', 'RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv');

const NUM_INPUTS = [
  'Soil_pH', 'Nitrogen_mg_kg', 'Phosphorus_mg_kg', 'Potassium_mg_kg',
  'Soil_Moisture_pct', 'Soil_Temperature_C', 'Electrical_Conductivity_dS_m',
  'Bulk_Density_g_cm3', 'Organic_Matter_pct', 'Annual_Rainfall_mm'
];

const TARGET_REGRESSION = [
  'Compatibility_Score', 'Root_Depth_cm', 'Root_Dry_Biomass_g', 'Total_Root_Length_cm'
];

const NUM_ALL = [...NUM_INPUTS, ...TARGET_REGRESSION];
const HEALTH_CLASSES = ['Healthy', 'Moderate', 'Poor'];

const CROP_META = {
  'Chickpea': { emoji: '🫘', rootSystem: 'Taproot', rootNote: 'Deep primary taproot with moderate lateral branching adapted to residual moisture.', season: 'Rabi / Cool-Dry', idealTemp: '18–26 °C' },
  'Cotton': { emoji: '🌿', rootSystem: 'Taproot', rootNote: 'Deep vertical taproot suited to black and clay-loam profiles.', season: 'Kharif / Warm', idealTemp: '24–33 °C' },
  'Groundnut': { emoji: '🥜', rootSystem: 'Taproot', rootNote: 'Taproot with prolific shallow-to-mid lateral nodulating roots in friable sandy/red loams.', season: 'Kharif / Summer', idealTemp: '24–31 °C' },
  'Maize': { emoji: '🌽', rootSystem: 'Fibrous', rootNote: 'Dense brace and seminal fibrous root system foraging deeply for nitrogen and moisture.', season: 'Kharif / Year-round', idealTemp: '20–30 °C' },
  'Pearl millet': { emoji: '🌾', rootSystem: 'Fibrous', rootNote: 'Deep drought-tolerant fibrous root network thriving in warm, coarse-textured soils.', season: 'Kharif / Arid', idealTemp: '26–35 °C' },
  'Potato': { emoji: '🥔', rootSystem: 'Fibrous', rootNote: 'Shallow, moisture-sensitive fibrous root zone concentrated in cool, loose acidic loams.', season: 'Rabi / Cool', idealTemp: '14–22 °C' },
  'Rice': { emoji: '🌾', rootSystem: 'Fibrous', rootNote: 'Shallow adventitious fibrous mat adapted to high moisture, high rainfall, and clay/silty soils.', season: 'Kharif / Monsoon', idealTemp: '22–32 °C' },
  'Sorghum': { emoji: '🌾', rootSystem: 'Fibrous', rootNote: 'Deep, extensively branched fibrous roots resilient under warm, low-moisture regimes.', season: 'Kharif / Rabi', idealTemp: '25–34 °C' },
  'Soybean': { emoji: '🫛', rootSystem: 'Taproot', rootNote: 'Medium-depth taproot with dense upper-profile lateral roots and high phosphorus demand.', season: 'Kharif / Warm-Humid', idealTemp: '20–29 °C' },
  'Sugarcane': { emoji: '🎋', rootSystem: 'Fibrous', rootNote: 'Massive, deep sett/shoot fibrous root system with highest biomass and length in the dataset.', season: 'Annual / High-Input', idealTemp: '24–33 °C' },
  'Tomato': { emoji: '🍅', rootSystem: 'Taproot', rootNote: 'Moderately shallow taproot-lateral system responsive to potassium, organic matter, and loamy aeration.', season: 'Year-round / Mild', idealTemp: '19–28 °C' },
  'Wheat': { emoji: '🌾', rootSystem: 'Fibrous', rootNote: 'Seminal and crown fibrous root architecture suited to cool temperatures and loamy/silty soils.', season: 'Rabi / Cool', idealTemp: '15–24 °C' }
};

const DATA_DICTIONARY = [
  { Column: 'Soil_Type', Data_Type: 'Categorical', Units: 'Class label (8 classes)', Role: 'Input', Description: 'Soil texture/class label used in the synthetic sample (e.g., Loamy, Clay, Sandy loam).' },
  { Column: 'Soil_pH', Data_Type: 'Numeric', Units: 'pH (0–14 scale)', Role: 'Input', Description: 'Soil pH on a 0–14 scale; generated mostly within common agricultural ranges.' },
  { Column: 'Nitrogen_mg_kg', Data_Type: 'Numeric', Units: 'mg/kg', Role: 'Input', Description: 'Synthetic available nitrogen concentration in mg/kg.' },
  { Column: 'Phosphorus_mg_kg', Data_Type: 'Numeric', Units: 'mg/kg', Role: 'Input', Description: 'Synthetic available phosphorus concentration in mg/kg.' },
  { Column: 'Potassium_mg_kg', Data_Type: 'Numeric', Units: 'mg/kg', Role: 'Input', Description: 'Synthetic available potassium concentration in mg/kg.' },
  { Column: 'Soil_Moisture_pct', Data_Type: 'Numeric', Units: '%', Role: 'Input', Description: 'Soil moisture percentage; synthetic value, not sensor-measured.' },
  { Column: 'Soil_Temperature_C', Data_Type: 'Numeric', Units: '°C', Role: 'Input', Description: 'Soil temperature in degrees Celsius.' },
  { Column: 'Electrical_Conductivity_dS_m', Data_Type: 'Numeric', Units: 'dS/m', Role: 'Input', Description: 'Electrical conductivity in dS/m; proxy for soluble-salt level.' },
  { Column: 'Bulk_Density_g_cm3', Data_Type: 'Numeric', Units: 'g/cm³', Role: 'Input', Description: 'Soil bulk density in g/cm³; synthetic physical soil property.' },
  { Column: 'Organic_Matter_pct', Data_Type: 'Numeric', Units: '%', Role: 'Input', Description: 'Soil organic matter percentage.' },
  { Column: 'Annual_Rainfall_mm', Data_Type: 'Numeric', Units: 'mm/year', Role: 'Input', Description: 'Annual rainfall in millimetres; synthetic environmental context.' },
  { Column: 'Crop', Data_Type: 'Categorical', Units: 'Species (12 crops)', Role: 'Input / grouping', Description: 'Crop species associated with the soil sample.' },
  { Column: 'Root_Depth_cm', Data_Type: 'Numeric', Units: 'cm', Role: 'Root-trait target', Description: 'Synthetic root-system depth in centimetres; generated as a root-trait outcome.' },
  { Column: 'Root_Dry_Biomass_g', Data_Type: 'Numeric', Units: 'g', Role: 'Root-trait target', Description: 'Synthetic dry root biomass in grams; generated as a root-trait outcome.' },
  { Column: 'Total_Root_Length_cm', Data_Type: 'Numeric', Units: 'cm', Role: 'Root-trait target', Description: 'Synthetic total root length in centimetres; generated as a root-trait outcome.' },
  { Column: 'Root_Health', Data_Type: 'Categorical', Units: 'Ordinal (Poor / Moderate / Healthy)', Role: 'Root-trait target', Description: 'Synthetic ordinal class: Poor, Moderate, or Healthy.' },
  { Column: 'Compatibility_Score', Data_Type: 'Numeric', Units: '0–100 score', Role: 'Primary target', Description: 'Synthetic 0–100 soil–crop compatibility score calculated from crop-specific response curves plus noise.' }
];

function pearson(xs, ys) {
  const n = xs.length;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  return den > 0 ? +(num / den).toFixed(3) : 0;
}

function loadDataset() {
  const raw = fs.readFileSync(CSV_PATH, 'utf8').trim().split(/\r?\n/);
  const headers = raw[0].split(',');
  let missingCount = 0;
  const seenKeys = new Set();
  let duplicateRows = 0;

  const rows = raw.slice(1).map((line, idx) => {
    if (seenKeys.has(line)) duplicateRows++;
    seenKeys.add(line);
    const parts = line.split(',');
    const obj = { id: idx + 1 };
    headers.forEach((h, i) => {
      const val = parts[i];
      if (val === undefined || val === '') missingCount++;
      obj[h] = (h === 'Soil_Type' || h === 'Crop' || h === 'Root_Health') ? val : parseFloat(val);
    });
    return obj;
  });

  const soilTypes = [...new Set(rows.map(r => r.Soil_Type))].sort();
  const crops = [...new Set(rows.map(r => r.Crop))].sort();

  const globalStats = {};
  for (const col of NUM_ALL) {
    const vals = rows.map(r => r[col]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const std = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
    const sorted = [...vals].sort((a, b) => a - b);
    const q25 = sorted[Math.floor(sorted.length * 0.25)];
    const median = sorted[Math.floor(sorted.length * 0.5)];
    const q75 = sorted[Math.floor(sorted.length * 0.75)];
    globalStats[col] = {
      min: +min.toFixed(2),
      q25: +q25.toFixed(2),
      median: +median.toFixed(2),
      mean: +mean.toFixed(2),
      q75: +q75.toFixed(2),
      max: +max.toFixed(2),
      std: +std.toFixed(2)
    };
  }

  const healthCounts = { Healthy: 0, Moderate: 0, Poor: 0 };
  const soilCounts = {};
  for (const s of soilTypes) soilCounts[s] = 0;
  for (const r of rows) {
    healthCounts[r.Root_Health] = (healthCounts[r.Root_Health] || 0) + 1;
    soilCounts[r.Soil_Type]++;
  }

  // Input-to-target correlations
  const correlations = {};
  for (const inp of NUM_INPUTS) {
    const xs = rows.map(r => r[inp]);
    correlations[inp] = {};
    for (const t of TARGET_REGRESSION) {
      correlations[inp][t] = pearson(xs, rows.map(r => r[t]));
    }
  }

  // Per-crop detailed profiles
  const cropProfiles = {};
  for (const crop of crops) {
    const sub = rows.filter(r => r.Crop === crop);
    const topSub = sub.filter(r => r.Compatibility_Score >= 90);
    const optPool = topSub.length >= 25 ? topSub : sub.filter(r => r.Compatibility_Score >= 85);

    const cropHealth = { Healthy: 0, Moderate: 0, Poor: 0 };
    const soilAffinity = {};
    for (const s of soilTypes) soilAffinity[s] = { count: 0, sumScore: 0 };
    for (const r of sub) {
      cropHealth[r.Root_Health] = (cropHealth[r.Root_Health] || 0) + 1;
      soilAffinity[r.Soil_Type].count++;
      soilAffinity[r.Soil_Type].sumScore += r.Compatibility_Score;
    }

    const soilMatrix = {};
    for (const s of soilTypes) {
      const info = soilAffinity[s];
      soilMatrix[s] = { count: info.count, meanScore: info.count ? +(info.sumScore / info.count).toFixed(2) : 0 };
    }

    const metrics = {};
    for (const col of NUM_ALL) {
      const vals = sub.map(r => r[col]);
      const optVals = optPool.map(r => r[col]);
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const std = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
      const optMean = optVals.reduce((a, b) => a + b, 0) / optVals.length;
      const sortedOpt = [...optVals].sort((a, b) => a - b);
      metrics[col] = {
        min: +min.toFixed(2),
        max: +max.toFixed(2),
        mean: +mean.toFixed(2),
        std: +std.toFixed(2),
        optMean: +optMean.toFixed(2),
        optQ25: +sortedOpt[Math.floor(sortedOpt.length * 0.25)].toFixed(2),
        optQ75: +sortedOpt[Math.floor(sortedOpt.length * 0.75)].toFixed(2)
      };
    }

    const bestSoil = Object.entries(soilMatrix).sort((a, b) => b[1].meanScore - a[1].meanScore)[0][0];
    cropProfiles[crop] = {
      crop,
      count: sub.length,
      ...CROP_META[crop],
      bestSoil,
      healthCounts: cropHealth,
      soilMatrix,
      metrics
    };
  }

  const dataDictionary = DATA_DICTIONARY.map(d => ({
    ...d,
    stats: globalStats[d.Column] || null
  }));

  return {
    csvPath: CSV_PATH,
    headers,
    rows,
    soilTypes,
    crops,
    healthClasses: HEALTH_CLASSES,
    numInputs: NUM_INPUTS,
    targetRegression: TARGET_REGRESSION,
    globalStats,
    cropProfiles,
    dataDictionary,
    preprocessingAudit: {
      totalRows: rows.length,
      totalColumns: headers.length,
      missingValues: missingCount,
      duplicateRows,
      healthCounts,
      soilCounts,
      correlations
    }
  };
}

module.exports = {
  loadDataset,
  NUM_INPUTS,
  TARGET_REGRESSION,
  HEALTH_CLASSES
};
