/* ══════════════════════════════════════════════
   SAND BATTERY EXPLORER — app.js
   All interactive tools, charts, and animations
   ══════════════════════════════════════════════ */

'use strict';

// ──────────────────────────────────────────────────────────────────
//  CONSTANTS & PHYSICS
// ──────────────────────────────────────────────────────────────────
const MEDIA = {
  sand:      { density: 1600, cp: 0.8,  k: 0.3,  name: 'Silica Sand',     color: '#e8d5a3' },
  soapstone: { density: 2700, cp: 0.98, k: 2.1,  name: 'Crushed Soapstone', color: '#9e9e9e' },
  ceramic:   { density: 2000, cp: 1.05, k: 1.5,  name: 'Ceramic Beads',   color: '#5c8fa3' },
};
// Retention-model calibration constants.
// Derived from the two report anchors (both soapstone):
//   6×14 m → 90 days (3 mo)  and  14×14 m → 365 days (12 mo).
// t50(days) = RET_C · (V/A)^RET_P · (ρ·cp / k)
const RET_P = 3.807;        // power on volume-to-surface ratio
const RET_C = 0.011505;     // calibration constant, fits both report anchors

const FUEL_EF = { gas: 0.202, coal: 0.341, oil: 0.265 }; // tCO2/MWh
const FUEL_NAMES = { gas: 'Natural Gas', coal: 'Coal', oil: 'Fuel Oil' };
const AMBIENT = 20;   // °C ambient reference
const RHO_GAS = 0.202; // tCO2e per MWh natural gas
const CHART_DEFAULTS = {
  color: {
    amber: '#f0a500', amberA: 'rgba(240,165,0,0.15)',
    teal:  '#4caf88', tealA:  'rgba(76,175,136,0.15)',
    sand:  '#e8d5a3', sandA:  'rgba(232,213,163,0.15)',
    red:   '#e05252', redA:   'rgba(224,82,82,0.15)',
    grid:  'rgba(255,255,255,0.06)',
    text:  '#a8a4b8',
  }
};

