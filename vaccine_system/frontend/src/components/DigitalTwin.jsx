import React, { useState, useEffect, useRef } from 'react'

const HUBS = [
  { id: 'HUB_01', name: 'Chennai', capacity: 50000, color: '#60a5fa' },
  { id: 'HUB_02', name: 'Coimbatore', capacity: 35000, color: '#34d399' },
  { id: 'HUB_03', name: 'Madurai', capacity: 30000, color: '#f59e0b' },
  { id: 'HUB_04', name: 'Trichy', capacity: 28000, color: '#f87171' },
  { id: 'HUB_05', name: 'Salem', capacity: 25000, color: '#a78bfa' },
  { id: 'HUB_06', name: 'Vellore', capacity: 22000, color: '#38bdf8' },
  { id: 'HUB_07', name: 'Tirunelveli', capacity: 20000, color: '#fb923c' },
  { id: 'HUB_08', name: 'Thanjavur', capacity: 18000, color: '#4ade80' },
]

function ProgressRing({ value, max, color, size = 56, label }) {
  const r = (size / 2) - 5
  const circ = 2 * Math.PI * r
  const pct = Math.min(value / max, 1)
  const dash = circ * pct

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="#1e293b" strokeWidth={5} />
        <circle cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={color} strokeWidth={5}
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s ease',
            filter: `drop-shadow(0 0 4px ${color}66)` }} />
      </svg>
      <div className="text-center" style={{ marginTop: -size * 0.72 }}>
        <p className="text-xs font-bold text-white">{(pct * 100).toFixed(0)}%</p>
      </div>
      <p className="text-[9px] text-slate-500 text-center mt-1">{label}</p>
    </div>
  )
}

export default function DigitalTwin({ data, loading }) {
  const [day, setDay] = useState(0)
  const [playing, setPlaying] = useState(false)
  const intervalRef = useRef(null)

  const timeline = data?.timeline || []
  const maxDay = Math.max(0, timeline.length - 1)
  const current = timeline[day] || {}
  const summary = data?.summary || {}

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => {
        setDay(d => {
          if (d >= maxDay) { setPlaying(false); return d }
          return d + 1
        })
      }, 400)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [playing, maxDay])

  if (loading || !data) {
    return (
      <div className="glass rounded-2xl p-5 space-y-4">
        <div className="h-5 w-48 skeleton rounded" />
        <div className="grid grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => <div key={i} className="h-24 skeleton rounded-xl" />)}
        </div>
        <div className="h-8 skeleton rounded-xl" />
      </div>
    )
  }

  const hubData = current.hubs || []
  const simulationHubs = data?.hubs || []

  const coverageImprovement = summary.coverage_improvement_pct || 0

  return (
    <div className="glass rounded-2xl p-5 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">Digital Twin Simulation</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.simulation_days || 30}-day network simulation • Day <span className="text-blue-400 font-semibold">{day + 1}</span> of {timeline.length}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">
            Coverage: <span className="text-emerald-400 font-bold">{current.avg_coverage || 0}%</span>
          </span>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
            +{coverageImprovement}%
          </span>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Total Dispatched',   val: (summary.total_doses_dispatched || 0).toLocaleString('en-IN'), cls: 'gradient-text' },
          { label: 'Final Coverage',     val: `${summary.final_avg_coverage || 0}%`,  cls: 'gradient-text-green' },
          { label: 'Projected Wastage',  val: `${summary.projected_wastage_pct || 0}%`, cls: 'text-amber-400' },
        ].map(({ label, val, cls }) => (
          <div key={label} className="glass-bright rounded-xl p-3 text-center transition-all hover:bg-white/5">
            <p className={`text-lg font-bold ${cls}`}>{val}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Hub inventory rings + bars */}
      <div className="mb-4">
        <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-3">
          {simulationHubs.length === 1 ? `Hub Inventory — ${simulationHubs[0].hub_name}` : 'Hub Inventory — Simulation Focus'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {simulationHubs.map((hub, i) => {
            const hubDay = hubData.find(h => h.hub_id === hub.hub_id) || {}
            const hubColor = HUBS.find(h => h.id === hub.hub_id)?.color || '#3b82f6'
            const pct = hubDay.stock_pct || 0
            const dispatched = hubDay.dispatched_today || 0
            return (
              <div key={hub.hub_id} className="glass-bright rounded-xl p-3 text-center hover-lift border border-white/5">
                <ProgressRing value={pct} max={100} color={hubColor} size={52} label={hub.hub_name} />
                <div className="mt-2 space-y-0.5">
                  <p className="text-[9px] text-slate-500">
                    Stock: <span style={{ color: hubColor }} className="font-semibold">{pct}%</span>
                  </p>
                  <p className="text-[9px] text-slate-600">
                    −{dispatched.toLocaleString('en-IN')}/day
                  </p>
                </div>
              </div>
            )
          })}
        </div>
        {simulationHubs.length === 0 && (
          <div className="p-8 text-center glass border border-white/5 rounded-xl">
            <p className="text-slate-500 text-sm">No hubs in simulation scope</p>
          </div>
        )}
      </div>

      {/* District coverage preview */}
      {current.district_coverage && (
        <div className="mb-4">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">District Coverage Snapshot</p>
          <div className="grid grid-cols-2 gap-1.5">
            {Object.entries(current.district_coverage).slice(0, 8).map(([dist, cov]) => (
              <div key={dist} className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 w-24 truncate">{dist}</span>
                <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${cov}%`,
                      background: cov >= 90 ? '#10b981' : cov >= 80 ? '#3b82f6' : '#f59e0b' }} />
                </div>
                <span className="text-[10px] font-semibold text-slate-300">{cov}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline scrubber */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPlaying(p => !p)}
            className={`flex items-center gap-2 text-xs px-4 py-2 rounded-xl border font-semibold transition-all ${
              playing
                ? 'bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30'
                : 'bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/30'
            }`}>
            {playing ? '⏸ Pause' : '▶ Play'}
          </button>
          <button onClick={() => { setDay(0); setPlaying(false) }}
            className="text-xs px-3 py-2 rounded-xl border border-slate-700/40 text-slate-400 hover:text-white transition-all">
            ⏮ Reset
          </button>
          <div className="flex-1">
            <input type="range" min={0} max={maxDay} value={day}
              onChange={e => { setDay(Number(e.target.value)); setPlaying(false) }}
              className="w-full accent-blue-500 cursor-pointer" />
          </div>
          <span className="text-xs text-slate-400 w-24 text-right shrink-0">
            {current.date || '—'}
          </span>
        </div>
        <div className="flex justify-between text-[10px] text-slate-600 px-1">
          <span>Day 1</span>
          <span>Day {Math.floor(timeline.length / 2)}</span>
          <span>Day {timeline.length}</span>
        </div>
      </div>
    </div>
  )
}
