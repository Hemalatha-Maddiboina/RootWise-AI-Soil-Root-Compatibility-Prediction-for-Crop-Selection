const { NUM_INPUTS, TARGET_REGRESSION, HEALTH_CLASSES } = require('./dataset');

function createRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function splitTrainTest(rows, testRatio = 0.2, seed = 42) {
  const rand = createRng(seed);
  const indices = rows.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const testCount = Math.round(rows.length * testRatio);
  const split = rows.length - testCount;
  return {
    train: indices.slice(0, split).map(i => rows[i]),
    test: indices.slice(split).map(i => rows[i])
  };
}

function computeScaler(rows) {
  const scaler = {};
  for (const col of NUM_INPUTS) {
    const vals = rows.map(r => r[col]);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const std = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1;
    scaler[col] = { mean, std };
  }
  return scaler;
}

function featurize(row, scaler, soilTypes, degree = 2) {
  const f = [1];
  for (const col of NUM_INPUTS) {
    const z = (row[col] - scaler[col].mean) / scaler[col].std;
    f.push(z);
    if (degree >= 2) f.push(z * z);
  }
  for (let i = 1; i < soilTypes.length; i++) {
    f.push(row.Soil_Type === soilTypes[i] ? 1 : 0);
  }
  return f;
}

function solveRidge(X, y, lambda = 5.0) {
  const d = X[0].length;
  const A = Array.from({ length: d }, () => new Float64Array(d));
  const b = new Float64Array(d);
  for (let i = 0; i < X.length; i++) {
    const row = X[i];
    const yi = y[i];
    for (let j = 0; j < d; j++) {
      b[j] += row[j] * yi;
      for (let k = j; k < d; k++) A[j][k] += row[j] * row[k];
    }
  }
  for (let j = 0; j < d; j++) {
    for (let k = 0; k < j; k++) A[j][k] = A[k][j];
    if (j > 0) A[j][j] += lambda;
  }
  const M = A.map((r, i) => [...r, b[i]]);
  for (let col = 0; col < d; col++) {
    let pivot = col;
    for (let row = col + 1; row < d; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col] || 1e-8;
    for (let k = col; k <= d; k++) M[col][k] /= div;
    for (let row = 0; row < d; row++) {
      if (row !== col) {
        const factor = M[row][col];
        for (let k = col; k <= d; k++) M[row][k] -= factor * M[col][k];
      }
    }
  }
  return M.map(r => r[d]);
}

function dot(w, x) {
  let s = 0;
  for (let i = 0; i < w.length; i++) s += w[i] * x[i];
  return s;
}

function computeClassificationStats(cm) {
  const perClass = {};
  let sumAll = 0;
  let presentCount = 0;
  for (const c of HEALTH_CLASSES) {
    const tp = cm[c][c];
    const fp = HEALTH_CLASSES.reduce((s, a) => s + (a !== c ? cm[a][c] : 0), 0);
    const fn = HEALTH_CLASSES.reduce((s, p) => s + (p !== c ? cm[c][p] : 0), 0);
    const prec = tp + fp > 0 ? tp / (tp + fp) : 0;
    const rec = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0;
    perClass[c] = {
      support: tp + fn,
      precision: +prec.toFixed(3),
      recall: +rec.toFixed(3),
      f1: +f1.toFixed(3)
    };
    if (tp + fn > 0) {
      sumAll += f1;
      presentCount++;
    }
  }
  const total = HEALTH_CLASSES.reduce((s, a) => s + HEALTH_CLASSES.reduce((s2, p) => s2 + cm[a][p], 0), 0);
  const correct = HEALTH_CLASSES.reduce((s, c) => s + cm[c][c], 0);
  return {
    accuracy: total > 0 ? +(correct / total).toFixed(3) : 0,
    macroF1: presentCount > 0 ? +(sumAll / presentCount).toFixed(3) : 0,
    perClass,
    confusionMatrix: cm
  };
}

