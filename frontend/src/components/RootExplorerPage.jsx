import React from 'react';
import { CROP_EMOJIS } from '../cropMeta';

export default function RootExplorerPage({ datasetInfo, onNavigate }) {
  const profiles = datasetInfo?.crop_profiles || {};
  const crops = Object.keys(profiles).sort();

  return (
    <>
      <div className="cropgrid">
        {crops.map((crop) => {
          const prof = profiles[crop];
          const rp = prof.root_profile;
          return (
            <div className="crop" key={crop}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="emoji">{CROP_EMOJIS[crop] || '🌱'}</span>
                <span className="pill">{rp.healthy_pct}% Healthy Roots</span>
              </div>
              <h3 style={{ margin: '10px 0 6px' }}>{crop}</h3>
              <div className="rowline">
                <span>Avg Root Depth</span>
                <b>{rp.avg_root_depth_cm} cm</b>
              </div>
              <div className="rowline">
                <span>Avg Root Dry Biomass</span>
                <b>{rp.avg_root_biomass_g} g</b>
              </div>
              <div className="rowline">
                <span>Avg Total Root Length</span>
                <b>{rp.avg_total_root_length_cm} cm</b>
              </div>
              <div className="rowline">
                <span>Avg Compatibility</span>
                <b>{rp.avg_compatibility_score} / 100</b>
              </div>
              <div style={{ marginTop: 10, fontSize: 12 }} className="sub">
                Top soils: {prof.preferred_soils.map((s) => `${s.soil_type} (${s.share_pct}%)`).join(', ')}
              </div>
              <button
                className="btn light sm"
                style={{ marginTop: 12 }}
                onClick={() => onNavigate('soil')}
              >
                Open in Soil Studio
              </button>
            </div>
          );
        })}
      </div>
      <p className="sub" style={{ marginTop: 16, fontSize: 13 }}>
        All root depth, biomass, total length, and soil affinity figures above are computed directly
        from the 10,000-record dataset.
      </p>
    </>
  );
}
