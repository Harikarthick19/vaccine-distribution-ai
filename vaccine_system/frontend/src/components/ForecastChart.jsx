import React, { useState } from 'react'
import PropTypes from 'prop-types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine, Area, ComposedChart
} from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

/**
 * ForecastChart — Recharts line chart with confidence bands for demand forecasting.
 */
export default function ForecastChart({ data, loading }) {
  const [activeDistricts, setActiveDistricts] = useState(null)

  if (loading) {
    return (
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 h-80 animate-pulse flex items-center justify-center">
        <p className="text-slate-500">Loading forecast...</p>
      </div>
    )
  }

  if (!data?.datasets?.length) {
    return (
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 h-80 flex items-center justify-center">
        <p className="text-slate-500">No forecast data available</p>
      </div>
    )
  }

  // Build chart data
  const chartData = data.labels.map((label, idx) => {
    const point = { month: label }
    data.datasets.forEach((ds) => {
      point[ds.district] = ds.data[idx]
      point[`${ds.district}_lower`] = ds.lower_band?.[idx]
      point[`${ds.district}_upper`] = ds.upper_band?.[idx]
    })
    return point
  })

  const toggleDistrict = (district) => {
    setActiveDistricts((prev) => {
      if (!prev) return [district]
      return prev.includes(district)
        ? prev.filter((d) => d !== district)
        : [...prev, district]
    })
  }

  const isVisible = (district) => !activeDistricts || activeDistricts.includes(district)

  return (
    <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Demand Forecast</h3>
          <p className="text-xs text-slate-500">Top-5 districts • Next 6 months</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span className="text-xs text-blue-400 font-medium">
            Confidence: {((data.confidence ?? 0.87) * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* District toggles */}
      <div className="flex flex-wrap gap-2 mb-4">
        {data.datasets.map((ds, i) => (
          <button
            key={ds.district}
            onClick={() => toggleDistrict(ds.district)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition-all duration-200 ${
              isVisible(ds.district)
                ? 'border-transparent text-white'
                : 'border-slate-600 text-slate-500 bg-transparent'
            }`}
            style={isVisible(ds.district) ? { background: COLORS[i] + '33', borderColor: COLORS[i] + '66' } : {}}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: COLORS[i] }} />
            {ds.district}
          </button>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData} margin={{ top: 4, right: 20, left: 0, bottom: 4 }}>
          <defs>
            {data.datasets.map((ds, i) => (
              <linearGradient key={ds.district} id={`grad_${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS[i]} stopOpacity={0.15} />
                <stop offset="95%" stopColor={COLORS[i]} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`} />
          <Tooltip
            contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }}
            labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
            itemStyle={{ color: '#94a3b8' }}
            formatter={(value, name) => {
              const district = name.replace('_lower', '').replace('_upper', '')
              return [value?.toLocaleString('en-IN') + ' doses', district]
            }}
          />
          <Legend wrapperStyle={{ display: 'none' }} />
          {data.datasets.map((ds, i) =>
            isVisible(ds.district) ? (
              <React.Fragment key={ds.district}>
                <Area
                  type="monotone"
                  dataKey={`${ds.district}_upper`}
                  fill={`url(#grad_${i})`}
                  stroke="none"
                  legendType="none"
                />
                <Area
                  type="monotone"
                  dataKey={`${ds.district}_lower`}
                  fill="#0f172a"
                  stroke="none"
                  legendType="none"
                />
                <Line
                  type="monotone"
                  dataKey={ds.district}
                  stroke={COLORS[i]}
                  strokeWidth={2}
                  dot={{ fill: COLORS[i], r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </React.Fragment>
            ) : null
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

ForecastChart.propTypes = {
  data: PropTypes.shape({
    labels: PropTypes.arrayOf(PropTypes.string),
    confidence: PropTypes.number,
    datasets: PropTypes.arrayOf(
      PropTypes.shape({
        district: PropTypes.string,
        color: PropTypes.string,
        data: PropTypes.arrayOf(PropTypes.number),
        lower_band: PropTypes.arrayOf(PropTypes.number),
        upper_band: PropTypes.arrayOf(PropTypes.number),
      })
    ),
  }),
  loading: PropTypes.bool,
}

ForecastChart.defaultProps = {
  data: null,
  loading: false,
}
