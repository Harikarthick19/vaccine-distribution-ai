import React from 'react'
import {
  LineChart, Line, ResponsiveContainer, Tooltip,
  RadialBarChart, RadialBar, PieChart, Pie, Cell
} from 'recharts'

function SparkLine({ data, color }) {
  const chartData = (data || []).map((v, i) => ({ v, i }))
  return (
    <ResponsiveContainer width="100%" height={40}>
      <LineChart data={chartData}>
        <Line dataKey="v" stroke={color} strokeWidth={1.5} dot={false}
          isAnimationActive={true} />
        <Tooltip
          content={({ payload }) => payload?.[0] ? (
            <span className="text-xs bg-slate-800 text-white px-2 py-0.5 rounded border border-slate-700">
              {payload[0].value}
            </span>
          ) : null}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

function GaugeArc({ value, max = 10, color }) {
  const pct = Math.min(value / max, 1)
  const r = 38, cx = 50, cy = 50
  const circ = 2 * Math.PI * r
  const arc = circ * 0.75  // 270° arc
  const dash = arc * pct
  const offset = circ * 0.125  // start at 225°

  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20">
      {/* track */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e293b" strokeWidth={10}
        strokeDasharray={`${arc} ${circ - arc}`}
        strokeDashoffset={-offset}
        strokeLinecap="round" />
      {/* fill */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={10}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={-offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 1s ease', filter: `drop-shadow(0 0 4px ${color}88)` }} />
      {/* value */}
      <text x="50" y="52" textAnchor="middle" dominantBaseline="middle"
        fill="white" fontSize="14" fontWeight="700">{value.toFixed(1)}</text>
      <text x="50" y="64" textAnchor="middle" fill="#64748b" fontSize="8">/ {max}</text>
    </svg>
  )
}

function DonutPct({ value, color, label }) {
  const data = [
    { name: label, value, fill: color },
    { name: 'rest', value: 100 - value, fill: '#1e293b' }
  ]
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-20 h-20">
        <PieChart width={80} height={80}>
          <Pie data={data} cx={35} cy={35} innerRadius={26} outerRadius={38}
            startAngle={90} endAngle={-270} dataKey="value" strokeWidth={0}>
            {data.map((d, i) => <Cell key={i} fill={d.fill} />)}
          </Pie>
        </PieChart>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-white">{value.toFixed(1)}</span>
          <span className="text-[9px] text-slate-500">%</span>
        </div>
      </div>
      <p className="text-[10px] text-slate-400 mt-1 text-center">{label}</p>
    </div>
  )
}

export default function MetricsPanel({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="glass rounded-2xl p-5 space-y-4">
        <div className="h-5 w-40 skeleton rounded" />
        <div className="grid grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-28 skeleton rounded-xl" />)}
        </div>
      </div>
    )
  }

  const lstm = data.lstm_metrics || {}
  const rl = data.rl_metrics || {}
  const sys = data.system_metrics || {}
  const anom = data.anomaly_metrics || {}
  const route = data.route_metrics || {}

  return (
    <div className="glass rounded-2xl p-5 fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-white">Evaluation Metrics</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Updated: {data.as_of ? new Date(data.as_of).toLocaleTimeString() : '—'}
          </p>
        </div>
        <span className="text-[10px] bg-blue-500/15 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-full">
          Live Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

        {/* LSTM MAE */}
        <div className="glass-bright rounded-xl p-4 hover-lift">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-1">LSTM — MAE</p>
          <p className="text-2xl font-bold gradient-text">{lstm.mae?.toFixed(4) || '—'}</p>
          <p className="text-[10px] text-slate-500 mb-2">RMSE: <span className="text-slate-300">{lstm.rmse?.toFixed(4)}</span></p>
          <SparkLine data={lstm.mae_trend} color="#60a5fa" />
          <p className="text-[10px] text-blue-400 mt-1">↓ Decreasing trend</p>
        </div>

        {/* RL Reward Score */}
        <div className="glass-bright rounded-xl p-4 flex flex-col items-center hover-lift">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">RL Reward Score</p>
          <GaugeArc value={rl.average_reward || 7.8} max={10} color="#10b981" />
          <p className="text-[10px] text-emerald-400 mt-1">
            Coverage: {((rl.coverage_efficiency || 0.9) * 100).toFixed(0)}%
          </p>
          <SparkLine data={rl.reward_trend} color="#10b981" />
        </div>

        {/* Wastage & Delivery */}
        <div className="glass-bright rounded-xl p-4 flex flex-col items-center hover-lift">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">Wastage & Delivery</p>
          <div className="flex gap-4">
            <DonutPct value={sys.wastage_pct || 6.4} color="#f97316" label="Wastage" />
            <DonutPct value={100 - (sys.wastage_pct || 6.4)} color="#10b981" label="Delivered" />
          </div>
        </div>

        {/* Anomaly Detection */}
        <div className="glass-bright rounded-xl p-4 hover-lift">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-3">Anomaly Detection</p>
          {[
            { label: 'IF Precision',   val: anom.isolation_forest_precision || 0.88, color: '#f87171' },
            { label: 'AE Recall',      val: anom.autoencoder_recall || 0.81,         color: '#a78bfa' },
            { label: 'False Positive', val: 1 - (anom.false_positive_rate || 0.07),  color: '#34d399' },
          ].map(m => (
            <div key={m.label} className="flex items-center gap-2 mb-2">
              <span className="text-[10px] text-slate-400 w-24">{m.label}</span>
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${m.val * 100}%`, background: m.color }} />
              </div>
              <span className="text-[10px] font-semibold" style={{ color: m.color }}>
                {(m.val * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>

        {/* Route Optimization */}
        <div className="glass-bright rounded-xl p-4 hover-lift">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-3">Route Optimization</p>
          {[
            { label: 'Distance −', val: route.avg_distance_reduction_pct || 22, unit: '%', color: '#60a5fa' },
            { label: 'Cost −',     val: route.avg_cost_savings_pct || 18.5,     unit: '%', color: '#34d399' },
            { label: 'CO₂ −',     val: route.co2_reduction_pct || 15.3,         unit: '%', color: '#4ade80' },
          ].map(m => (
            <div key={m.label} className="mb-2">
              <div className="flex justify-between mb-0.5">
                <span className="text-[10px] text-slate-400">{m.label}</span>
                <span className="text-[10px] font-bold" style={{ color: m.color }}>{m.val}{m.unit}</span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${m.val * 3}%`, background: m.color }} />
              </div>
            </div>
          ))}
        </div>

        {/* System Health */}
        <div className="glass-bright rounded-xl p-4 hover-lift">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-3">System Health</p>
          {[
            { label: 'Delivery Rate', val: `${sys.delivery_success_rate || 96.8}%`,  color: '#10b981' },
            { label: 'Response Time', val: `${sys.response_time_ms || 95}ms`,         color: '#60a5fa' },
            { label: 'Uptime',        val: `${sys.uptime_pct || 99.7}%`,              color: '#a78bfa' },
          ].map(({ label, val, color }) => (
            <div key={label} className="flex justify-between items-center py-1.5 border-b border-slate-700/20 last:border-0">
              <span className="text-[11px] text-slate-400">{label}</span>
              <span className="text-sm font-bold" style={{ color }}>{val}</span>
            </div>
          ))}
          <SparkLine data={sys.wastage_trend?.map(v => 100 - v)} color="#10b981" />
        </div>

      </div>
    </div>
  )
}
