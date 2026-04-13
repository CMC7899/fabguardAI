// ─── Static seed data for FabGuardAI dashboard ───────────────────────────────

export interface Tool {
  id: string
  name: string
  type: string
  status: 'NORMAL' | 'DEGRADING' | 'CRITICAL'
  health: number
  wafers: number
  pm: string
  recipe: string
}

export interface Alert {
  id: number
  tool: string
  message: string
  timestamp: string
  severity: 'critical' | 'warning' | 'info'
  ack: boolean
}

export interface SensorRun {
  run: string
  chamberPressure: number
  rfReflected: number
  turboPumpSpeed: number
  throttleValve: number
}

// ── Fleet tools ───────────────────────────────────────────────────────────────
export const tools: Tool[] = [
  { id: 'ETCH-01', name: 'ETCH-01', type: 'Oxide Etch',  status: 'NORMAL',    health: 96, wafers: 420,  pm: '01-10', recipe: 'RECIPE_STD_OXIDE_01' },
  { id: 'ETCH-03', name: 'ETCH-03', type: 'Poly Etch',   status: 'NORMAL',    health: 91, wafers: 780,  pm: '01-05', recipe: 'RECIPE_POLY_ETCH_03' },
  { id: 'ETCH-05', name: 'ETCH-05', type: 'Metal Etch',  status: 'NORMAL',    health: 88, wafers: 1100, pm: '12-28', recipe: 'RECIPE_METAL_ETCH_05' },
  { id: 'ETCH-07', name: 'ETCH-07', type: 'Oxide Etch',  status: 'CRITICAL',  health: 15, wafers: 2850, pm: '12-01', recipe: 'RECIPE_STD_OXIDE_01' },
  { id: 'ETCH-09', name: 'ETCH-09', type: 'Poly Etch',   status: 'DEGRADING', health: 72, wafers: 1600, pm: '12-20', recipe: 'RECIPE_POLY_ETCH_09' },
  { id: 'ETCH-11', name: 'ETCH-11', type: 'Oxide Etch',  status: 'NORMAL',    health: 94, wafers: 550,  pm: '01-08', recipe: 'RECIPE_STD_OXIDE_11' },
  { id: 'DEP-02',  name: 'DEP-02',  type: 'CVD',         status: 'NORMAL',    health: 98, wafers: 200,  pm: '01-12', recipe: 'RECIPE_CVD_02' },
  { id: 'DEP-04',  name: 'DEP-04',  type: 'PVD',         status: 'DEGRADING', health: 62, wafers: 1900, pm: '12-15', recipe: 'RECIPE_PVD_04' },
]

// ── Alerts ────────────────────────────────────────────────────────────────────
export const alerts: Alert[] = [
  { id: 1, tool: 'ETCH-07', message: 'Health score dropped below 0.20 — schedule PM immediately', timestamp: '2026-01-16 04:00', severity: 'critical', ack: false },
  { id: 2, tool: 'ETCH-07', message: 'Chamber pressure exceeds 112 mTorr — abnormal drift detected', timestamp: '2026-01-16 00:00', severity: 'critical', ack: false },
  { id: 3, tool: 'ETCH-07', message: 'RF reflected power rising — possible impedance mismatch', timestamp: '2026-01-15 22:00', severity: 'warning', ack: true },
  { id: 4, tool: 'DEP-04',  message: 'Health score dropped below 0.65', timestamp: '2026-01-15 20:00', severity: 'warning', ack: true },
  { id: 5, tool: 'ETCH-09', message: 'Turbo pump speed below nominal — 29 100 RPM', timestamp: '2026-01-15 18:00', severity: 'warning', ack: true },
  { id: 6, tool: 'DEP-04',  message: 'Deposition rate variance +8% over baseline', timestamp: '2026-01-15 14:00', severity: 'info', ack: true },
]

// ── ETCH-07 health trend (last 20 runs) ───────────────────────────────────────
export const healthTrend: number[] = [
  0.98, 0.96, 0.93, 0.90, 0.86, 0.82, 0.76, 0.70, 0.65, 0.59,
  0.52, 0.46, 0.40, 0.35, 0.29, 0.23, 0.18, 0.14, 0.11, 0.08,
]

// ── Sensor readings per tool per run ─────────────────────────────────────────
function genRuns(
  cp0: number, cpSlope: number,
  rf0: number,  rfSlope: number,
  tp0: number,  tpSlope: number,
  tv0: number,  tvSlope: number,
  jitter = 0.4,
): SensorRun[] {
  return Array.from({ length: 20 }, (_, i) => ({
    run: `R${i + 1}`,
    chamberPressure: +(cp0 + cpSlope * i + (Math.random() - 0.5) * jitter).toFixed(2),
    rfReflected:     +(rf0 + rfSlope * i + (Math.random() - 0.5) * (jitter * 0.3)).toFixed(2),
    turboPumpSpeed:  Math.round(tp0 + tpSlope * i + (Math.random() - 0.5) * 50),
    throttleValve:   +(tv0 + tvSlope * i + (Math.random() - 0.5) * 0.3).toFixed(2),
  }))
}

