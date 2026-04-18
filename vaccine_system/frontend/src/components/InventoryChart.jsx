import React from 'react'
import PropTypes from 'prop-types'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend
} from 'recharts'

/**
 * InventoryChart — grouped bar chart showing stock levels vs capacity per hub.
 */
export default function InventoryChart({ data, loading }) {
  if (loading) {
    return (
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 h-72 animate-pulse" />
    )
  }

  if (!data?.hubs?.length) {
    return (
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 h-72 flex items-center justify-center">
        <p className="text-slate-500">No inventory data</p>
      </div>
    )
  }

  const chartData = data.hubs.map((hub) => ({
    name: hub.hub_name.replace(' Hub', ''),
    available: hub.available_stock,
    capacity: hub.capacity,
    pct: hub.stock_pct,
    color: hub.color,
    near_expiry: hub.near_expiry,
  }))

  const getBarColor = (pct) => {
    if (pct < 20) return '#ef4444'
    if (pct < 50) return '#f59e0b'
    return '#10b981'
  }

  return (
    <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Hub Inventory Levels</h3>
          <p className="text-xs text-slate-500">Available stock vs capacity</p>
        </div>
        <div className="flex gap-3">
          {[
            { color: '#10b981', label: '≥50%' },
            { color: '#f59e0b', label: '20-50%' },
            { color: '#ef4444', label: '<20%' },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded" style={{ background: l.color }} />
              <span className="text-xs text-slate-400">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={chartData} margin={{ top: 4, right: 10, left: 0, bottom: 40 }}
          barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }}
            angle={-30} textAnchor="end" tickLine={false} interval={0} />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
          <Tooltip
            contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }}
            labelStyle={{ color: '#f1f5f9', fontWeight: 600 }}
            formatter={(value, name) => [value.toLocaleString('en-IN') + ' doses', name === 'available' ? 'Available Stock' : 'Capacity']}
          />
          <Bar dataKey="capacity" name="capacity" fill="#334155" radius={[3, 3, 0, 0]} opacity={0.5} />
          <Bar dataKey="available" name="available" radius={[3, 3, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={index} fill={getBarColor(entry.pct)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Near-expiry callout */}
      {data.hubs.some((h) => h.near_expiry > 0) && (
        <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
          <p className="text-xs text-amber-400">
            ⚠️ {data.hubs.reduce((sum, h) => sum + h.near_expiry, 0).toLocaleString('en-IN')} doses
            across {data.hubs.filter((h) => h.near_expiry > 0).length} hubs are approaching expiry.
          </p>
        </div>
      )}
    </div>
  )
}

InventoryChart.propTypes = {
  data: PropTypes.shape({
    hubs: PropTypes.arrayOf(
      PropTypes.shape({
        hub_id: PropTypes.string,
        hub_name: PropTypes.string,
        available_stock: PropTypes.number,
        capacity: PropTypes.number,
        stock_pct: PropTypes.number,
        color: PropTypes.string,
        near_expiry: PropTypes.number,
      })
    ),
  }),
  loading: PropTypes.bool,
}

InventoryChart.defaultProps = {
  data: null,
  loading: false,
}
