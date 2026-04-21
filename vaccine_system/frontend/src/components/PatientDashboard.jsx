import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'

const SEVERITY_COLORS = {
  CRITICAL: { bg: 'bg-red-600/20', border: 'border-red-600/40', text: 'text-red-300', bar: '#ef4444' },
  HIGH:     { bg: 'bg-red-500/15', border: 'border-red-500/30', text: 'text-red-400',  bar: '#f97316' },
  MEDIUM:   { bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', bar: '#f59e0b' },
}

function RiskBadge({ risk }) {
  const cls = risk === 'HIGH' ? 'badge-high' : risk === 'MEDIUM' ? 'badge-medium' : 'badge-low'
  return <span className={`badge ${cls}`}>● {risk}</span>
}

function OverduePill({ severity }) {
  const cfg = SEVERITY_COLORS[severity] || SEVERITY_COLORS.MEDIUM
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${cfg.bg} ${cfg.border} ${cfg.text}`}>
      {severity}
    </span>
  )
}

export default function PatientDashboard({ data, loading }) {
  const [tab, setTab] = useState('overdue')

  if (loading || !data) {
    return (
      <div className="glass rounded-2xl p-5 space-y-4">
        <div className="h-5 w-40 skeleton rounded" />
        <div className="grid grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}
        </div>
        <div className="h-48 skeleton rounded-xl" />
      </div>
    )
  }

  const summary = data.summary || {}
  const overdue = data.overdue?.overdue_patients || []
  const highRisk = data.high_risk_groups?.groups || {}
  const missed = data.missed_vaccinations?.districts || []
  const reminders = data.reminders?.reminders_sample || []

  // District bar chart data
  const districtBar = Object.entries(data.overdue?.district_summary || {})
    .slice(0, 8)
    .map(([d, count]) => ({ district: d.substring(0, 8), count }))

  // High risk pie data
  const pieData = Object.entries(highRisk).map(([key, g]) => ({
    name: key === 'infants_under_1y' ? 'Infants <1y' :
          key === 'children_1_5y' ? 'Children 1-5y' : 'Elderly 60+',
    value: g.count,
  }))
  const PIE_COLORS = ['#60a5fa', '#34d399', '#f59e0b']

  const tabs = [
    { id: 'overdue',   label: '⏰ Overdue' },
    { id: 'highrisk',  label: '⚠ High Risk' },
    { id: 'missed',    label: '📍 Missed' },
    { id: 'reminders', label: '📱 Reminders' },
  ]

  return (
    <div className="glass rounded-2xl p-5 fade-in">
      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Patients Overdue', val: summary.total_patients_overdue || 0, cls: 'text-red-400',    sub: `${summary.critical_overdue || 0} critical` },
          { label: 'State Coverage',   val: `${summary.state_coverage_pct || 82.4}%`,cls:'text-emerald-400',sub:'vs 85% target' },
          { label: 'Missed Doses',     val: (summary.total_missed_doses || 0).toLocaleString('en-IN'), cls: 'text-amber-400', sub: 'last 12 months' },
          { label: 'High Risk',        val: (summary.high_risk_patients || 0).toLocaleString('en-IN'), cls: 'text-purple-400', sub: 'priority patients' },
        ].map(kpi => (
          <div key={kpi.label} className="glass-bright rounded-xl p-3 hover-lift">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">{kpi.label}</p>
            <p className={`text-xl font-bold mt-0.5 ${kpi.cls}`}>{kpi.val}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 mb-4 border-b border-slate-700/40">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`text-xs px-4 py-2 font-medium transition-all border-b-2 ${
              tab === t.id ? 'tab-active' : 'border-transparent text-slate-400 hover:text-white'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'overdue' && (
        <div className="fade-in space-y-3">
          {/* District bar */}
          {districtBar.length > 0 && (
            <div className="mb-3">
              <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-2">Overdue by District</p>
              <ResponsiveContainer width="100%" height={80}>
                <BarChart data={districtBar} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <XAxis dataKey="district" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f87171" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {/* Patient list */}
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {overdue.slice(0, 15).map((p, i) => {
              const cfg = SEVERITY_COLORS[p.severity] || SEVERITY_COLORS.MEDIUM
              return (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border ${cfg.bg} ${cfg.border}`}>
                  <div className="w-8 h-8 rounded-full bg-slate-700/60 flex items-center justify-center text-sm shrink-0">
                    👶
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white">{p.name} <span className="text-slate-400 font-normal">• {p.age_months}mo</span></p>
                    <p className="text-[10px] text-slate-500">{p.district} • Due: <span className="text-amber-400">{p.next_vaccine_due}</span></p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <OverduePill severity={p.severity} />
                    <p className={`text-[10px] font-semibold ${cfg.text}`}>{p.overdue_days}d overdue</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'highrisk' && (
        <div className="fade-in">
          <div className="flex items-center gap-6 mb-4">
            <div className="w-40 h-40">
              <PieChart width={160} height={160}>
                <Pie data={pieData} cx={75} cy={75} innerRadius={45} outerRadius={72}
                  dataKey="value" strokeWidth={0}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
                <Tooltip formatter={(val) => val.toLocaleString('en-IN')} />
              </PieChart>
            </div>
            <div className="space-y-3 flex-1">
              {Object.entries(highRisk).map(([key, group], i) => (
                <div key={key} className="glass-bright rounded-xl p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {key === 'infants_under_1y' ? '👶 Infants < 1y' :
                         key === 'children_1_5y' ? '🧒 Children 1–5y' : '👴 Elderly 60+'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{group.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold" style={{ color: PIE_COLORS[i] }}>
                        {group.count?.toLocaleString('en-IN')}
                      </p>
                      <RiskBadge risk={group.priority} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'missed' && (
        <div className="fade-in space-y-2 max-h-72 overflow-y-auto pr-1">
          {missed.slice(0, 15).map((d, i) => (
            <div key={i} className="flex items-center gap-3 p-2.5 glass-bright rounded-xl hover:bg-slate-700/30 transition-all">
              <span className="text-xs font-semibold text-white w-28 truncate">{d.district}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full rounded-full"
                      style={{ width: `${d.coverage_pct}%`,
                        background: d.risk === 'HIGH' ? '#ef4444' : d.risk === 'MEDIUM' ? '#f59e0b' : '#10b981' }} />
                  </div>
                  <span className="text-xs text-slate-400 w-10">{d.coverage_pct}%</span>
                </div>
              </div>
              <span className="text-xs text-red-400 font-semibold w-20 text-right">
                −{d.missed?.toLocaleString('en-IN')}
              </span>
              <RiskBadge risk={d.risk} />
            </div>
          ))}
        </div>
      )}

      {tab === 'reminders' && (
        <div className="fade-in space-y-2 max-h-72 overflow-y-auto pr-1">
          <div className="flex gap-3 mb-3">
            <div className="glass-bright rounded-lg px-3 py-2 text-center">
              <p className="text-sm font-bold text-blue-400">{data.reminders?.total_reminders || 0}</p>
              <p className="text-[10px] text-slate-500">Total</p>
            </div>
            <div className="glass-bright rounded-lg px-3 py-2 text-center">
              <p className="text-sm font-bold text-emerald-400">{data.reminders?.sent || 0}</p>
              <p className="text-[10px] text-slate-500">Sent</p>
            </div>
            <div className="glass-bright rounded-lg px-3 py-2 text-center">
              <p className="text-sm font-bold text-amber-400">{data.reminders?.pending || 0}</p>
              <p className="text-[10px] text-slate-500">Pending</p>
            </div>
          </div>
          {reminders.slice(0, 12).map((r, i) => (
            <div key={i} className="p-3 glass-bright rounded-xl border border-slate-700/30">
              <div className="flex justify-between items-start gap-2">
                <p className="text-xs text-slate-300 leading-snug flex-1">{r.message}</p>
                <span className={`badge shrink-0 ${
                  r.status === 'QUEUED' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                  'bg-green-500/20 text-green-400 border-green-500/30'
                } border`}>{r.status}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">📱 SMS • {r.district}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
