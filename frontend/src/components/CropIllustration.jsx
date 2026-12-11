import React from 'react';

/**
 * Botanical SVG artwork for all 12 crops in the RootWise AI dataset.
 * High-definition vector graphics representing realistic leaves, stems, fruits/grains,
 * and subterranean root architectures (taproot, fibrous, tuberous, nodulated).
 */

export function RealisticCropPlant({ crop, className = '', height = 160 }) {
  switch (crop) {
    case 'Maize':
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          <defs>
            <linearGradient id="maizeStalk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#84be52" />
              <stop offset="100%" stopColor="#418428" />
            </linearGradient>
            <linearGradient id="maizeCob" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          {/* Main stalk */}
          <path d="M70,180 C70,120 68,60 70,10" stroke="url(#maizeStalk)" strokeWidth="7" fill="none" strokeLinecap="round" />
          {/* Leaves */}
          <path d="M70,140 C40,130 15,145 5,160 C25,140 50,135 68,142" fill="#529b32" opacity="0.95" />
          <path d="M70,130 C100,120 125,135 135,150 C115,130 90,125 72,132" fill="#46882a" opacity="0.95" />
          <path d="M70,95 C35,80 10,95 2,110 C20,90 48,86 68,97" fill="#5ba638" />
          <path d="M70,85 C105,70 130,85 138,100 C120,80 92,76 72,87" fill="#4e932f" />
          <path d="M70,50 C45,35 25,45 18,55 C32,42 52,40 68,52" fill="#68b840" />
          <path d="M70,45 C95,30 115,40 122,50 C108,37 88,35 72,47" fill="#5ba638" />
          {/* Corn Cob on left node */}
          <g transform="translate(48, 80) rotate(-22)">
            <ellipse cx="12" cy="22" rx="7" ry="18" fill="url(#maizeCob)" stroke="#d97706" strokeWidth="0.8" />
            <path d="M8,10 C10,18 10,28 8,36 M12,8 C14,18 14,28 12,38 M16,10 C18,18 18,28 16,36" stroke="#b45309" strokeWidth="0.8" fill="none" opacity="0.6" />
            {/* Husk & Silk */}
            <path d="M5,22 C3,34 8,42 12,44 C10,36 8,28 8,20" fill="#68b840" />
            <path d="M19,22 C21,34 16,42 12,44 C14,36 16,28 16,20" fill="#529b32" />
            <path d="M10,4 C12,-2 14,-2 15,4 M11,4 C13,0 15,1 14,5" stroke="#92400e" strokeWidth="1" strokeLinecap="round" />
          </g>
          {/* Top Tassel */}
          <path d="M70,12 C62,2 58,-4 55,-10 M70,10 C70,-2 71,-8 72,-12 M70,12 C78,2 82,-4 85,-10" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'Rice':
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          <defs>
            <linearGradient id="riceStem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#84cc16" />
              <stop offset="100%" stopColor="#3f7a1f" />
            </linearGradient>
            <linearGradient id="grainGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          {/* Clumped stems */}
          <path d="M70,180 C65,120 50,60 42,20" stroke="url(#riceStem)" strokeWidth="3" fill="none" />
          <path d="M70,180 C70,110 72,55 70,15" stroke="url(#riceStem)" strokeWidth="3.2" fill="none" />
          <path d="M70,180 C75,120 90,60 98,20" stroke="url(#riceStem)" strokeWidth="3" fill="none" />
          {/* Arching blade leaves */}
          <path d="M68,140 C40,110 15,115 5,130 C20,112 45,110 66,136" fill="#4d922a" />
          <path d="M72,130 C100,100 125,105 135,120 C120,102 95,100 74,126" fill="#438224" />
          <path d="M66,90 C35,65 18,70 10,85 C22,68 45,67 64,86" fill="#5ea833" />
          <path d="M74,85 C105,60 122,65 130,80 C118,63 95,62 76,81" fill="#4d922a" />
          {/* Drooping Golden Panicles with Grains */}
          <g transform="translate(42, 20)">
            <path d="M0,0 C-10,15 -18,35 -24,52" stroke="#a16207" strokeWidth="1.5" fill="none" />
            {[-4, 4, 12, 20, 28, 36, 44].map((y, i) => (
              <ellipse key={i} cx={-8 - i * 2.2} cy={y + 8} rx="3" ry="5.5" transform={`rotate(${15 + i * 5} ${-8 - i * 2.2} ${y + 8})`} fill="url(#grainGrad)" stroke="#a16207" strokeWidth="0.5" />
            ))}
          </g>
          <g transform="translate(98, 20)">
            <path d="M0,0 C10,15 18,35 24,52" stroke="#a16207" strokeWidth="1.5" fill="none" />
            {[-4, 4, 12, 20, 28, 36, 44].map((y, i) => (
              <ellipse key={i} cx={8 + i * 2.2} cy={y + 8} rx="3" ry="5.5" transform={`rotate(${-15 - i * 5} ${8 + i * 2.2} ${y + 8})`} fill="url(#grainGrad)" stroke="#a16207" strokeWidth="0.5" />
            ))}
          </g>
          <g transform="translate(70, 15)">
            <path d="M0,0 C2,15 4,32 5,48" stroke="#a16207" strokeWidth="1.5" fill="none" />
            {[0, 8, 16, 24, 32, 40].map((y, i) => (
              <ellipse key={i} cx={3 + (i % 2 === 0 ? 3 : -3)} cy={y + 4} rx="3" ry="5.5" fill="url(#grainGrad)" stroke="#a16207" strokeWidth="0.5" />
            ))}
          </g>
        </svg>
      );

    case 'Cotton':
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          {/* Main stem & woody branches */}
          <path d="M70,180 C70,110 68,50 70,25" stroke="#5d4037" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M69,130 C45,115 32,95 24,80" stroke="#6d4c41" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M71,115 C95,100 108,80 116,65" stroke="#6d4c41" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M69,75 C50,60 40,45 35,32" stroke="#795548" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* Broad lobed leaves */}
          <path d="M28,105 C15,90 20,75 32,78 C40,80 42,98 28,105" fill="#387a32" />
          <path d="M112,90 C125,75 120,60 108,63 C100,65 98,83 112,90" fill="#306b2b" />
          <path d="M42,50 C32,38 38,26 48,28 C55,30 54,44 42,50" fill="#438e3c" />
          <path d="M98,45 C108,33 102,21 92,23 C85,25 86,39 98,45" fill="#387a32" />
          {/* Fluffy white cotton bolls with sepals */}
          {[{ x: 24, y: 76 }, { x: 116, y: 62 }, { x: 35, y: 30 }, { x: 70, y: 22 }].map((pos, idx) => (
            <g key={idx} transform={`translate(${pos.x}, ${pos.y})`}>
              {/* Sepals */}
              <path d="M-6,4 C-4,-2 0,0 -1,-8 M6,4 C4,-2 0,0 1,-8 M0,6 C0,10 -2,12 0,14" stroke="#4e342e" strokeWidth="1.5" fill="none" />
              {/* Cloud lobes */}
              <circle cx="-5" cy="-2" r="7" fill="#ffffff" stroke="#e0e0e0" strokeWidth="0.8" />
              <circle cx="5" cy="-2" r="7" fill="#ffffff" stroke="#e0e0e0" strokeWidth="0.8" />
              <circle cx="0" cy="-7" r="7.5" fill="#ffffff" stroke="#e0e0e0" strokeWidth="0.8" />
              <circle cx="0" cy="1" r="6" fill="#f8fafc" />
            </g>
          ))}
        </svg>
      );

    case 'Wheat':
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          <defs>
            <linearGradient id="wheatSpike" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <path d="M70,180 C68,120 62,60 60,15" stroke="#84a938" strokeWidth="3" fill="none" />
          <path d="M70,180 C74,115 80,60 82,15" stroke="#799c30" strokeWidth="3" fill="none" />
          {/* Slender leaves */}
          <path d="M68,135 C38,120 20,135 10,155 C25,130 50,125 66,132" fill="#5a7d23" />
          <path d="M72,125 C102,110 120,125 130,145 C115,120 90,115 74,122" fill="#4d6d1b" />
          {/* Awned Wheat Heads */}
          <g transform="translate(60, 15)">
            {[0, 8, 16, 24, 32, 40, 48].map((y, i) => (
              <g key={i}>
                <ellipse cx="-4" cy={y} rx="4" ry="6" fill="url(#wheatSpike)" stroke="#b45309" strokeWidth="0.6" transform={`rotate(-18 -4 ${y})`} />
                <ellipse cx="4" cy={y + 3} rx="4" ry="6" fill="url(#wheatSpike)" stroke="#b45309" strokeWidth="0.6" transform={`rotate(18 4 ${y + 3})`} />
                {/* Awns */}
                <line x1="-6" y1={y} x2="-18" y2={y - 12} stroke="#b45309" strokeWidth="0.8" strokeLinecap="round" />
                <line x1="6" y1={y + 3} x2="18" y2={y - 9} stroke="#b45309" strokeWidth="0.8" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </svg>
      );

    case 'Tomato':
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          <defs>
            <radialGradient id="redTomato" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ff6b6b" />
              <stop offset="60%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </radialGradient>
          </defs>
          {/* Stems */}
          <path d="M70,180 C70,120 65,70 68,30" stroke="#407730" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M68,125 C45,115 32,100 25,85" stroke="#407730" strokeWidth="3" fill="none" />
          <path d="M69,100 C92,90 108,75 118,60" stroke="#407730" strokeWidth="3" fill="none" />
          {/* Serrated Tomato foliage */}
          <path d="M28,88 C12,78 18,60 32,68 C45,75 38,94 28,88" fill="#366b27" />
          <path d="M112,65 C128,55 122,38 108,46 C95,53 102,72 112,65" fill="#2d5b20" />
          <path d="M68,32 C55,20 62,5 74,14 C84,22 78,38 68,32" fill="#468334" />
          {/* Plump ripe Tomatoes */}
          <g transform="translate(38, 115)">
            <circle cx="0" cy="0" r="14" fill="url(#redTomato)" stroke="#7f1d1d" strokeWidth="0.8" />
            <path d="M-6,-14 C-2,-11 0,-14 2,-11 M-6,-14 C-10,-12 -8,-8 -3,-10 M2,-11 C7,-8 7,-12 3,-13" stroke="#22541a" strokeWidth="1.8" fill="none" />
          </g>
          <g transform="translate(98, 92)">
            <circle cx="0" cy="0" r="16" fill="url(#redTomato)" stroke="#7f1d1d" strokeWidth="0.8" />
            <path d="M-6,-16 C-2,-12 0,-16 2,-12 M-6,-16 C-11,-14 -9,-9 -4,-11 M2,-12 C8,-9 8,-14 4,-15" stroke="#22541a" strokeWidth="2" fill="none" />
          </g>
        </svg>
      );

    case 'Sugarcane':
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          {/* Segmented bamboo-like cane */}
          {[180, 145, 110, 75, 40].map((y, i) => (
            <g key={i}>
              <line x1="68" y1={y} x2="68" y2={y - 35} stroke="#6b8e23" strokeWidth="8" strokeLinecap="square" />
              {/* Cane Ring Node */}
              <ellipse cx="68" cy={y - 35} rx="5.5" ry="2" fill="#4d6618" stroke="#374811" strokeWidth="0.8" />
            </g>
          ))}
          {/* Long arching ribbon leaves from top */}
          <path d="M68,40 C45,15 15,20 2,45 C20,25 48,22 66,38" fill="#528a20" />
          <path d="M68,35 C90,10 125,15 138,40 C120,20 92,17 70,33" fill="#437318" />
          <path d="M68,15 C50,-10 25,-12 10,5 C30,-10 52,-6 66,12" fill="#5ea024" />
          <path d="M68,10 C86,-15 115,-18 130,-2 C110,-16 88,-12 70,8" fill="#4d821d" />
        </svg>
      );

    case 'Potato':
    case 'Groundnut':
    case 'Chickpea':
    case 'Soybean':
    case 'Sorghum':
    case 'Pearl millet':
    default:
      return (
        <svg viewBox="0 0 140 180" height={height} className={className} style={{ overflow: 'visible' }}>
          <defs>
            <linearGradient id="legumeStem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7cb342" />
              <stop offset="100%" stopColor="#33691e" />
            </linearGradient>
          </defs>
          <path d="M70,180 C70,120 66,60 70,25" stroke="url(#legumeStem)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M69,135 C50,120 35,105 28,90" stroke="url(#legumeStem)" strokeWidth="2.8" fill="none" />
          <path d="M71,110 C92,95 106,80 114,65" stroke="url(#legumeStem)" strokeWidth="2.8" fill="none" />
          <path d="M70,75 C52,62 42,48 36,36" stroke="url(#legumeStem)" strokeWidth="2.4" fill="none" />
          {/* Lush trifoliate/oval foliage */}
          <ellipse cx="24" cy="85" rx="14" ry="9" transform="rotate(-25 24 85)" fill="#43a047" />
          <ellipse cx="118" cy="62" rx="14" ry="9" transform="rotate(25 118 62)" fill="#388e3c" />
          <ellipse cx="32" cy="32" rx="12" ry="8" transform="rotate(-30 32 32)" fill="#4caf50" />
          <ellipse cx="70" cy="20" rx="13" ry="9" fill="#2e7d32" />
          {/* Seed pods / grain clusters */}
          <ellipse cx="44" cy="115" rx="5" ry="11" transform="rotate(35 44 115)" fill="#c0ca33" stroke="#827717" strokeWidth="0.8" />
          <ellipse cx="96" cy="90" rx="5" ry="11" transform="rotate(-35 96 90)" fill="#aed581" stroke="#689f38" strokeWidth="0.8" />
        </svg>
      );
  }
}

