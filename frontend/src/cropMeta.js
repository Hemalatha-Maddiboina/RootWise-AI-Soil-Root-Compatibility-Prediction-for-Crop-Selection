export const CROP_EMOJIS = {
  Chickpea: '🫘',
  Cotton: '☁️',
  Groundnut: '🥜',
  Maize: '🌽',
  'Pearl millet': '🌾',
  Potato: '🥔',
  Rice: '🍚',
  Sorghum: '🌿',
  Soybean: '🌱',
  Sugarcane: '🎋',
  Tomato: '🍅',
  Wheat: '🌾',
};

export const SOIL_COLORS = {
  Black: '#3a2d24',
  Clay: '#6b4735',
  'Clay loam': '#77533c',
  Loamy: '#6f553b',
  Red: '#8b432c',
  Sandy: '#bfa26b',
  'Sandy loam': '#9c7e50',
  Silty: '#847159',
};

export const DEFAULT_SOIL_INPUT = {
  Soil_Type: 'Loamy',
  Soil_pH: 6.5,
  Nitrogen_mg_kg: 72.0,
  Phosphorus_mg_kg: 26.0,
  Potassium_mg_kg: 122.0,
  Soil_Moisture_pct: 50.0,
  Soil_Temperature_C: 25.0,
  Electrical_Conductivity_dS_m: 1.4,
  Bulk_Density_g_cm3: 1.38,
  Organic_Matter_pct: 1.65,
  Annual_Rainfall_mm: 650.0,
};

export const SOIL_PRESETS = [
  {
    name: 'Loamy Balanced Profile',
    values: { ...DEFAULT_SOIL_INPUT },
  },
  {
    name: 'High-Moisture Clay (Paddy-like)',
    values: {
      Soil_Type: 'Clay',
      Soil_pH: 6.1,
      Nitrogen_mg_kg: 94.0,
      Phosphorus_mg_kg: 22.5,
      Potassium_mg_kg: 112.0,
      Soil_Moisture_pct: 74.0,
      Soil_Temperature_C: 26.8,
      Electrical_Conductivity_dS_m: 1.35,
      Bulk_Density_g_cm3: 1.38,
      Organic_Matter_pct: 1.75,
      Annual_Rainfall_mm: 1150.0,
    },
  },
  {
    name: 'Arid Sandy / Red Profile',
    values: {
      Soil_Type: 'Sandy',
      Soil_pH: 7.2,
      Nitrogen_mg_kg: 38.0,
      Phosphorus_mg_kg: 17.5,
      Potassium_mg_kg: 88.0,
      Soil_Moisture_pct: 27.0,
      Soil_Temperature_C: 30.2,
      Electrical_Conductivity_dS_m: 2.85,
      Bulk_Density_g_cm3: 1.48,
      Organic_Matter_pct: 1.15,
      Annual_Rainfall_mm: 340.0,
    },
  },
  {
    name: 'Fertile Black Soil (Deep Root)',
    values: {
      Soil_Type: 'Black',
      Soil_pH: 6.8,
      Nitrogen_mg_kg: 108.0,
      Phosphorus_mg_kg: 26.0,
      Potassium_mg_kg: 158.0,
      Soil_Moisture_pct: 64.0,
      Soil_Temperature_C: 27.5,
      Electrical_Conductivity_dS_m: 1.75,
      Bulk_Density_g_cm3: 1.38,
      Organic_Matter_pct: 1.75,
      Annual_Rainfall_mm: 1180.0,
    },
  },
];

export const INPUT_FIELD_GROUPS = [
  {
    title: 'Primary Nutrients (NPK) & Reaction',
    fields: [
      { key: 'Soil_pH', label: 'Soil pH', unit: 'pH', min: 3.5, max: 9.8, step: 0.05 },
      { key: 'Nitrogen_mg_kg', label: 'Nitrogen (N)', unit: 'mg/kg', min: 0, max: 350, step: 0.5 },
      { key: 'Phosphorus_mg_kg', label: 'Phosphorus (P)', unit: 'mg/kg', min: 0, max: 150, step: 0.5 },
      { key: 'Potassium_mg_kg', label: 'Potassium (K)', unit: 'mg/kg', min: 0, max: 450, step: 1 },
    ],
  },
  {
    title: 'Soil Physical & Moisture Profile',
    fields: [
      { key: 'Soil_Moisture_pct', label: 'Soil Moisture', unit: '%', min: 1, max: 100, step: 0.5 },
      { key: 'Soil_Temperature_C', label: 'Soil Temperature', unit: '°C', min: 0, max: 50, step: 0.2 },
      { key: 'Bulk_Density_g_cm3', label: 'Bulk Density', unit: 'g/cm³', min: 0.6, max: 2.2, step: 0.01 },
    ],
  },
  {
    title: 'Salinity, Organic Matter & Climate',
    fields: [
      { key: 'Electrical_Conductivity_dS_m', label: 'Electrical Conductivity (EC)', unit: 'dS/m', min: 0.05, max: 15, step: 0.05 },
      { key: 'Organic_Matter_pct', label: 'Organic Matter / Carbon', unit: '%', min: 0.05, max: 10, step: 0.05 },
      { key: 'Annual_Rainfall_mm', label: 'Annual Rainfall', unit: 'mm', min: 50, max: 3500, step: 5 },
    ],
  },
];
