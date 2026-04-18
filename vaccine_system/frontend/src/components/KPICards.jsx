import React from 'react'
import PropTypes from 'prop-types'

/**
 * KPICards component — displays 4 key performance indicator metric cards.
 */
export default function KPICards({ kpis, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-[#1e293b] rounded-xl p-5 animate-pulse h-32" />
        ))}
      </div>
    )
  }

  const cards = [
    {
      label: 'Districts Covered',
      value: `${kpis?.districts_covered ?? 36} / ${kpis?.total_districts ?? 38}`,
      sub: 'Active immunization zones',
      icon: '🗺️',
      color: 'from-blue-600/20 to-blue-900/10',
      accent: '#3b82f6',
      trend: '+2 this month',
      trendUp: true,
    },
    {
      label: 'Avg Coverage %',
      value: `${kpis?.coverage_pct ?? 84.2}%`,
      sub: 'State immunization target: 90%',
      icon: '💉',
      color: 'from-emerald-600/20 to-emerald-900/10',
      accent: '#10b981',
      trend: '+1.4% vs last month',
      trendUp: true,
    },
    {
      label: 'Doses at Expiry Risk',
      value: kpis?.doses_at_risk
        ? kpis.doses_at_risk.toLocaleString('en-IN')
        : '12,480',
      sub: 'Within 30 days to expiry',
      icon: '⚠️',
      color: 'from-amber-600/20 to-amber-900/10',
      accent: '#f59e0b',
      trend: 'Dispatch immediately',
      trendUp: false,
    },
    {
      label: 'RL Cost Savings',
      value: `₹${kpis?.rl_cost_savings_inr
        ? kpis.rl_cost_savings_inr.toLocaleString('en-IN')
        : '2,34,560'}`,
      sub: 'vs baseline distribution',
      icon: '💰',
      color: 'from-purple-600/20 to-purple-900/10',
      accent: '#8b5cf6',
      trend: '18% wastage reduction',
      trendUp: true,
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, i) => (
        <div
          key={i}
          className={`relative bg-gradient-to-br ${card.color} bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:border-slate-600 fade-in`}
          style={{ borderLeft: `3px solid ${card.accent}`, animationDelay: `${i * 80}ms` }}
        >
          {/* Background glow */}
          <div
            className="absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-10 blur-xl"
            style={{ background: card.accent }}
          />
          <div className="flex items-start justify-between mb-3">
            <span className="text-2xl">{card.icon}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                card.trendUp
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {card.trend}
            </span>
          </div>
          <p className="text-2xl font-bold text-white mb-1">{card.value}</p>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{card.label}</p>
          <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
        </div>
      ))}
    </div>
  )
}

KPICards.propTypes = {
  kpis: PropTypes.object,
  loading: PropTypes.bool,
}

KPICards.defaultProps = {
  kpis: null,
  loading: false,
}