/**
 * Realistic Subterranean Root System SVG for all crops.
 * Dynamically responds to root depth (cm), dry biomass (g), and soil moisture.
 */
export function RealisticRootSystem({
  crop,
  depthCm = 100,
  biomassG = 25,
  moisturePct = 50,
  className = '',
  height = 240,
}) {
  // Normalize scale factors
  const depthScale = Math.min(1.4, Math.max(0.65, depthCm / 100));
  const spreadScale = Math.min(1.35, Math.max(0.7, (biomassG / 26) * (0.8 + moisturePct / 250)));
  const rootColor = '#e2be8a';
  const rootDark = '#b38b55';
  const rootHair = '#f4dfbe';

  // Different root archetypes based on botany
  const isTaproot = ['Cotton', 'Groundnut', 'Chickpea', 'Soybean', 'Tomato'].includes(crop);
  const isTuberous = crop === 'Potato';

  if (isTuberous) {
    return (
      <svg
        viewBox="0 0 160 220"
        height={height}
        className={className}
        style={{ overflow: 'visible', transform: `scale(${spreadScale}, ${depthScale})`, transformOrigin: 'top center' }}
      >
        {/* Main central root shaft */}
        <path d="M80,0 Q80,50 82,110 T78,190" stroke={rootColor} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Branching stolons */}
        <path d="M80,30 Q55,45 35,65" stroke={rootDark} strokeWidth="2" fill="none" />
        <path d="M80,45 Q110,60 128,78" stroke={rootDark} strokeWidth="2" fill="none" />
        <path d="M81,75 Q60,95 42,125" stroke={rootDark} strokeWidth="1.8" fill="none" />
        <path d="M81,85 Q105,108 122,140" stroke={rootDark} strokeWidth="1.8" fill="none" />
        {/* Developing potato tubers */}
        <ellipse cx="32" cy="68" rx="14" ry="10" transform="rotate(-15 32 68)" fill="#c49a62" stroke="#8d6332" strokeWidth="1.2" />
        <ellipse cx="132" cy="80" rx="16" ry="11" transform="rotate(20 132 80)" fill="#b88950" stroke="#8d6332" strokeWidth="1.2" />
        <ellipse cx="40" cy="128" rx="13" ry="9" transform="rotate(10 40 128)" fill="#c49a62" stroke="#8d6332" strokeWidth="1.2" />
        <ellipse cx="124" cy="144" rx="15" ry="10" transform="rotate(-12 124 144)" fill="#b88950" stroke="#8d6332" strokeWidth="1.2" />
        {/* Fine feeder root hairs */}
        {[30, 60, 90, 120, 150, 175].map((y, i) => (
          <g key={i}>
            <line x1="80" y1={y} x2={60 - (i % 3) * 6} y2={y + 12} stroke={rootHair} strokeWidth="0.9" />
            <line x1="80" y1={y + 5} x2={100 + (i % 3) * 6} y2={y + 17} stroke={rootHair} strokeWidth="0.9" />
          </g>
        ))}
      </svg>
    );
  }

  if (isTaproot) {
    return (
      <svg
        viewBox="0 0 160 220"
        height={height}
        className={className}
        style={{ overflow: 'visible', transform: `scale(${spreadScale}, ${depthScale})`, transformOrigin: 'top center' }}
      >
        {/* Dominant Deep Primary Taproot */}
        <path d="M80,0 Q79,60 81,130 Q80,180 80,215" stroke={rootColor} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        {/* Primary laterals */}
        <path d="M80,25 Q55,40 28,60 T10,85" stroke={rootDark} strokeWidth="2.4" fill="none" />
        <path d="M80,30 Q110,48 135,70 T150,95" stroke={rootDark} strokeWidth="2.4" fill="none" />
        <path d="M80,65 Q58,82 35,110 T18,140" stroke={rootDark} strokeWidth="2" fill="none" />
        <path d="M81,72 Q105,92 128,122 T142,150" stroke={rootDark} strokeWidth="2" fill="none" />
        <path d="M80,115 Q64,135 48,165" stroke={rootDark} strokeWidth="1.6" fill="none" />
        <path d="M81,120 Q98,140 115,170" stroke={rootDark} strokeWidth="1.6" fill="none" />
        {/* Secondary root hair branchlets */}
        {[20, 45, 70, 95, 120, 145, 170, 195].map((y, i) => (
          <g key={i}>
            <line x1="80" y1={y} x2={65 - (i % 4) * 8} y2={y + 10} stroke={rootHair} strokeWidth="1" />
            <line x1="80" y1={y + 6} x2={95 + (i % 4) * 8} y2={y + 16} stroke={rootHair} strokeWidth="1" />
          </g>
        ))}
        {/* Nitrogen-fixing nodules on legumes (Chickpea, Groundnut, Soybean) */}
        {['Chickpea', 'Groundnut', 'Soybean'].includes(crop) && (
          <g fill="#ffe0b2" stroke="#d7ccc8" strokeWidth="0.8">
            <circle cx="68" cy="38" r="3" />
            <circle cx="92" cy="42" r="2.8" />
            <circle cx="58" cy="74" r="3.2" />
            <circle cx="102" cy="80" r="2.7" />
            <circle cx="50" cy="112" r="3" />
            <circle cx="110" cy="122" r="2.9" />
          </g>
        )}
      </svg>
    );
  }

  // Dense Fibrous Root System (Maize, Rice, Sugarcane, Wheat, Sorghum, Pearl millet)
  return (
    <svg
      viewBox="0 0 160 220"
      height={height}
      className={className}
      style={{ overflow: 'visible', transform: `scale(${spreadScale}, ${depthScale})`, transformOrigin: 'top center' }}
    >
      {/* Central multi-strand fibrous cluster */}
      <path d="M80,0 Q82,50 80,120 Q78,175 80,210" stroke={rootColor} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M78,0 Q68,45 60,110 Q56,165 52,205" stroke={rootColor} strokeWidth="2.6" fill="none" />
      <path d="M82,0 Q92,45 100,110 Q104,165 108,205" stroke={rootColor} strokeWidth="2.6" fill="none" />
      <path d="M76,0 Q50,40 38,95 Q30,150 24,195" stroke={rootDark} strokeWidth="2.2" fill="none" />
      <path d="M84,0 Q110,40 122,95 Q130,150 136,195" stroke={rootDark} strokeWidth="2.2" fill="none" />
      <path d="M74,0 Q35,35 18,80 T6,140" stroke={rootDark} strokeWidth="1.8" fill="none" />
      <path d="M86,0 Q125,35 142,80 T154,140" stroke={rootDark} strokeWidth="1.8" fill="none" />
      {/* Fine lateral mesh network */}
      {[25, 50, 75, 100, 125, 150, 175, 195].map((y, i) => (
        <g key={i}>
          <line x1="60" y1={y} x2={42 - (i % 3) * 6} y2={y + 14} stroke={rootHair} strokeWidth="1" />
          <line x1="100" y1={y} x2={118 + (i % 3) * 6} y2={y + 14} stroke={rootHair} strokeWidth="1" />
          <line x1="80" y1={y + 8} x2={68} y2={y + 18} stroke={rootHair} strokeWidth="0.9" />
          <line x1="80" y1={y + 8} x2={92} y2={y + 18} stroke={rootHair} strokeWidth="0.9" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Photorealistic / Enterprise Botanical Soil-Root Cross-Section Hero Art
 * Replaces the cartoon emoji and slash characters on the Landing Page.
 */
export function EnterpriseHeroArtwork() {
  return (
    <div
      style={{
        width: '100%',
        minHeight: 380,
        borderRadius: 24,
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #bfe2ee 0%, #eef6ec 42%, #5a422d 43%, #382619 100%)',
        boxShadow: '0 20px 45px rgba(21, 102, 65, 0.16)',
        border: '1px solid #c2dbcd',
      }}
    >
      {/* Soft Ambient Sun */}
      <div
        style={{
          position: 'absolute',
          right: '12%',
          top: '8%',
          width: 82,
          height: 82,
          borderRadius: '50%',
          background: 'radial-gradient(circle, #fef08a 0%, #fde047 50%, rgba(253, 224, 71, 0) 75%)',
          boxShadow: '0 0 50px rgba(254, 240, 138, 0.75)',
        }}
      />

      {/* Atmospheric clouds */}
      <svg
        style={{ position: 'absolute', top: '10%', left: '8%', opacity: 0.65 }}
        width="110"
        height="35"
        viewBox="0 0 110 35"
      >
        <path d="M10,25 Q15,10 30,15 Q45,2 65,12 Q80,5 95,18 Q105,20 102,28 Z" fill="#ffffff" />
      </svg>

      {/* Horizon Field Line */}
      <div
        style={{
          position: 'absolute',
          top: '36%',
          left: 0,
          right: 0,
          height: 28,
          background: 'linear-gradient(180deg, #7cb342 0%, #558b2f 100%)',
          borderTop: '1px solid #aed581',
        }}
      />

      {/* Above-ground healthy botanical crop */}
      <div
        style={{
          position: 'absolute',
          top: '11%',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 3,
        }}
      >
        <RealisticCropPlant crop="Maize" height={135} />
      </div>

      {/* Soil Surface Interface Grass Turf */}
      <div
        style={{
          position: 'absolute',
          top: '42.4%',
          left: 0,
          right: 0,
          height: 8,
          background: '#416d19',
          borderBottom: '2px solid #2b4c0e',
          zIndex: 2,
        }}
      />

      {/* Soil Strata Texture Lines */}
      <div
        style={{
          position: 'absolute',
          top: '44%',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundImage:
            'radial-gradient(#4a3523 1px, transparent 1px), radial-gradient(#2d1e13 1px, transparent 1px)',
          backgroundSize: '16px 16px',
          backgroundPosition: '0 0, 8px 8px',
          opacity: 0.4,
        }}
      />

      {/* Deep Subterranean Root System */}
      <div
        style={{
          position: 'absolute',
          top: '43%',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 3,
        }}
      >
        <RealisticRootSystem crop="Maize" depthCm={115} biomassG={30} moisturePct={60} height={205} />
      </div>

      {/* Agronomic Technical Overlay Pills */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          zIndex: 5,
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(8px)',
          borderRadius: 10,
          padding: '6px 12px',
          fontSize: 12,
          fontWeight: 700,
          color: '#156641',
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          border: '1px solid #d5eadc',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e' }} />
        LIVE SOIL-ROOT COMPATIBILITY SIMULATION
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: 16,
          right: 16,
          zIndex: 5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: '#f8fafc',
          fontSize: 11.5,
          fontWeight: 600,
          textShadow: '0 1px 3px rgba(0,0,0,0.6)',
        }}
      >
        <span>Topsoil Layer (pH 6.5 · Loamy)</span>
        <span>Subterranean Root Depth: 112 cm · 88.9/100 Compat</span>
      </div>
    </div>
  );
}