export const sensorData: Record<string, SensorRun[]> = {
  'ETCH-07': genRuns(98, 0.90, 3.0, 0.82, 30400, -75, 45.0, 0.60),
  'ETCH-01': genRuns(99, 0.10, 2.2, 0.03, 30200, -5,  44.0, 0.05),
  'ETCH-03': genRuns(100,0.12, 2.5, 0.04, 30100, -8,  43.5, 0.06),
  'ETCH-05': genRuns(99, 0.15, 2.3, 0.05, 30300, -10, 44.5, 0.07),
  'ETCH-09': genRuns(100,0.30, 2.8, 0.15, 30000, -40, 44.8, 0.25),
  'ETCH-11': genRuns(99, 0.08, 2.1, 0.02, 30250, -3,  43.8, 0.04),
  'DEP-02':  genRuns(100,0.05, 2.0, 0.01, 30300, -2,  44.0, 0.03),
  'DEP-04':  genRuns(101,0.40, 3.5, 0.20, 29800, -50, 45.5, 0.30),
}

// ── Per-tool detail metrics ───────────────────────────────────────────────────
export interface ToolMetrics {
  wafersSincePm: number
  estRunsToFailure: number | string
  chamberPressure: number
  rfReflected: number
  chamberPressureDelta: string
  rfReflectedDelta: string
  waferNote: string
  runsNote: string
}

export const toolMetrics: Record<string, ToolMetrics> = {
  'ETCH-07': { wafersSincePm: 957,  estRunsToFailure: '~5',  chamberPressure: 113.84, rfReflected: 19.4, chamberPressureDelta: '+14.2% above baseline', rfReflectedDelta: '+280% above baseline', waferNote: 'Approaching PM threshold', runsNote: 'Decreasing rapidly' },
  'ETCH-01': { wafersSincePm: 420,  estRunsToFailure: 80,    chamberPressure: 100.2,  rfReflected: 2.5,  chamberPressureDelta: '+0.2% above baseline', rfReflectedDelta: '+2% above baseline',   waferNote: 'Normal operation',          runsNote: 'Stable' },
  'ETCH-03': { wafersSincePm: 780,  estRunsToFailure: 65,    chamberPressure: 101.4,  rfReflected: 2.7,  chamberPressureDelta: '+1.4% above baseline', rfReflectedDelta: '+5% above baseline',   waferNote: 'Normal operation',          runsNote: 'Stable' },
  'ETCH-05': { wafersSincePm: 1100, estRunsToFailure: 55,    chamberPressure: 102.1,  rfReflected: 3.0,  chamberPressureDelta: '+2.1% above baseline', rfReflectedDelta: '+8% above baseline',   waferNote: 'Normal operation',          runsNote: 'Stable' },
  'ETCH-09': { wafersSincePm: 1600, estRunsToFailure: 30,    chamberPressure: 105.8,  rfReflected: 5.2,  chamberPressureDelta: '+5.8% above baseline', rfReflectedDelta: '+45% above baseline',  waferNote: 'Watch closely',             runsNote: 'Declining' },
  'ETCH-11': { wafersSincePm: 550,  estRunsToFailure: 90,    chamberPressure: 99.8,   rfReflected: 2.3,  chamberPressureDelta: '-0.2% vs baseline',    rfReflectedDelta: '+1% above baseline',   waferNote: 'Normal operation',          runsNote: 'Stable' },
  'DEP-02':  { wafersSincePm: 200,  estRunsToFailure: 120,   chamberPressure: 100.0,  rfReflected: 2.0,  chamberPressureDelta: '±0% baseline',         rfReflectedDelta: '±0% baseline',         waferNote: 'Normal operation',          runsNote: 'Stable' },
  'DEP-04':  { wafersSincePm: 1900, estRunsToFailure: 40,    chamberPressure: 108.4,  rfReflected: 7.8,  chamberPressureDelta: '+8.4% above baseline', rfReflectedDelta: '+68% above baseline',  waferNote: 'Maintenance due soon',      runsNote: 'Watch closely' },
}

// ── Explainability feature importance ─────────────────────────────────────────
export interface Feature {
  name: string
  importance: number
  trend: 'up' | 'down' | 'stable'
  value: string
  normal: string
}

