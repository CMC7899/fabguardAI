import { Hono } from 'hono'
import { serveStatic } from 'hono/cloudflare-workers'
import {
  tools, alerts, healthTrend, sensorData,
  toolMetrics, explainFeatures, processOutputData,
} from './data'

const app = new Hono()

app.use('/static/*', serveStatic({ root: './' }))

// ── API routes ─────────────────────────────────────────────────────────────────
app.get('/api/fleet', (c) => {
  const summary = {
    total: tools.length,
    healthy: tools.filter(t => t.status === 'NORMAL').length,
    degrading: tools.filter(t => t.status === 'DEGRADING').length,
    critical: tools.filter(t => t.status === 'CRITICAL').length,
  }
  return c.json({ tools, alerts, healthTrend, summary })
})

app.get('/api/tool/:id', (c) => {
  const id = c.req.param('id')
  const tool = tools.find(t => t.id === id)
  if (!tool) return c.json({ error: 'Tool not found' }, 404)
  return c.json({
    tool,
    metrics: toolMetrics[id],
    sensors: sensorData[id] ?? [],
    features: explainFeatures[id] ?? [],
    processOutput: processOutputData[id] ?? [],
  })
})

// ── Main HTML shell ────────────────────────────────────────────────────────────
app.get('*', (c) => {
  return c.html(html)
})

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>FabGuardAI — Predictive Maintenance</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css"/>
  <style>
    :root {
      --bg: #0b0f1a;
      --card: #111827;
      --card2: #161d2e;
      --border: #1f2d45;
      --cyan: #00d4ff;
      --green: #22c55e;
      --amber: #f59e0b;
      --red: #ef4444;
      --purple: #a855f7;
      --text: #e2e8f0;
      --muted: #64748b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--text); font-family: 'Inter', 'Segoe UI', sans-serif; min-height: 100vh; }

    /* ── scrollbar ── */
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: var(--card); }
    ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

    /* ── header ── */
    #header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 24px; height: 52px;
      background: linear-gradient(90deg, #0d1422 0%, #111827 100%);
      border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 100;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-logo { width: 30px; height: 30px; background: linear-gradient(135deg,var(--cyan),#0066cc);
      border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 14px; }
    .brand-text { font-size: 15px; font-weight: 700; letter-spacing: 0.02em; }
    .brand-text span { color: var(--cyan); }
    .brand-sub { font-size: 9px; color: var(--muted); letter-spacing: 0.15em; text-transform: uppercase; margin-top: 1px; }
    .live-badge { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--green); }
    .live-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); box-shadow: 0 0 8px var(--green); animation: pulse 2s infinite; }
    @keyframes pulse { 0%,100%{opacity:1}50%{opacity:.4} }
    .notif-badge { position: relative; display: flex; align-items: center; justify-content: center;
      width: 28px; height: 28px; }
    .notif-badge .count { position: absolute; top: -2px; right: -2px; background: var(--red);
      border-radius: 50%; width: 16px; height: 16px; font-size: 10px; display: flex; align-items: center; justify-content: center; font-weight: 700; }

    /* ── breadcrumb ── */
    #breadcrumb { padding: 10px 24px 0; font-size: 12px; color: var(--muted); display: none; }
    #breadcrumb a { color: var(--cyan); cursor: pointer; text-decoration: none; }
    #breadcrumb a:hover { text-decoration: underline; }
    #breadcrumb .sep { margin: 0 6px; }

    /* ── main layout ── */
    #app { padding: 16px 24px 40px; max-width: 1400px; margin: 0 auto; }

    /* ── KPI row ── */
    .kpi-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 16px; }
    .kpi-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 16px 20px; display: flex; align-items: center; gap: 14px; }
    .kpi-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center;
      justify-content: center; font-size: 17px; flex-shrink: 0; }
    .kpi-label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
    .kpi-value { font-size: 32px; font-weight: 800; line-height: 1; margin-top: 2px; }

    /* ── section card ── */
    .section-card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 20px; margin-bottom: 16px; }
    .section-title { font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .section-sub { font-size: 11px; color: var(--muted); margin-bottom: 14px; }

    /* ── equipment grid ── */
    .equip-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }
    .tool-card { background: var(--card2); border: 1px solid var(--border); border-radius: 12px;
      padding: 14px 16px; cursor: pointer; transition: transform .15s, border-color .15s, box-shadow .15s; }
    .tool-card:hover { transform: translateY(-2px); border-color: var(--cyan); box-shadow: 0 0 14px rgba(0,212,255,.15); }
    .tool-card.critical { border-color: var(--red); box-shadow: 0 0 14px rgba(239,68,68,.2); }
    .tool-card.degrading { border-color: var(--amber); }
    .tool-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .tool-name { font-size: 14px; font-weight: 700; }
    .tool-type { font-size: 11px; color: var(--muted); margin-top: 1px; }
    .status-pill { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 20px;
      letter-spacing: 0.05em; white-space: nowrap; }
    .status-pill.NORMAL   { background: rgba(34,197,94,.15); color: var(--green); border: 1px solid rgba(34,197,94,.3); }
    .status-pill.DEGRADING{ background: rgba(245,158,11,.15); color: var(--amber); border: 1px solid rgba(245,158,11,.3); }
    .status-pill.CRITICAL { background: rgba(239,68,68,.15);  color: var(--red);   border: 1px solid rgba(239,68,68,.4); }
    .tool-gauge-row { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
    .gauge-wrap { position: relative; width: 64px; height: 64px; flex-shrink: 0; }
    .gauge-wrap canvas { width: 64px !important; height: 64px !important; }
    .gauge-label { position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; pointer-events: none; }
    .gauge-val { font-size: 17px; font-weight: 800; line-height: 1; }
    .gauge-sub { font-size: 8px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }
    .tool-footer { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted);
      border-top: 1px solid var(--border); padding-top: 8px; margin-top: 4px; }

    /* ── bottom two-col ── */
    .bottom-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

    /* ── alerts ── */
    .alert-list { max-height: 260px; overflow-y: auto; }
    .alert-item { display: flex; gap: 10px; padding: 9px 10px; border-radius: 8px;
      margin-bottom: 6px; border: 1px solid transparent; }
    .alert-item.critical { background: rgba(239,68,68,.08); border-color: rgba(239,68,68,.25); }
    .alert-item.warning  { background: rgba(245,158,11,.08); border-color: rgba(245,158,11,.2); }
    .alert-item.info     { background: rgba(100,116,139,.08); border-color: rgba(100,116,139,.2); }
    .alert-icon { font-size: 13px; margin-top: 1px; flex-shrink: 0; }
    .alert-icon.critical { color: var(--red); }
    .alert-icon.warning  { color: var(--amber); }
    .alert-icon.info     { color: var(--muted); }
    .alert-tool { font-size: 11px; font-weight: 700; color: var(--cyan); }
    .alert-msg  { font-size: 11px; color: var(--text); margin-top: 1px; }
    .alert-time { font-size: 10px; color: var(--muted); margin-top: 2px; }
    .unack-badge { background: rgba(239,68,68,.2); color: var(--red); border-radius: 4px;
      font-size: 10px; padding: 1px 6px; font-weight: 600; }

    /* ── trend chart area ── */
    .trend-chart-wrap { position: relative; height: 220px; }

    /* ── DETAIL PAGE ── */
    #detail-page { display: none; }
    .detail-header-card { background: var(--card); border: 1px solid var(--border); border-radius: 14px;
      padding: 18px 20px; margin-bottom: 14px; display: flex; align-items: center; gap: 20px; }
    .detail-gauge-wrap { position: relative; width: 80px; height: 80px; flex-shrink: 0; }
    .detail-gauge-wrap canvas { width: 80px !important; height: 80px !important; }
    .detail-gauge-label { position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; pointer-events: none; }
    .detail-gauge-val { font-size: 22px; font-weight: 900; line-height: 1; }
    .detail-gauge-sub { font-size: 9px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }
    .detail-title { font-size: 22px; font-weight: 900; display: flex; align-items: center; gap: 10px; }
    .detail-sub   { font-size: 12px; color: var(--muted); margin-top: 3px; }
    .metrics-row  { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; margin-bottom: 14px; }
    .metric-card  { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; }
    .metric-label { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; }
    .metric-value { font-size: 22px; font-weight: 800; }
    .metric-unit  { font-size: 11px; color: var(--muted); margin-left: 3px; }
    .metric-note  { font-size: 11px; margin-top: 4px; display: flex; align-items: center; gap: 4px; }
    .metric-note.up   { color: var(--red); }
    .metric-note.down { color: var(--green); }
    .metric-note.warn { color: var(--amber); }

    /* tabs */
    .tab-row { display: flex; gap: 4px; background: var(--card2); border: 1px solid var(--border);
      border-radius: 10px; padding: 4px; margin-bottom: 14px; }
    .tab-btn { flex: 1; padding: 8px 14px; border-radius: 7px; border: none; cursor: pointer;
      font-size: 12px; font-weight: 600; background: transparent; color: var(--muted);
      transition: background .2s, color .2s; display: flex; align-items: center; justify-content: center; gap: 6px; }
    .tab-btn.active { background: var(--cyan); color: #000; }
    .tab-btn:not(.active):hover { color: var(--text); background: rgba(255,255,255,.05); }

    /* sensor charts grid */
    .sensor-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .sensor-chart-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 16px; }
    .sensor-chart-title { font-size: 13px; font-weight: 700; margin-bottom: 2px; }
    .sensor-chart-sub   { font-size: 11px; color: var(--muted); margin-bottom: 10px; }
    .sensor-chart-wrap  { position: relative; height: 160px; }

    /* explainability */
    .explain-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .feature-list { display: flex; flex-direction: column; gap: 10px; }
    .feature-row  { display: flex; align-items: center; gap: 10px; }
    .feature-name { width: 180px; font-size: 12px; color: var(--text); flex-shrink: 0; }
    .feature-bar-bg { flex: 1; height: 8px; background: rgba(255,255,255,.08); border-radius: 4px; }
    .feature-bar-fill { height: 8px; border-radius: 4px; }
    .feature-pct { width: 38px; text-align: right; font-size: 12px; font-weight: 700; color: var(--cyan); }
    .feature-trend { width: 20px; text-align: center; font-size: 12px; }
    .ai-insight-card { background: var(--card2); border: 1px solid rgba(0,212,255,.2); border-radius: 12px;
      padding: 16px; border-left: 3px solid var(--cyan); }
    .ai-insight-title { font-size: 12px; font-weight: 700; color: var(--cyan); margin-bottom: 8px;
      display: flex; align-items: center; gap: 6px; }
    .ai-insight-body { font-size: 12px; color: var(--text); line-height: 1.7; }
    .ai-rec-list { list-style: none; margin-top: 8px; display: flex; flex-direction: column; gap: 5px; }
    .ai-rec-list li { display: flex; align-items: flex-start; gap: 7px; font-size: 12px; }
    .ai-rec-list li::before { content: '▸'; color: var(--cyan); flex-shrink: 0; margin-top: 1px; }

    /* process output table */
    .proc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .proc-table th { text-align: left; padding: 8px 12px; color: var(--muted); text-transform: uppercase;
      font-size: 10px; letter-spacing: 0.08em; border-bottom: 1px solid var(--border); }
    .proc-table td { padding: 8px 12px; border-bottom: 1px solid rgba(31,45,69,.5); }
    .proc-table tr:last-child td { border-bottom: none; }
    .proc-table tr:hover td { background: rgba(255,255,255,.03); }
    .badge-ok  { background: rgba(34,197,94,.15); color: var(--green); border-radius: 4px; padding: 1px 7px; font-size: 11px; }
    .badge-warn{ background: rgba(245,158,11,.15); color: var(--amber); border-radius: 4px; padding: 1px 7px; font-size: 11px; }
    .badge-crit{ background: rgba(239,68,68,.15);  color: var(--red);   border-radius: 4px; padding: 1px 7px; font-size: 11px; }

    /* loading overlay */
    #loading { position: fixed; inset: 0; background: var(--bg); z-index: 999;
      display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 16px; }
    .spinner { width: 40px; height: 40px; border: 3px solid var(--border);
      border-top-color: var(--cyan); border-radius: 50%; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* responsive */
    @media (max-width: 900px) {
      .kpi-row { grid-template-columns: repeat(2,1fr); }
      .equip-grid { grid-template-columns: repeat(2,1fr); }
      .bottom-row { grid-template-columns: 1fr; }
      .metrics-row { grid-template-columns: repeat(2,1fr); }
      .sensor-grid { grid-template-columns: 1fr; }
      .explain-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 520px) {
      .kpi-row { grid-template-columns: 1fr 1fr; }
      .equip-grid { grid-template-columns: 1fr 1fr; }
    }
  </style>
</head>
<body>

<!-- loading -->
<div id="loading">
  <div class="spinner"></div>
  <div style="font-size:13px;color:var(--muted)">Initializing FabGuardAI...</div>
</div>

<!-- header -->
<header id="header">
  <div class="brand">
    <div class="brand-logo"><i class="fas fa-microchip" style="color:#fff"></i></div>
    <div>
      <div class="brand-text">FabGuard<span>AI</span></div>
      <div class="brand-sub">Predictive Maintenance</div>
    </div>
  </div>
  <div style="display:flex;align-items:center;gap:18px">
    <div class="live-badge"><div class="live-dot"></div>LIVE</div>
    <div id="clock" style="font-size:12px;color:var(--muted)"></div>
    <div class="notif-badge" id="notif-btn" style="cursor:pointer">
      <i class="fas fa-bell" style="font-size:16px;color:var(--muted)"></i>
      <span class="count" id="unack-count">0</span>
    </div>
  </div>
</header>

<!-- breadcrumb (detail only) -->
<div id="breadcrumb">
  <a id="bc-fleet" onclick="showFleet()">Fleet</a>
  <span class="sep">›</span>
  <span id="bc-tool"></span>
</div>

<!-- app root -->
<div id="app">

  <!-- ══════ FLEET PAGE ══════ -->
  <div id="fleet-page">
    <!-- KPI Row -->
    <div class="kpi-row" id="kpi-row"></div>

    <!-- Equipment Fleet -->
    <div class="section-card">
      <div class="section-title"><i class="fas fa-th-large" style="color:var(--cyan)"></i> Equipment Fleet</div>
      <div class="section-sub">Click any tool to view details</div>
      <div class="equip-grid" id="equip-grid"></div>
    </div>

    <!-- Bottom row -->
    <div class="bottom-row">
      <!-- Alerts -->
      <div class="section-card" style="margin-bottom:0">
        <div class="section-title" style="justify-content:space-between">
          <div style="display:flex;align-items:center;gap:8px">
            <i class="fas fa-bell" style="color:var(--amber)"></i> Recent Alerts
          </div>
          <span class="unack-badge" id="unack-label"></span>
        </div>
        <div class="section-sub"></div>
        <div class="alert-list" id="alert-list"></div>
      </div>
      <!-- Health Trend -->
      <div class="section-card" style="margin-bottom:0">
        <div class="section-title"><i class="fas fa-chart-line" style="color:var(--cyan)"></i> ETCH-07 Health Trend</div>
        <div class="section-sub">Last 20 runs — degradation detected</div>
        <div class="trend-chart-wrap"><canvas id="trend-chart"></canvas></div>
      </div>
    </div>
  </div>

  <!-- ══════ DETAIL PAGE ══════ -->
  <div id="detail-page">
    <!-- header card -->
    <div class="detail-header-card">
      <div class="detail-gauge-wrap">
        <canvas id="d-gauge-canvas"></canvas>
        <div class="detail-gauge-label">
          <div class="detail-gauge-val" id="d-gauge-val">—</div>
          <div class="detail-gauge-sub">HEALTH</div>
        </div>
      </div>
      <div style="flex:1">
        <div class="detail-title" id="d-title">—</div>
        <div class="detail-sub" id="d-sub">—</div>
      </div>
    </div>

    <!-- metrics row -->
    <div class="metrics-row" id="metrics-row"></div>

    <!-- tabs -->
    <div class="tab-row">
      <button class="tab-btn active" id="tab-sensor"    onclick="switchTab('sensor')">
        <i class="fas fa-wave-square"></i> Sensor Trends
      </button>
      <button class="tab-btn" id="tab-explain"   onclick="switchTab('explain')">
        <i class="fas fa-brain"></i> Explainability
      </button>
      <button class="tab-btn" id="tab-process"   onclick="switchTab('process')">
        <i class="fas fa-chart-bar"></i> Process Output
      </button>
    </div>

    <!-- Sensor Trends tab -->
    <div id="panel-sensor">
      <div class="sensor-grid">
        <div class="sensor-chart-card">
          <div class="sensor-chart-title" style="display:flex;align-items:center;gap:6px">
            <i class="fas fa-compress-arrows-alt" style="color:var(--cyan);font-size:11px"></i> Chamber Pressure
          </div>
          <div class="sensor-chart-sub" id="cp-sub">mTorr · Normal: 95–105</div>
          <div class="sensor-chart-wrap"><canvas id="chart-cp"></canvas></div>
        </div>
        <div class="sensor-chart-card">
          <div class="sensor-chart-title" style="display:flex;align-items:center;gap:6px">
            <i class="fas fa-bolt" style="color:var(--purple);font-size:11px"></i> RF Reflected Power
          </div>
          <div class="sensor-chart-sub">W · Normal: 2–8</div>
          <div class="sensor-chart-wrap"><canvas id="chart-rf"></canvas></div>
        </div>
        <div class="sensor-chart-card">
          <div class="sensor-chart-title" style="display:flex;align-items:center;gap:6px">
            <i class="fas fa-fan" style="color:var(--green);font-size:11px"></i> Turbo Pump Speed
          </div>
          <div class="sensor-chart-sub">RPM · Normal: 29500–30500</div>
          <div class="sensor-chart-wrap"><canvas id="chart-tp"></canvas></div>
        </div>
        <div class="sensor-chart-card">
          <div class="sensor-chart-title" style="display:flex;align-items:center;gap:6px">
            <i class="fas fa-cog" style="color:var(--amber);font-size:11px"></i> Throttle Valve Position
          </div>
          <div class="sensor-chart-sub">% · Normal: 42–48</div>
          <div class="sensor-chart-wrap"><canvas id="chart-tv"></canvas></div>
        </div>
      </div>
    </div>

    <!-- Explainability tab -->
    <div id="panel-explain" style="display:none">
      <div class="explain-grid">
        <div class="section-card" style="margin-bottom:0">
          <div class="section-title"><i class="fas fa-sort-amount-down" style="color:var(--cyan)"></i> Feature Importance</div>
          <div class="section-sub">AI-ranked contributors to health degradation</div>
          <div class="feature-list" id="feature-list"></div>
        </div>
        <div class="ai-insight-card">
          <div class="ai-insight-title"><i class="fas fa-robot"></i> AI Diagnostic Insight</div>
          <div class="ai-insight-body" id="ai-insight-body"></div>
        </div>
      </div>
    </div>

    <!-- Process Output tab -->
    <div id="panel-process" style="display:none">
      <div class="section-card" style="margin-bottom:0">
        <div class="section-title"><i class="fas fa-table" style="color:var(--cyan)"></i> Process Output — Last 20 Runs</div>
        <div class="section-sub">Key quality metrics per run</div>
        <div style="overflow-x:auto">
          <table class="proc-table" id="proc-table">
            <thead>
              <tr>
                <th>Run</th><th>Etch Rate (Å/min)</th><th>Uniformity (%)</th>
                <th>CD Delta (nm)</th><th>Yield Loss (%)</th><th>Status</th>
              </tr>
            </thead>
            <tbody id="proc-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

</div><!-- #app -->

<script>
// ── State ──────────────────────────────────────────────────────────────────────
let fleetData = null
let currentTool = null
let sensorCharts = {}
let trendChart = null
let detailGauge = null

// ── Clock ──────────────────────────────────────────────────────────────────────
function updateClock() {
  const now = new Date()
  const pad = n => String(n).padStart(2,'0')
  document.getElementById('clock').textContent =
    \`\${now.getFullYear()}-\${pad(now.getMonth()+1)}-\${pad(now.getDate())} \${pad(now.getHours())}:\${pad(now.getMinutes())}:\${pad(now.getSeconds())}\`
}
setInterval(updateClock, 1000)
updateClock()

// ── Chart defaults ─────────────────────────────────────────────────────────────
Chart.defaults.color = '#64748b'
Chart.defaults.borderColor = '#1f2d45'
Chart.defaults.font.family = "'Inter','Segoe UI',sans-serif"
Chart.defaults.font.size = 10

// ── Boot ───────────────────────────────────────────────────────────────────────
async function boot() {
  fleetData = await fetch('/api/fleet').then(r => r.json())
  renderFleet()
  document.getElementById('loading').style.display = 'none'
}

// ── Fleet rendering ────────────────────────────────────────────────────────────
function renderFleet() {
  const { tools, alerts, healthTrend, summary } = fleetData

  // KPIs
  const kpiCfg = [
    { label:'Total Tools', value: summary.total, icon:'fa-th-large',   bg:'rgba(0,212,255,.12)',   col:'#00d4ff' },
    { label:'Healthy',     value: summary.healthy, icon:'fa-check-circle',bg:'rgba(34,197,94,.12)',  col:'#22c55e' },
    { label:'Degrading',   value: summary.degrading,icon:'fa-exclamation-triangle',bg:'rgba(245,158,11,.12)',col:'#f59e0b' },
    { label:'Critical',    value: summary.critical, icon:'fa-bolt',      bg:'rgba(239,68,68,.12)',   col:'#ef4444' },
  ]
  document.getElementById('kpi-row').innerHTML = kpiCfg.map(k => \`
    <div class="kpi-card">
      <div class="kpi-icon" style="background:\${k.bg}">
        <i class="fas \${k.icon}" style="color:\${k.col}"></i>
      </div>
      <div>
        <div class="kpi-label">\${k.label}</div>
        <div class="kpi-value" style="color:\${k.col}">\${k.value}</div>
      </div>
    </div>
  \`).join('')

  // Equipment grid
  document.getElementById('equip-grid').innerHTML = tools.map(t => \`
    <div class="tool-card \${t.status.toLowerCase()}" onclick="openTool('\${t.id}')">
      <div class="tool-header">
        <div>
          <div class="tool-name">\${t.name}</div>
          <div class="tool-type">\${t.type}</div>
        </div>
        <span class="status-pill \${t.status}">\${t.status === 'NORMAL' ? '● NORMAL' : t.status === 'DEGRADING' ? '⚠ DEGRADING' : '⚡ CRITICAL'}</span>
      </div>
      <div class="tool-gauge-row">
        <div class="gauge-wrap">
          <canvas id="gauge-\${t.id}"></canvas>
          <div class="gauge-label">
            <div class="gauge-val" style="color:\${gaugeColor(t.health)}">\${t.health}</div>
            <div class="gauge-sub">HEALTH</div>
          </div>
        </div>
      </div>
      <div class="tool-footer">
        <span><i class="fas fa-layer-group" style="margin-right:4px"></i>\${t.wafers.toLocaleString()} wafers</span>
        <span>PM: \${t.pm}</span>
      </div>
    </div>
  \`).join('')

  // Draw mini gauges
  tools.forEach(t => drawGauge('gauge-' + t.id, t.health, 64))

  // Alerts
  const unack = alerts.filter(a => !a.ack).length
  document.getElementById('unack-count').textContent = unack
  document.getElementById('unack-label').textContent = unack + ' unacknowledged'
  document.getElementById('alert-list').innerHTML = alerts.map(a => \`
    <div class="alert-item \${a.severity}">
      <i class="fas fa-\${a.severity==='critical'?'exclamation-circle':a.severity==='warning'?'exclamation-triangle':'info-circle'} alert-icon \${a.severity}"></i>
      <div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="alert-tool">\${a.tool}</span>
          \${!a.ack ? '<span style="background:rgba(239,68,68,.2);color:#ef4444;border-radius:4px;font-size:9px;padding:1px 5px;font-weight:700">NEW</span>' : ''}
        </div>
        <div class="alert-msg">\${a.message}</div>
        <div class="alert-time">\${a.timestamp}</div>
      </div>
    </div>
  \`).join('')

  // Health Trend
  if (trendChart) trendChart.destroy()
  const ctx = document.getElementById('trend-chart').getContext('2d')
  const labels = healthTrend.map((_,i)=>'R'+(i+1))
  trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data: healthTrend,
        borderColor: ctx => {
          const v = healthTrend[ctx.dataIndex ?? 0]
          return v < 0.3 ? '#ef4444' : v < 0.6 ? '#f59e0b' : '#22c55e'
        },
        segment: {
          borderColor: ctx => {
            const v = healthTrend[ctx.p1DataIndex]
            return v < 0.3 ? '#ef4444' : v < 0.6 ? '#f59e0b' : '#22c55e'
          }
        },
        pointBackgroundColor: healthTrend.map(v => v < 0.3 ? '#ef4444' : v < 0.6 ? '#f59e0b' : '#22c55e'),
        pointRadius: 4,
        borderWidth: 2,
        tension: 0.4,
        fill: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        annotation: undefined,
        tooltip: { callbacks: { label: c => ' Health: ' + c.raw } }
      },
      scales: {
        x: { grid: { color: '#1f2d45' } },
        y: { min: 0, max: 1, grid: { color: '#1f2d45' },
          ticks: { callback: v => (v * 100).toFixed(0) + '%' } }
      }
    },
    plugins: [{
      id: 'thresholds',
      beforeDraw(chart) {
        const { ctx, chartArea: ca, scales: { y } } = chart
        if (!ca) return
        const warn = y.getPixelForValue(0.6)
        const crit = y.getPixelForValue(0.3)
        ctx.save()
        ctx.setLineDash([5, 5])
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.moveTo(ca.left, warn); ctx.lineTo(ca.right, warn); ctx.stroke()
        ctx.strokeStyle = '#ef4444'
        ctx.beginPath(); ctx.moveTo(ca.left, crit); ctx.lineTo(ca.right, crit); ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = '#f59e0b80'; ctx.font = '10px Inter'
        ctx.fillText('Warning', ca.right - 50, warn - 4)
        ctx.fillStyle = '#ef444480'
        ctx.fillText('Critical', ca.right - 50, crit - 4)
        ctx.restore()
      }
    }]
  })
}

// ── Tool detail ────────────────────────────────────────────────────────────────
async function openTool(id) {
  currentTool = id
  const data = await fetch('/api/tool/' + id).then(r => r.json())
  renderDetail(data)
  document.getElementById('fleet-page').style.display = 'none'
  document.getElementById('detail-page').style.display = 'block'
  document.getElementById('breadcrumb').style.display = 'block'
  document.getElementById('bc-tool').textContent = id
  switchTab('sensor')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function showFleet() {
  document.getElementById('detail-page').style.display = 'none'
  document.getElementById('fleet-page').style.display = 'block'
  document.getElementById('breadcrumb').style.display = 'none'
  currentTool = null
  // destroy detail charts
  Object.values(sensorCharts).forEach(c => c.destroy())
  sensorCharts = {}
  if (detailGauge) { detailGauge.destroy(); detailGauge = null }
}

function renderDetail(data) {
  const { tool, metrics, sensors, features, processOutput } = data

  // gauge
  if (detailGauge) detailGauge.destroy()
  detailGauge = drawGauge('d-gauge-canvas', tool.health, 80)
  document.getElementById('d-gauge-val').textContent = tool.health
  document.getElementById('d-gauge-val').style.color = gaugeColor(tool.health)
  document.getElementById('d-title').innerHTML =
    tool.name + ' <span class="status-pill ' + tool.status + '" style="font-size:12px">' + (tool.status==='CRITICAL'?'⚡ CRITICAL':tool.status==='DEGRADING'?'⚠ DEGRADING':'● NORMAL') + '</span>'
  document.getElementById('d-sub').textContent = tool.type + ' Chamber · Recipe: ' + tool.recipe

  // metrics
  const mDefs = [
    { label:'Wafers Since PM', value: metrics.wafersSincePm.toLocaleString(), unit:'wafers', note: metrics.waferNote, dir:'up' },
    { label:'Est. Runs to Failure', value: metrics.estRunsToFailure, unit:'runs', note: metrics.runsNote, dir: tool.status==='CRITICAL'?'down':'stable' },
    { label:'Chamber Pressure', value: metrics.chamberPressure, unit:'mTorr', note: metrics.chamberPressureDelta, dir: metrics.chamberPressureDelta.startsWith('+') ? 'up' : 'down' },
    { label:'RF Reflected', value: metrics.rfReflected, unit:'W', note: metrics.rfReflectedDelta, dir: metrics.rfReflectedDelta.startsWith('+') ? 'up' : 'down' },
  ]
  document.getElementById('metrics-row').innerHTML = mDefs.map(m => \`
    <div class="metric-card">
      <div class="metric-label">\${m.label}</div>
      <div class="metric-value">\${m.value}<span class="metric-unit">\${m.unit}</span></div>
      <div class="metric-note \${m.dir === 'up' ? 'up' : m.dir === 'down' ? 'down' : 'warn'}">
        <i class="fas fa-\${m.dir==='up'?'arrow-up':m.dir==='down'?'arrow-down':'minus'}"></i>
        \${m.note}
      </div>
    </div>
  \`).join('')

  // sensor charts
  const runs = sensors.map(s => s.run)
  destroySensorCharts()
  sensorCharts.cp = buildLineChart('chart-cp', runs, sensors.map(s => s.chamberPressure), '#00d4ff', 95, 105)
  sensorCharts.rf = buildLineChart('chart-rf', runs, sensors.map(s => s.rfReflected),     '#a855f7', 2,  8)
  sensorCharts.tp = buildLineChart('chart-tp', runs, sensors.map(s => s.turboPumpSpeed),  '#22c55e', 29500, 30500)
  sensorCharts.tv = buildLineChart('chart-tv', runs, sensors.map(s => s.throttleValve),   '#f59e0b', 42, 48)

  // feature list
  const fi = features
  document.getElementById('feature-list').innerHTML = fi.map(f => \`
    <div class="feature-row">
      <div class="feature-name">\${f.name}</div>
      <div class="feature-bar-bg">
        <div class="feature-bar-fill" style="width:\${(f.importance*100).toFixed(0)}%;background:\${f.importance > 0.3 ? '#ef4444' : f.importance > 0.2 ? '#f59e0b' : '#00d4ff'}"></div>
      </div>
      <div class="feature-pct">\${(f.importance*100).toFixed(0)}%</div>
      <div class="feature-trend">
        <i class="fas fa-\${f.trend==='up'?'arrow-up':f.trend==='down'?'arrow-down':'minus'}"
           style="color:\${f.trend==='up'?'#ef4444':f.trend==='down'?'#22c55e':'#64748b'}"></i>
      </div>
    </div>
    <div style="font-size:10px;color:var(--muted);margin-left:4px;margin-top:-6px;padding-bottom:2px">
      Current: <span style="color:var(--text)">\${f.value}</span> &nbsp;·&nbsp; Normal: \${f.normal}
    </div>
  \`).join('')

  // AI insight
  document.getElementById('ai-insight-body').innerHTML = buildInsight(tool, metrics, features)

  // Process output
  const tbody = document.getElementById('proc-tbody')
  tbody.innerHTML = processOutput.map(r => {
    const bad = r.uniformity < 95 || r.cdDelta > 2 || r.yieldLoss > 4
    const warn = r.uniformity < 97 || r.cdDelta > 1 || r.yieldLoss > 2
    const cls = bad ? 'badge-crit' : warn ? 'badge-warn' : 'badge-ok'
    const lbl = bad ? 'Out-of-Spec' : warn ? 'Marginal' : 'OK'
    return \`<tr>
      <td style="font-weight:600">\${r.run}</td>
      <td>\${r.etchRate}</td>
      <td>\${r.uniformity}</td>
      <td>\${r.cdDelta}</td>
      <td>\${r.yieldLoss}</td>
      <td><span class="\${cls}">\${lbl}</span></td>
    </tr>\`
  }).join('')
}

// ── Build AI diagnostic insight text ──────────────────────────────────────────
function buildInsight(tool, metrics, features) {
  const top = features[0]
  const statusTxt = tool.status === 'CRITICAL'
    ? 'This tool is in <strong style="color:#ef4444">CRITICAL</strong> state and requires immediate maintenance action.'
    : tool.status === 'DEGRADING'
    ? 'This tool is <strong style="color:#f59e0b">DEGRADING</strong>. Schedule preventive maintenance within the next maintenance window.'
    : 'This tool is operating within <strong style="color:#22c55e">normal</strong> parameters.'
  const recs = []
  if (metrics.rfReflectedDelta && metrics.rfReflectedDelta.includes('%')) {
    const pct = parseInt(metrics.rfReflectedDelta)
    if (pct > 50) recs.push('Inspect RF match network and replace impedance matching components — possible deterioration of matchbox capacitors.')
  }
  if (metrics.chamberPressureDelta && metrics.chamberPressureDelta.includes('%')) {
    const pct = parseInt(metrics.chamberPressureDelta)
    if (pct > 8) recs.push('Chamber pressure drift suggests throttle valve wear or process kit deposition build-up. Chamber clean recommended.')
  }
  if (tool.status === 'CRITICAL') {
    recs.push('Stop production runs on this tool and schedule immediate PM.')
    recs.push('Notify process engineering team of anomalous sensor readings.')
  } else if (tool.status === 'DEGRADING') {
    recs.push('Schedule PM within the next ' + metrics.estRunsToFailure + ' runs to prevent unplanned downtime.')
    recs.push('Monitor ' + (top?.name ?? 'key sensors') + ' closely each run.')
  } else {
    recs.push('Continue monitoring. No immediate action required.')
    recs.push('Verify next PM is scheduled per maintenance calendar.')
  }
  return statusTxt + (recs.length ? '<ul class="ai-rec-list">' + recs.map(r => '<li>' + r + '</li>').join('') + '</ul>' : '')
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function gaugeColor(h) {
  return h >= 70 ? '#22c55e' : h >= 40 ? '#f59e0b' : '#ef4444'
}

function drawGauge(id, health, size) {
  const el = document.getElementById(id)
  if (!el) return null
  const existing = Chart.getChart(el)
  if (existing) existing.destroy()
  const color = gaugeColor(health)
  const pct = health / 100
  return new Chart(el.getContext('2d'), {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [pct, 1 - pct],
        backgroundColor: [color, '#1f2d45'],
        borderWidth: 0,
        circumference: 240,
        rotation: 240,
      }]
    },
    options: {
      responsive: false,
      cutout: size === 64 ? '70%' : '72%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      animation: { duration: 800, easing: 'easeOutQuart' }
    }
  })
}

function destroySensorCharts() {
  Object.values(sensorCharts).forEach(c => { if (c) c.destroy() })
  sensorCharts = {}
}

function buildLineChart(canvasId, labels, data, color, lo, hi) {
  const el = document.getElementById(canvasId)
  if (!el) return null
  const existing = Chart.getChart(el)
  if (existing) existing.destroy()

  return new Chart(el.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data, borderColor: color, borderWidth: 2.5,
        pointRadius: 3, pointBackgroundColor: color,
        tension: 0.4, fill: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => ' ' + c.raw } }
      },
      scales: {
        x: { grid: { color: '#1f2d45' } },
        y: { grid: { color: '#1f2d45' } }
      }
    },
    plugins: [{
      id: 'thresholds-' + canvasId,
      beforeDraw(chart) {
        const { ctx, chartArea: ca, scales: { y } } = chart
        if (!ca) return
        const yLo = y.getPixelForValue(lo)
        const yHi = y.getPixelForValue(hi)
        ctx.save()
        ctx.setLineDash([4, 4])
        ctx.strokeStyle = '#f59e0b80'; ctx.lineWidth = 1
        ctx.beginPath(); ctx.moveTo(ca.left, yHi); ctx.lineTo(ca.right, yHi); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(ca.left, yLo); ctx.lineTo(ca.right, yLo); ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()
      }
    }]
  })
}

// ── Tab switching ──────────────────────────────────────────────────────────────
function switchTab(tab) {
  ['sensor','explain','process'].forEach(t => {
    document.getElementById('tab-'    + t).classList.toggle('active', t === tab)
    document.getElementById('panel-' + t).style.display = t === tab ? '' : 'none'
  })
}

// ── Boot ───────────────────────────────────────────────────────────────────────
boot()
</script>
</body>
</html>`

export default app