// ──────────────────────────────────────────────────────────────────
//  HERO CANVAS ANIMATION — rising heat particles
// ──────────────────────────────────────────────────────────────────
(function initHeroCanvas() {
  const canvas = document.getElementById('sandCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Spawn particles
  for (let i = 0; i < 80; i++) {
    particles.push({
      x: Math.random() * 1200,
      y: Math.random() * 900,
      r: 0.5 + Math.random() * 2.5,
      speed: 0.15 + Math.random() * 0.5,
      drift: (Math.random() - 0.5) * 0.3,
      alpha: 0.08 + Math.random() * 0.35,
      hue: 30 + Math.random() * 40,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Radial gradient bg overlay
    const grad = ctx.createRadialGradient(W*0.5, H*0.6, 0, W*0.5, H*0.6, H*0.9);
    grad.addColorStop(0, 'rgba(240,165,0,0.04)');
    grad.addColorStop(1, 'rgba(13,13,26,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x % W, p.y % H, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 80%, 60%, ${p.alpha})`;
      ctx.fill();

      // Subtle glow for larger particles
      if (p.r > 1.8) {
        ctx.beginPath();
        ctx.arc(p.x % W, p.y % H, p.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 70%, 50%, ${p.alpha * 0.15})`;
        ctx.fill();
      }

      p.y -= p.speed;
      p.x += p.drift;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
    });

    requestAnimationFrame(draw);
  }
  draw();
})();

// ──────────────────────────────────────────────────────────────────
//  NAVBAR MOBILE TOGGLE
// ──────────────────────────────────────────────────────────────────
(function initNav() {
  const toggle = document.getElementById('navToggle');
  const menu   = document.getElementById('mobileMenu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => menu.classList.toggle('open'));

  document.querySelectorAll('.mob-link').forEach(a => {
    a.addEventListener('click', () => menu.classList.remove('open'));
  });
})();

// ──────────────────────────────────────────────────────────────────
//  CHART FACTORY — consistent styling
// ──────────────────────────────────────────────────────────────────
function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: { labels: { color: CHART_DEFAULTS.color.text, font: { family: "'Segoe UI', sans-serif", size: 11 }, boxWidth: 12 } },
      tooltip: {
        backgroundColor: '#13131f', borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1, titleColor: '#f0ede4', bodyColor: '#a8a4b8',
        padding: 10,
      },
    },
    scales: {
      x: { grid: { color: CHART_DEFAULTS.color.grid }, ticks: { color: CHART_DEFAULTS.color.text, font: { size: 10 } } },
      y: { grid: { color: CHART_DEFAULTS.color.grid }, ticks: { color: CHART_DEFAULTS.color.text, font: { size: 10 } } },
    },
  };
}

// ──────────────────────────────────────────────────────────────────
//  1. THERMAL RETENTION CALCULATOR
// ──────────────────────────────────────────────────────────────────
(function initRetentionCalc() {
  let medium = 'soapstone';
  let retChart = null;

  const sliders = {
    height:  document.getElementById('siloHeight'),
    diam:    document.getElementById('siloDiam'),
    temp:    document.getElementById('chargeTemp'),
  };
  const displays = {
    height: document.getElementById('siloHeightVal'),
    diam:   document.getElementById('siloDiamVal'),
    temp:   document.getElementById('chargeTempVal'),
  };
  const results = {
    volume:    document.getElementById('resVolume'),
    mass:      document.getElementById('resMass'),
    energy:    document.getElementById('resEnergy'),
    retention: document.getElementById('resRetention'),
    co2:       document.getElementById('resCO2'),
  };

  if (!sliders.height) return;

  // Init chart
  const ctx = document.getElementById('retentionChart').getContext('2d');
  retChart = new Chart(ctx, {
    type: 'line',
    data: { labels: [], datasets: [{
      label: 'Stored Energy (%)',
      data: [], fill: true,
      borderColor: CHART_DEFAULTS.color.amber,
      backgroundColor: CHART_DEFAULTS.color.amberA,
      borderWidth: 2, tension: 0.4, pointRadius: 0,
    },{
      label: '50% Threshold',
      data: [], fill: false,
      borderColor: CHART_DEFAULTS.color.teal,
      borderWidth: 1.5, borderDash: [5,4], pointRadius: 0,
    }]},
    options: { ...chartDefaults(), scales: { ...chartDefaults().scales,
      x: { ...chartDefaults().scales.x,
           title: { display: true, text: 'Time (months)', color: CHART_DEFAULTS.color.text, font: { size: 11 } } },
      y: { ...chartDefaults().scales.y, min: 0, max: 100,
           ticks: { ...chartDefaults().scales.y.ticks, callback: v => v + '%' } }
    }},
  });

  // Segmented medium selector
  document.querySelectorAll('#mediumSeg .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#mediumSeg .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      medium = btn.dataset.medium;
      update();
    });
  });

  // Slider → live display
  Object.entries(sliders).forEach(([key, el]) => {
    el.addEventListener('input', () => {
      if (key === 'height') displays.height.textContent = el.value + ' m';
      if (key === 'diam')   displays.diam.textContent   = el.value + ' m';
      if (key === 'temp')   displays.temp.textContent   = el.value + '°C';
      updateSliderFill(el);
      update();
    });
    updateSliderFill(el);
  });

  function update() {
    const h     = parseFloat(sliders.height.value);
    const d     = parseFloat(sliders.diam.value);
    const Tmax  = parseFloat(sliders.temp.value);
    const med   = MEDIA[medium];

    const r       = d / 2;
    const vol     = Math.PI * r * r * h;       // m³
    const mass    = vol * med.density;         // kg
    const dT      = Tmax - AMBIENT;
    const energyJ = mass * med.cp * 1000 * dT; // J  (cp in kJ/kg·K)
    const energyMWh = energyJ / 3.6e9;         // MWh

    // ── Retention model (calibrated to report benchmarks) ──────────────
    // The report establishes two anchor points, both crushed soapstone:
    //   • 6 m × 14 m silo  → ~3 months to lose 50% of stored energy
    //   • 14 m tall silo   → 12+ months
    // Larger vessels retain longer because volume scales with r³ while the
    // heat-loss surface scales with r². We model this with the
    // volume-to-surface ratio (V/A, units of metres) raised to a power that
    // is calibrated so both anchors are reproduced exactly.
    const surfaceArea = 2 * Math.PI * r * r + 2 * Math.PI * r * h;
    const va          = vol / surfaceArea;     // metres — bigger silo = bigger V/A
    // Medium factor: thermal mass per unit conductivity (insulating capacity)
    const medFactor   = (med.density * med.cp) / med.k;

    let t50days   = RET_C * Math.pow(va, RET_P) * medFactor;
    let t50months = t50days / 30;
    // Cap extreme slider combinations to a physically sane display ceiling (5 yr)
    if (t50months > 60) { t50months = 60; t50days = 1800; }

    // CO2e: assume displaces natural gas at 0.202 tCO2/MWh
    const co2Saved = energyMWh * 0.202 * 0.8; // 80% displacement

    results.volume.textContent    = vol.toFixed(0)   + ' m³';
    results.mass.textContent      = (mass/1000).toFixed(0) + ' tonnes';
    results.energy.textContent    = energyMWh > 1000 ? (energyMWh/1000).toFixed(1)+' GWh' : energyMWh.toFixed(0)+' MWh';
    results.retention.textContent = t50months < 1
        ? Math.round(t50months * 30) + ' days'
        : t50months.toFixed(1) + ' months';
    results.co2.textContent       = co2Saved.toFixed(0) + ' t CO₂e/yr';

    // ── Build decay curve — x-axis in MONTHS ──────────────────────────
    // Show enough range to see the curve cross the 50% line, then a bit beyond.
    const maxMonths = Math.max(6, Math.ceil(t50months * 2.5));
    const points    = 60;
    const stepMo    = maxMonths / points;
    const labels = [], vals = [], thresh = [];
    for (let i = 0; i <= points; i++) {
      const month = i * stepMo;
      labels.push(month.toFixed(month < 2 ? 1 : 0));
      const decay = 100 * Math.exp(-Math.log(2) * (month * 30) / t50days);
      vals.push(Math.max(0, decay).toFixed(1));
      thresh.push(50);
    }
    retChart.data.labels             = labels;
    retChart.data.datasets[0].data   = vals;
    retChart.data.datasets[1].data   = thresh;
    retChart.data.datasets[0].label  = `Stored Energy — ${med.name} (%)`;
    retChart.update('none');
  }

  update();
})();

// ──────────────────────────────────────────────────────────────────
//  2. EMISSIONS DASHBOARD
// ──────────────────────────────────────────────────────────────────
(function initEmissions() {
  let scale = 'district', fuel = 'gas';
  let emiChart = null;

  const demandSlider  = document.getElementById('heatDemand');
  const displaceSlider= document.getElementById('displaceRate');
  const demandDisplay = document.getElementById('heatDemandVal');
  const displaceDisp  = document.getElementById('displaceRateVal');

  if (!demandSlider) return;

  const ctx = document.getElementById('emissionsChart').getContext('2d');
  emiChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Before Sand Battery', 'After Sand Battery'],
      datasets: [{
        label: 'CO₂e Emissions (tonnes/yr)',
        data: [0, 0],
        backgroundColor: [CHART_DEFAULTS.color.red, CHART_DEFAULTS.color.teal],
        borderRadius: 8, borderSkipped: false,
      }]
    },
    options: { ...chartDefaults(),
      plugins: { ...chartDefaults().plugins, legend: { display: false } },
      scales: { ...chartDefaults().scales,
        y: { ...chartDefaults().scales.y, ticks: { ...chartDefaults().scales.y.ticks,
               callback: v => v >= 1000 ? (v/1000).toFixed(0)+'k t' : v+' t' } }
      }
    },
  });

  document.querySelectorAll('#scaleSeg .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#scaleSeg .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); scale = btn.dataset.scale; update();
    });
  });
  document.querySelectorAll('#fuelSeg .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#fuelSeg .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); fuel = btn.dataset.fuel; update();
    });
  });

  [demandSlider, displaceSlider].forEach(el => {
    el.addEventListener('input', () => {
      demandDisplay.textContent  = demandSlider.value + ' GWh/yr';
      displaceDisp.textContent   = displaceSlider.value + '%';
      updateSliderFill(el);
      update();
    });
    updateSliderFill(el);
  });

  function update() {
    const demand   = parseFloat(demandSlider.value);
    const displace = parseFloat(displaceSlider.value) / 100;
    const ef       = FUEL_EF[fuel];
    const scaleM   = scale === 'district' ? 1 : scale === 'city' ? 12 : 80;

    const totalDemand  = demand * scaleM;
    const co2Before    = totalDemand * ef * 1000;  // tonnes
    const co2After     = co2Before * (1 - displace);
    const co2Saved     = co2Before - co2After;
    const gasSaved     = totalDemand * displace;

    // EU 2030 forest carbon target: ~100 Mt per year commercial deployment
    const euPct = (co2Saved / 100e6 * 100).toFixed(3);

    document.getElementById('emiCO2').textContent = formatNum(Math.round(co2Saved));
    document.getElementById('emiGas').textContent = formatNum(Math.round(gasSaved)) + ' GWh';
    document.getElementById('emiPct').textContent = euPct + '%';

    emiChart.data.datasets[0].data = [Math.round(co2Before), Math.round(co2After)];
    emiChart.data.datasets[0].label = `CO₂e from ${FUEL_NAMES[fuel]} (tonnes/yr)`;
    emiChart.update('none');
  }
  update();
})();

// ──────────────────────────────────────────────────────────────────
//  3. P2H2P EFFICIENCY EXPLORER
// ──────────────────────────────────────────────────────────────────
(function initP2H2P() {
  let chp = true;
  let p2Chart = null;

  const tempSlider = document.getElementById('p2h2pTemp');
  const capSlider  = document.getElementById('p2h2pCap');
  const tempDisp   = document.getElementById('p2h2pTempVal');
  const capDisp    = document.getElementById('p2h2pCapVal');

  if (!tempSlider) return;

  const ctx = document.getElementById('p2h2pChart').getContext('2d');
  const tempRange = [];
  for (let t = 400; t <= 1000; t += 20) tempRange.push(t);

  p2Chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: tempRange.map(t => t+'°C'),
      datasets: [
        { label: 'Electrical Efficiency (%)', data: [], fill: true,
          borderColor: CHART_DEFAULTS.color.amber, backgroundColor: CHART_DEFAULTS.color.amberA,
          borderWidth: 2, tension: 0.4, pointRadius: 0 },
        { label: 'CHP Total Efficiency (%)', data: [], fill: true,
          borderColor: CHART_DEFAULTS.color.teal, backgroundColor: CHART_DEFAULTS.color.tealA,
          borderWidth: 2, tension: 0.4, pointRadius: 0 },
        { label: 'Current Operating Point', data: null,
          type: 'scatter', pointRadius: 7, pointBackgroundColor: '#fff',
          pointBorderColor: CHART_DEFAULTS.color.amber, pointBorderWidth: 2 },
      ]
    },
    options: { ...chartDefaults(), scales: { ...chartDefaults().scales,
      y: { ...chartDefaults().scales.y, min: 0, max: 100,
           ticks: { ...chartDefaults().scales.y.ticks, callback: v => v+'%' } }
    }},
  });

  document.querySelectorAll('#chpSeg .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#chpSeg .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); chp = btn.dataset.chp === 'yes'; update();
    });
  });

  [tempSlider, capSlider].forEach(el => {
    el.addEventListener('input', () => {
      tempDisp.textContent = tempSlider.value + '°C';
      capDisp.textContent  = capSlider.value + ' MW';
      updateSliderFill(el);
      update();
    });
    updateSliderFill(el);
  });

  function elecEff(T) {
    // Carnot-based approximation: peaks ~35% at T=1000°C, ~18% at T=400°C
    const Tc = AMBIENT + 273.15;
    const Th = T + 273.15;
    const carnot = (1 - Tc / Th) * 100;
    return Math.min(35, carnot * 0.55); // real-world penalty
  }
  function chpEff(T) {
    // CHP plateaus near 90% above 700°C
    return Math.min(90, 50 + (T - 400) * 0.067);
  }

  function update() {
    const T   = parseFloat(tempSlider.value);
    const cap = parseFloat(capSlider.value);

    const eEff = elecEff(T);
    const cEff = chp ? chpEff(T) : eEff;

    const elecOut = cap * (eEff / 100);
    const heatOut = chp ? cap * ((cEff - eEff) / 100) : 0;

    // Update gauges
    setGauge('elecGaugePath', eEff, 100);
    setGauge('chpGaugePath', cEff, 100);
    document.getElementById('elecEffVal').textContent = eEff.toFixed(1) + '%';
    document.getElementById('chpEffVal').textContent  = cEff.toFixed(1) + '%';

    // Results
    document.getElementById('p2h2pElecOut').textContent = elecOut.toFixed(1) + ' MW';
    document.getElementById('p2h2pHeatOut').textContent = chp ? heatOut.toFixed(1) + ' MW' : 'Disabled';
    const homes = Math.round(elecOut * 1000 / 3.5); // ~3.5 kW avg Finnish home
    document.getElementById('p2h2pHomes').textContent = formatNum(homes) + ' homes';

    // Chart curves
    p2Chart.data.datasets[0].data = tempRange.map(t => elecEff(t).toFixed(1));
    p2Chart.data.datasets[1].data = chp ? tempRange.map(t => chpEff(t).toFixed(1)) : tempRange.map(() => null);

    // Current point
    const idx = tempRange.findIndex(t => t >= T);
    p2Chart.data.datasets[2].data = [{ x: idx, y: eEff.toFixed(1) }];
    p2Chart.options.scales.x = {
      ...chartDefaults().scales.x,
      ticks: { ...chartDefaults().scales.x.ticks,
        callback: (val) => tempRange[val] ? tempRange[val]+'°C' : '' }
    };
    p2Chart.update('none');
  }
  update();
})();

// ──────────────────────────────────────────────────────────────────
//  4. FOOD PROCESSING ROI CALCULATOR
// ──────────────────────────────────────────────────────────────────
(function initFoodCalc() {
  let foodChart = null;

  const steamSlider = document.getElementById('foodSteam');
  const capSlider   = document.getElementById('foodBatCap');
  const gasSlider   = document.getElementById('gasPrice');
  const elecSlider  = document.getElementById('elecPrice');

  if (!steamSlider) return;

  const ctx = document.getElementById('foodChart').getContext('2d');
  foodChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Gas cost (remaining)', 'Sand Battery cost', 'Savings vs. 100% gas'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: [CHART_DEFAULTS.color.red, CHART_DEFAULTS.color.amber, CHART_DEFAULTS.color.teal],
        borderWidth: 0, hoverOffset: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true, cutout: '65%',
      plugins: {
        legend: { labels: { color: CHART_DEFAULTS.color.text, font: { size: 11 } } },
        tooltip: { ...chartDefaults().plugins.tooltip,
          callbacks: { label: item => ' €' + formatNum(Math.round(item.raw)) } }
      }
    },
  });

  [steamSlider, capSlider, gasSlider, elecSlider].forEach(el => {
    el.addEventListener('input', () => {
      document.getElementById('foodSteamVal').textContent  = steamSlider.value + ' GWh/yr';
      document.getElementById('foodBatCapVal').textContent = capSlider.value   + ' MW';
      document.getElementById('gasPriceVal').textContent   = '€' + gasSlider.value + '/MWh';
      document.getElementById('elecPriceVal').textContent  = '€' + elecSlider.value + '/MWh';
      updateSliderFill(el);
      update();
    });
    updateSliderFill(el);
  });

  function update() {
    const steam    = parseFloat(steamSlider.value);   // GWh/yr
    const batCap   = parseFloat(capSlider.value);     // MW
    const gasPrice = parseFloat(gasSlider.value);     // €/MWh
    const elecP    = parseFloat(elecSlider.value);    // €/MWh

    // Battery annual output: cap (MW) × 8,000 hrs/yr (assume 91% utilisation)
    const batOutput = Math.min(steam, batCap * 8000 / 1000); // GWh/yr
    const displace  = batOutput / steam; // fraction displaced

    const gasRemaining = steam * (1 - displace);
    const batEnergyCost = batOutput * elecP;       // electricity cost €
    const gasCostRemain = gasRemaining * gasPrice;  // remaining gas €
    const gasCostBase   = steam * gasPrice;         // baseline all-gas
    const totalAfter    = gasCostRemain + batEnergyCost;
    const saving        = gasCostBase - totalAfter;

    // CO2
    const co2Saved = batOutput * RHO_GAS * 1000; // tonnes

    // Payback: rough capex ~1,200 €/kW installed
    const capex    = batCap * 1000 * 1200; // €
    const payback  = saving > 0 ? capex / saving : Infinity;

    document.getElementById('foodDisplace').textContent = (displace * 100).toFixed(0) + '% · ' + batOutput.toFixed(0) + ' GWh';
    document.getElementById('foodSaving').textContent   = '€' + formatNum(Math.round(saving)) + '/yr';
    document.getElementById('foodPayback').textContent  = payback < 30 ? payback.toFixed(1) + ' years' : '> 30 years';
    document.getElementById('foodCO2').textContent      = formatNum(Math.round(co2Saved));

    foodChart.data.datasets[0].data = [
      Math.max(0, Math.round(gasCostRemain)),
      Math.max(0, Math.round(batEnergyCost)),
      Math.max(0, Math.round(saving)),
    ];
    foodChart.update('none');
  }
  update();
})();

// ──────────────────────────────────────────────────────────────────
//  UTILITIES
// ──────────────────────────────────────────────────────────────────
function updateSliderFill(el) {
  const min = parseFloat(el.min), max = parseFloat(el.max), val = parseFloat(el.value);
  const pct = ((val - min) / (max - min)) * 100;
  el.style.background = `linear-gradient(to right, var(--amber) ${pct}%, var(--surface-hi) ${pct}%)`;
}

function setGauge(id, val, max) {
  const path = document.getElementById(id);
  if (!path) return;
  const total = 173; // arc circumference for 180° arc at r=55
  const fill  = total * (val / max);
  path.style.strokeDashoffset = (total - fill).toFixed(2);
}

function formatNum(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return n.toLocaleString('en-GB');
  return n.toString();
}
