import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const SEVERITY_CONFIG = {
  CRITICAL: { bg: 'bg-red-600/20',   border: 'border-red-600/40',   text: 'text-red-300',    dot: '#ef4444', glow: 'card-glow-red' },
  HIGH:     { bg: 'bg-red-500/15',   border: 'border-red-500/30',   text: 'text-red-400',    dot: '#f97316', glow: '' },
  MEDIUM:   { bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400',  dot: '#f59e0b', glow: '' },
}

function ScoreBar({ score, color }) {
  return (
    <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${(score * 100).toFixed(0)}%`, background: color }}
      />
    </div>
  )
}

export default function AnomalyPanel({ data, loading }) {
  const [activeFilter, setActiveFilter] = useState('ALL')
  const [expanded, setExpanded] = useState(null)

  if (loading) {
    return (
      <div className="glass rounded-2xl p-5 space-y-3">
        <div className="h-5 w-40 skeleton rounded" />
        {[...Array(4)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}
      </div>
    )
  }

  const anomalies = data?.anomalies || []
  const summary = data?.summary || {}
  const filters = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM']
  const filtered = activeFilter === 'ALL' ? anomalies : anomalies.filter(a => a.severity === activeFilter)

  // Score distribution chart data
  const scoreData = anomalies.slice(0, 8).map(a => ({
    name: a.hub_id,
    score: +(a.anomaly_score * 100).toFixed(0),
    color: a.severity === 'CRITICAL' ? '#ef4444' : a.severity === 'HIGH' ? '#f97316' : '#f59e0b'
  }))

  return (
    <div className="glass rounded-2xl p-5 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">Anomaly Detection</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Isolation Forest + Autoencoder • {data?.total_records_scanned || 48} records scanned
          </p>
        </div>
        <div className="flex gap-3 text-center">
          {[
            { label: 'Critical', val: summary.critical || 0, cls: 'text-red-400' },
            { label: 'High',     val: summary.high || 0,     cls: 'text-orange-400' },
            { label: 'Medium',   val: summary.medium || 0,   cls: 'text-amber-400' },
          ].map(({ label, val, cls }) => (
            <div key={label} className="glass-bright rounded-lg px-3 py-1.5">
              <p className={`text-lg font-bold ${cls}`}>{val}</p>
              <p className="text-[10px] text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Score distribution mini-chart */}
      {scoreData.length > 0 && (
        <div className="mb-4">
          <p className="text-[11px] text-slate-500 mb-2 uppercase tracking-wider">Anomaly Score Distribution</p>
          <ResponsiveContainer width="100%" height={80}>
            <BarChart data={scoreData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ payload }) => payload?.[0] ? (
                  <div className="glass-bright rounded-lg p-2 text-xs border border-slate-700/50">
                    <p className="text-white font-semibold">{payload[0].payload.name}</p>
                    <p style={{ color: payload[0].payload.color }}>Score: {payload[0].value}%</p>
                  </div>
                ) : null}
              />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {scoreData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1.5 mb-3">
        {filters.map(f => (
          <button key={f} onClick={() => setActiveFilter(f)}
            className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all font-medium ${
              activeFilter === f
                ? 'nav-active text-blue-400'
                : 'text-slate-400 border-slate-700/40 hover:text-white'
            }`}>
            {f}
          </button>
        ))}
      </div>

      {/* Anomaly cards */}
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-2xl mb-2">✅</p>
            <p className="text-sm text-slate-400">No anomalies at this severity</p>
          </div>
        ) : filtered.map((anomaly, i) => {
          const cfg = SEVERITY_CONFIG[anomaly.severity] || SEVERITY_CONFIG.MEDIUM
          const isOpen = expanded === i
          return (
            <div key={i}
              onClick={() => setExpanded(isOpen ? null : i)}
              className={`${cfg.bg} border ${cfg.border} rounded-xl p-3 cursor-pointer transition-all hover:brightness-110 ${cfg.glow}`}>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: cfg.dot,
                  boxShadow: `0 0 8px ${cfg.dot}88` }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white truncate">
                      {anomaly.hub_name} — <span className="text-slate-300">{anomaly.vaccine_type}</span>
                    </p>
                    <span className={`text-[10px] shrink-0 ${cfg.text} font-bold`}>{anomaly.severity}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <ScoreBar score={anomaly.anomaly_score}
                      color={anomaly.severity === 'CRITICAL' ? '#ef4444' : anomaly.severity === 'HIGH' ? '#f97316' : '#f59e0b'} />
                    <span className="text-[10px] text-slate-400">Score: {(anomaly.anomaly_score * 100).toFixed(0)}%</span>
                    <span className={`text-[10px] ${cfg.text}`}>{anomaly.detected_by}</span>
                  </div>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 pt-3 border-t border-slate-700/40 space-y-1.5 fade-in">
                  <div className="flex gap-4 text-[11px]">
                    <span className="text-slate-500">Doses: <span className="text-white">{anomaly.doses_available?.toLocaleString('en-IN')}</span></span>
                    <span className="text-slate-500">Expiry: <span className="text-amber-400">{anomaly.days_to_expiry}d</span></span>
                    <span className="text-slate-500">Recon Error: <span className="text-purple-400">{anomaly.reconstruction_error}</span></span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {(anomaly.reasons || []).map((r, j) => (
                      <span key={j} className="text-[10px] bg-slate-800/60 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700/50">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