function trainAndEvaluate(dataset, options = {}) {
  const t0 = Date.now();
  const algorithm = options.algorithm || 'quadratic_ridge'; // 'quadratic_ridge' | 'linear_ridge' | 'knn'
  const testRatio = Math.min(0.4, Math.max(0.1, Number(options.testRatio || 0.2)));
  const seed = Number(options.seed || 42);
  const lambda = Number(options.lambda || 5.0);
  const kNeighbors = Math.max(3, Math.min(35, Number(options.k || 15)));
  const threshold = Number(options.threshold || 0.24);

  const { train, test } = splitTrainTest(dataset.rows, testRatio, seed);
  const scaler = computeScaler(train);

  const errs = {};
  const actualVals = {};
  for (const t of TARGET_REGRESSION) {
    errs[t] = { abs: 0, sq: 0 };
    actualVals[t] = test.map(r => r[t]);
  }
  const cm = {
    Healthy: { Healthy: 0, Moderate: 0, Poor: 0 },
    Moderate: { Healthy: 0, Moderate: 0, Poor: 0 },
    Poor: { Healthy: 0, Moderate: 0, Poor: 0 }
  };

  let trainedArtifact = null;

  if (algorithm === 'knn') {
    const trainByCrop = {};
    for (const r of train) {
      if (!trainByCrop[r.Crop]) trainByCrop[r.Crop] = [];
      trainByCrop[r.Crop].push(r);
    }

    for (const r of test) {
      const pred = predictWithKnn(r.Crop, r, trainByCrop[r.Crop], scaler, kNeighbors);
      for (const t of TARGET_REGRESSION) {
        const e = pred[t] - r[t];
        errs[t].abs += Math.abs(e);
        errs[t].sq += e * e;
      }
      cm[r.Root_Health][pred.Root_Health]++;
    }

    // For live inference, kNN uses full dataset grouped by crop
    const fullByCrop = {};
    for (const r of dataset.rows) {
      if (!fullByCrop[r.Crop]) fullByCrop[r.Crop] = [];
      fullByCrop[r.Crop].push(r);
    }
    trainedArtifact = {
      algorithm: 'knn',
      k: kNeighbors,
      scaler: computeScaler(dataset.rows),
      byCrop: fullByCrop
    };
  } else {
    const degree = algorithm === 'linear_ridge' ? 1 : 2;
    const evalModels = {};
    for (const crop of dataset.crops) {
      const sub = train.filter(r => r.Crop === crop);
      const X = sub.map(r => featurize(r, scaler, dataset.soilTypes, degree));
      evalModels[crop] = {};
      for (const t of TARGET_REGRESSION) {
        evalModels[crop][t] = solveRidge(X, sub.map(r => r[t]), lambda);
      }
      evalModels[crop].nonHealthy = solveRidge(X, sub.map(r => (r.Root_Health === 'Healthy' ? 0 : 1)), lambda);
    }

    for (const r of test) {
      const x = featurize(r, scaler, dataset.soilTypes, degree);
      for (const t of TARGET_REGRESSION) {
        let p = dot(evalModels[r.Crop][t], x);
        if (t === 'Compatibility_Score') p = Math.max(0, Math.min(100, p));
        const e = p - r[t];
        errs[t].abs += Math.abs(e);
        errs[t].sq += e * e;
      }
      const nh = dot(evalModels[r.Crop].nonHealthy, x);
      const predH = nh >= threshold ? 'Moderate' : 'Healthy';
      cm[r.Root_Health][predH]++;
    }

    // Fit final live weights on full 10,000 records
    const fullScaler = computeScaler(dataset.rows);
    const liveModels = {};
    for (const crop of dataset.crops) {
      const sub = dataset.rows.filter(r => r.Crop === crop);
      const X = sub.map(r => featurize(r, fullScaler, dataset.soilTypes, degree));
      liveModels[crop] = {};
      for (const t of TARGET_REGRESSION) {
        liveModels[crop][t] = solveRidge(X, sub.map(r => r[t]), lambda);
      }
      liveModels[crop].nonHealthy = solveRidge(X, sub.map(r => (r.Root_Health === 'Healthy' ? 0 : 1)), lambda);
    }

    trainedArtifact = {
      algorithm,
      degree,
      lambda,
      threshold,
      scaler: fullScaler,
      models: liveModels
    };
  }

  const regression = {};
  for (const t of TARGET_REGRESSION) {
    const ys = actualVals[t];
    const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
    const tss = ys.reduce((a, y) => a + (y - meanY) ** 2, 0) || 1;
    const rss = errs[t].sq;
    regression[t] = {
      mae: +(errs[t].abs / test.length).toFixed(3),
      rmse: +Math.sqrt(rss / test.length).toFixed(3),
      r2: +(1 - rss / tss).toFixed(3)
    };
  }

  const classification = computeClassificationStats(cm);
  const durationMs = Date.now() - t0;

  return {
    meta: {
      algorithm,
      label: algorithm === 'quadratic_ridge'
        ? 'Per-Crop Quadratic Ridge Regression'
        : algorithm === 'linear_ridge'
          ? 'Per-Crop Linear Ridge Regression'
          : `Distance-Weighted k-NN (k=${kNeighbors})`,
      params: { testRatio, seed, lambda, k: kNeighbors, threshold },
      splitInfo: { total: dataset.rows.length, train: train.length, test: test.length },
      leakageFree: true,
      durationMs
    },
    metrics: {
      regression,
      classification
    },
    artifact: trainedArtifact
  };
}

function predictWithKnn(cropName, soilInput, pool, scaler, k = 15) {
  const scored = pool.map(tr => {
    let d2 = tr.Soil_Type === soilInput.Soil_Type ? 0 : 1.5;
    for (const col of NUM_INPUTS) {
      const z1 = (soilInput[col] - scaler[col].mean) / scaler[col].std;
      const z2 = (tr[col] - scaler[col].mean) / scaler[col].std;
      d2 += (z1 - z2) ** 2;
    }
    return { tr, d2 };
  });
  scored.sort((a, b) => a.d2 - b.d2);
  const top = scored.slice(0, k);
  let wSum = 0;
  const sums = { Compatibility_Score: 0, Root_Depth_cm: 0, Root_Dry_Biomass_g: 0, Total_Root_Length_cm: 0 };
  const votes = { Healthy: 0, Moderate: 0, Poor: 0 };
  for (const item of top) {
    const w = 1 / (Math.sqrt(item.d2) + 0.25);
    wSum += w;
    for (const t of TARGET_REGRESSION) sums[t] += w * item.tr[t];
    votes[item.tr.Root_Health] += w;
  }
  const predHealth = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  return {
    Compatibility_Score: +(sums.Compatibility_Score / wSum).toFixed(1),
    Root_Depth_cm: +(sums.Root_Depth_cm / wSum).toFixed(1),
    Root_Dry_Biomass_g: +(sums.Root_Dry_Biomass_g / wSum).toFixed(1),
    Total_Root_Length_cm: Math.round(sums.Total_Root_Length_cm / wSum),
    Root_Health: predHealth
  };
}