export const explainFeatures: Record<string, Feature[]> = {
  'ETCH-07': [
    { name: 'RF Reflected Power',    importance: 0.38, trend: 'up',   value: '19.4 W',       normal: '2–8 W' },
    { name: 'Chamber Pressure',      importance: 0.29, trend: 'up',   value: '113.84 mTorr', normal: '95–105 mTorr' },
    { name: 'Throttle Valve Pos.',   importance: 0.18, trend: 'up',   value: '57.1%',        normal: '42–48%' },
    { name: 'Turbo Pump Speed',      importance: 0.10, trend: 'down', value: '27 850 RPM',   normal: '29 500–30 500 RPM' },
    { name: 'Etch Rate Uniformity',  importance: 0.05, trend: 'down', value: '91.2%',        normal: '95–99%' },
  ],
  'ETCH-09': [
    { name: 'Turbo Pump Speed',      importance: 0.32, trend: 'down', value: '29 100 RPM',   normal: '29 500–30 500 RPM' },
    { name: 'Chamber Pressure',      importance: 0.25, trend: 'up',   value: '105.8 mTorr',  normal: '95–105 mTorr' },
    { name: 'RF Reflected Power',    importance: 0.22, trend: 'up',   value: '5.2 W',        normal: '2–8 W' },
    { name: 'Throttle Valve Pos.',   importance: 0.14, trend: 'up',   value: '49.8%',        normal: '42–48%' },
    { name: 'Etch Rate Uniformity',  importance: 0.07, trend: 'down', value: '93.4%',        normal: '95–99%' },
  ],
  'DEP-04': [
    { name: 'Deposition Rate',       importance: 0.34, trend: 'up',   value: '3.24 Å/s',     normal: '3.0 Å/s' },
    { name: 'Chamber Pressure',      importance: 0.28, trend: 'up',   value: '108.4 mTorr',  normal: '95–105 mTorr' },
    { name: 'RF Reflected Power',    importance: 0.20, trend: 'up',   value: '7.8 W',        normal: '2–8 W' },
    { name: 'Film Thickness Var.',   importance: 0.12, trend: 'up',   value: '+6.8%',        normal: '<3%' },
    { name: 'Substrate Temp.',       importance: 0.06, trend: 'up',   value: '384 °C',       normal: '375 °C' },
  ],
}

// Default features for healthy tools
const defaultFeatures: Feature[] = [
  { name: 'RF Reflected Power',   importance: 0.30, trend: 'stable', value: '2.5 W',        normal: '2–8 W' },
  { name: 'Chamber Pressure',     importance: 0.25, trend: 'stable', value: '100.2 mTorr',  normal: '95–105 mTorr' },
  { name: 'Throttle Valve Pos.',  importance: 0.20, trend: 'stable', value: '44.3%',        normal: '42–48%' },
  { name: 'Turbo Pump Speed',     importance: 0.15, trend: 'stable', value: '30 200 RPM',   normal: '29 500–30 500 RPM' },
  { name: 'Etch Rate Uniformity', importance: 0.10, trend: 'stable', value: '97.2%',        normal: '95–99%' },
]
for (const t of ['ETCH-01','ETCH-03','ETCH-05','ETCH-11','DEP-02']) {
  explainFeatures[t] = defaultFeatures
}

// ── Process output ─────────────────────────────────────────────────────────────
export interface ProcessOutput {
  run: string
  etchRate: number
  uniformity: number
  cdDelta: number
  yieldLoss: number
}

export const processOutputData: Record<string, ProcessOutput[]> = {
  'ETCH-07': Array.from({ length: 20 }, (_, i) => ({
    run: `R${i + 1}`,
    etchRate:   +(520 + i * 3.5 + (Math.random() - 0.5) * 4).toFixed(1),
    uniformity: +(98.5 - i * 0.37 + (Math.random() - 0.5) * 0.5).toFixed(2),
    cdDelta:    +(0.5 + i * 0.18 + (Math.random() - 0.5) * 0.1).toFixed(2),
    yieldLoss:  +(0.2 + i * 0.35 + (Math.random() - 0.5) * 0.2).toFixed(2),
  })),
}

// Provide safe defaults for all other tools
for (const t of tools.map(x => x.id)) {
  if (!processOutputData[t]) {
    processOutputData[t] = Array.from({ length: 20 }, (_, i) => ({
      run: `R${i + 1}`,
      etchRate:   +(520 + (Math.random() - 0.5) * 5).toFixed(1),
      uniformity: +(97.5 + (Math.random() - 0.5) * 1).toFixed(2),
      cdDelta:    +(0.5 + (Math.random() - 0.5) * 0.1).toFixed(2),
      yieldLoss:  +(0.3 + (Math.random() - 0.5) * 0.2).toFixed(2),
    }))
  }
}
