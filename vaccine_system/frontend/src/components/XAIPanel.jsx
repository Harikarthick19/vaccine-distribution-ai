import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts'

const FEATURE_COLORS = {
  'Population Density':  '#60a5fa',
  'Disease Incidence':   '#f87171',
  'Birth Rate':          '#34d399',
  'Seasonal Index':      '#fbbf24',
  'Historical Demand':   '#a78bfa',
  'Coverage Gap':        '#fb923c',
  'Distance to Hub':     '#38bdf8',
  'Economic Index':      '#4ade80',
}

function FeatureBar({ feature, contribution, direction }) {
  const color = FEATURE_COLORS[feature] || '#6b7280'
  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] text-slate-400 w-36 shrink-0 truncate" title={feature}>{feature}</span>
      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(contribution, 100)}%`, background: color }}
        />
      </div>
      <span className="text-xs font-semibold w-10 text-right" style={{ color }}>{contribution.toFixed(1)}%</span>
    </div>
  )
}

export default function XAIPanel({ data, loading }) {
  const [selectedDistrict, setSelectedDistrict] = useState(0)

  if (loading) {
    return (
      <div className="glass rounded-2xl p-5 space-y-3">
        <div className="h-5 w-48 skeleton rounded" />
        {[...Array(5)].map((_, i) => <div key={i} className="h-8 skeleton rounded-lg" />)}
      </div>
    )
  }

  const explanations = data?.district_explanations || []
  const globalImportance = data?.global_feature_importance || {}
  const districts = explanations.map(e => e.district)
  const current = explanations[selectedDistrict] || {}

  const globalData = Object.entries(globalImportance).map(([feat, val]) => ({
    feature: feat.split(' ').map(w => w[0]).join(''),  // Abbreviate for chart
    fullName: feat,
    value: val,
    color: FEATURE_COLORS[feat] || '#6b7280'
  })).sort((a, b) => b.value - a.value)

  return (
    <div className="glass rounded-2xl p-5 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">Explainable AI (XAI)</h3>
          <p className="text-xs text-slate-500 mt-0.5">{data?.xai_method || 'Gradient-weighted Feature Attribution'}</p>
        </div>
        <span className="text-[10px] bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full font-semibold">
          {data?.model || 'LSTM + Attention'}
        </span>
      </div>

      {/* Global importance chart */}
      <div className="mb-4">
        <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">Global Feature Importance</p>
        <ResponsiveContainer width="100%" height={90}>
          <BarChart data={globalData} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
            <XAxis type="number" domain={[0, 25]} tick={false} axisLine={false} />
            <YAxis dataKey="feature" type="category" tick={{ fill: '#64748b', fontSize: 10 }}
              axisLine={false} tickLine={false} width={28} />
            <Tooltip content={({ payload }) => payload?.[0] ? (
              <div className="glass-bright rounded-lg p-2 text-xs border border-slate-700/50">
                <p className="text-white">{payload[0].payload.fullName}</p>
                <p style={{ color: payload[0].payload.color }}>
                  Importance: {payload[0].value.toFixed(1)}%
                </p>
              </div>
            ) : null} />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={8}>
              <LabelList dataKey="value" position="right"
                formatter={v => `${v.toFixed(0)}%`}
                style={{ fill: '#94a3b8', fontSize: 10 }} />
              {globalData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="divider my-4" />

      {/* District selector */}
      <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">District Breakdown</p>
      <div className="flex gap-1 flex-wrap mb-4">
        {districts.map((d, i) => (
          <button key={i} onClick={() => setSelectedDistrict(i)}
            className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
              selectedDistrict === i
                ? 'nav-active text-blue-400'
                : 'text-slate-400 border-slate-700/40 hover:text-white'
            }`}>
            {d}
          </button>
        ))}
      </div>

      {current.district && (
        <div className="fade-in">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-bold text-white">{current.district}</p>
              <p className="text-xs text-slate-500">
                Demand: <span className="text-blue-400 font-semibold">
                  {current.predicted_demand?.toLocaleString('en-IN')} doses
                </span> •{' '}
                Confidence: <span className="text-emerald-400 font-semibold">
                  {((current.confidence || 0.87) * 100).toFixed(0)}%
                </span>
              </p>
            </div>
          </div>

          {/* Explanation text */}
          <div className="glass-bright rounded-xl p-3 mb-3 border border-slate-700/30">
            <p className="text-xs text-slate-300 leading-relaxed">{current.explanation}</p>
          </div>

          {/* Feature bars */}
          <div className="space-y-2">
            {(current.feature_importance || []).slice(0, 6).map((feat, i) => (
              <FeatureBar key={i}
                feature={feat.feature}
                contribution={feat.contribution_pct}
                direction={feat.direction} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