function predictSingle(dataset, artifact, cropName, soilInput) {
  const prof = dataset.cropProfiles[cropName];
  if (!prof) throw new Error(`Unknown crop: ${cropName}`);

  let rawPred;
  if (artifact.algorithm === 'knn') {
    rawPred = predictWithKnn(cropName, soilInput, artifact.byCrop[cropName], artifact.scaler, artifact.k);
  } else {
    const x = featurize(soilInput, artifact.scaler, dataset.soilTypes, artifact.degree);
    const m = artifact.models[cropName];
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const comp = clamp(dot(m.Compatibility_Score, x), 15, 99.5);
    const depth = clamp(dot(m.Root_Depth_cm, x), prof.metrics.Root_Depth_cm.min * 0.85, prof.metrics.Root_Depth_cm.max * 1.1);
    const bio = clamp(dot(m.Root_Dry_Biomass_g, x), prof.metrics.Root_Dry_Biomass_g.min * 0.85, prof.metrics.Root_Dry_Biomass_g.max * 1.1);
    const len = clamp(dot(m.Total_Root_Length_cm, x), prof.metrics.Total_Root_Length_cm.min * 0.85, prof.metrics.Total_Root_Length_cm.max * 1.1);
    const nh = dot(m.nonHealthy, x);
    let health = 'Healthy';
    if (comp < 64 || nh >= 0.62) health = 'Poor';
    else if (nh >= artifact.threshold || comp < 75) health = 'Moderate';

    rawPred = {
      Compatibility_Score: +comp.toFixed(1),
      Root_Depth_cm: +depth.toFixed(1),
      Root_Dry_Biomass_g: +bio.toFixed(1),
      Total_Root_Length_cm: Math.round(len),
      Root_Health: health
    };
  }

  // Factor-by-factor diagnostics vs crop's optimal IQR
  const diagnostics = [];
  for (const col of NUM_INPUTS) {
    const val = Number(soilInput[col]);
    const m = prof.metrics[col];
    let status = 'Optimal';
    let note = `Within optimal IQR (${m.optQ25}–${m.optQ75})`;
    if (val < m.optQ25) {
      const diffRatio = (m.optQ25 - val) / (m.std || 1);
      status = diffRatio > 1.2 ? 'Stress (Low)' : 'Below Optimal';
      note = `Target ~${m.optMean} (IQR ${m.optQ25}–${m.optQ75})`;
    } else if (val > m.optQ75) {
      const diffRatio = (val - m.optQ75) / (m.std || 1);
      status = diffRatio > 1.2 ? 'Stress (High)' : 'Above Optimal';
      note = `Target ~${m.optMean} (IQR ${m.optQ25}–${m.optQ75})`;
    }
    diagnostics.push({ key: col, val, optMean: m.optMean, optQ25: m.optQ25, optQ75: m.optQ75, status, note });
  }

  const stressList = diagnostics.filter(d => d.status.startsWith('Stress'));
  const soilTypeMean = prof.soilMatrix[soilInput.Soil_Type] ? prof.soilMatrix[soilInput.Soil_Type].meanScore : 0;

  return {
    crop: cropName,
    ...rawPred,
    soilTypeMean,
    diagnostics,
    limitingSummary: stressList.length
      ? stressList.map(s => `${s.key.replace(/_/g, ' ')} (${s.status.replace('Stress ', '')})`).slice(0, 2).join(', ')
      : 'Well-aligned profile'
  };
}

function findNearestRecords(dataset, cropName, soilInput, limit = 3) {
  const scaler = computeScaler(dataset.rows);
  const pool = dataset.rows.filter(r => r.Crop === cropName);
  const scored = pool.map(tr => {
    let d2 = tr.Soil_Type === soilInput.Soil_Type ? 0 : 1.5;
    for (const col of NUM_INPUTS) {
      const z1 = (soilInput[col] - scaler[col].mean) / scaler[col].std;
      const z2 = (tr[col] - scaler[col].mean) / scaler[col].std;
      d2 += (z1 - z2) ** 2;
    }
    return { dist: +Math.sqrt(d2).toFixed(2), row: tr };
  });
  scored.sort((a, b) => a.dist - b.dist);
  return scored.slice(0, limit).map(s => ({ dist: s.dist, ...s.row }));
}

module.exports = {
  trainAndEvaluate,
  predictSingle,
  findNearestRecords
};
