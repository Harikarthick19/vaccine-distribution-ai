import React, { useState } from 'react'
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const mean = payload.find(p => p.dataKey === 'mean')?.value
  const upper = payload.find(p => p.dataKey === 'upper')?.value
  const lower = payload.find(p => p.dataKey === 'lower')?.value
  const confidence = payload[0]?.payload?.confidence

  return (
    <div className="glass-bright rounded-xl p-3 border border-slate-600/40 shadow-xl text-xs">
      <p className="font-bold text-white mb-2">{label}</p>
      {mean !== undefined && (
        <p className="text-blue-400">Predicted: <span className="text-white font-semibold">{Number(mean).toLocaleString('en-IN')}</span></p>
      )}
      {upper !== undefined && lower !== undefined && (
        <p className="text-purple-400">Range: <span className="text-slate-300">{Number(lower).toLocaleString('en-IN')} – {Number(upper).toLocaleString('en-IN')}</span></p>
      )}
      {confidence !== undefined && (
        <p className="text-emerald-400 mt-1">Confidence: <span className="text-white font-semibold">{(confidence * 100).toFixed(0)}%</span></p>
      )}
    </div>
  )
}

export default function UncertaintyChart({ data, loading }) {
  const [showBands, setShowBands] = useState(true)
  const [selectedDistrict, setSelectedDistrict] = useState(0)

  if (loading) {
    return <div className="glass rounded-2xl p-5 h-80 skeleton" />
  }

  const datasets = data?.datasets || []
  const labels = data?.labels || []
  const confidence = data?.confidence || 0.87
  const ds = datasets[selectedDistrict] || datasets[0] || {}

  const chartData = labels.map((label, i) => ({
    label,
    mean: ds.data?.[i] || 0,
    upper: ds.upper_band?.[i] || 0,
    lower: ds.lower_band?.[i] || 0,
    confidence,
  }))

  const meanVal = ds.data ? Math.round(ds.data.reduce((a, b) => a + b, 0) / ds.data.length) : 0
  const spread = ds.upper_band && ds.lower_band
    ? Math.round((ds.upper_band[0] - ds.lower_band[0]))
    : 0

  return (
    <div className="glass rounded-2xl p-5 fade-in hover-lift">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">Demand Forecast with Uncertainty</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            LSTM + MC-Dropout • Avg <span className="text-blue-400 font-semibold">
              {meanVal.toLocaleString('en-IN')} ± {spread.toLocaleString('en-IN')}
            </span> •{' '}
            <span className="text-emerald-400 font-semibold">{(confidence * 100).toFixed(0)}% confidence</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowBands(b => !b)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
              showBands
                ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                : 'text-slate-400 border-slate-700 hover:text-white'
            }`}
          >
            {showBands ? '◉ Bands ON' : '○ Bands OFF'}
          </button>
        </div>
      </div>

      {/* District tabs */}
      {datasets.length > 1 && (
        <div className="flex gap-1 mb-4 overflow-x-auto pb-1">
          {datasets.map((d, i) => (
            <button
              key={i}
              onClick={() => setSelectedDistrict(i)}
              className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap transition-all border ${
                selectedDistrict === i
                  ? 'nav-active text-blue-400'
                  : 'text-slate-400 border-slate-700/50 hover:text-white'
              }`}
            >
              {d.district}
            </button>
          ))}
        </div>
      )}

      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="confBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="meanLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%"   stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false}
            tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v} />
          <Tooltip content={<CustomTooltip />} />

          {showBands && (
            <Area dataKey="upper" fill="url(#confBand)" stroke="transparent"
              name="Upper Band" legendType="none" />
          )}
          {showBands && (
            <Area dataKey="lower" fill="#060c1a" stroke="transparent"
              name="Lower Band" legendType="none" />
          )}

          <Line dataKey="mean" stroke="url(#meanLine)" strokeWidth={2.5}
            dot={{ r: 4, fill: '#60a5fa', strokeWidth: 0 }}
            activeDot={{ r: 6, fill: '#818cf8' }}
            name="Predicted Demand" />

          <ReferenceLine y={meanVal} stroke="#334155" strokeDasharray="4 4" />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Confidence bar */}
      <div className="mt-3 flex items-center gap-3">
        <span className="text-xs text-slate-500">Model Confidence</span>
        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${(confidence * 100).toFixed(0)}%`,
              background: `linear-gradient(90deg, ${confidence > 0.85 ? '#10b981' : confidence > 0.7 ? '#f59e0b' : '#ef4444'}, #3b82f6)`
            }}
          />
        </div>
        <span className="text-xs font-bold text-white">{(confidence * 100).toFixed(0)}%</span>
      </div>
    </div>
  )
}
