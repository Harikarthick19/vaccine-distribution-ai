import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { confirmDispatch } from '../services/api'

const PRIORITY_STYLES = {
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
}

/**
 * DistributionTable — displays the RL-generated dispatch plan in a sortable table.
 */
export default function DistributionTable({ plan, loading, onConfirm }) {
  const [sortKey, setSortKey] = useState('priority')
  const [confirming, setConfirming] = useState(null)
  const [confirmed, setConfirmed] = useState(new Set())
  const [toast, setToast] = useState(null)

  if (loading) {
    return (
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5 animate-pulse h-64" />
    )
  }

  const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 }
  const sorted = [...(plan || [])].sort((a, b) =>
    sortKey === 'priority'
      ? (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3)
      : sortKey === 'doses'
      ? b.doses - a.doses
      : a.destination_district?.localeCompare(b.destination_district)
  )

  const handleConfirm = async (order) => {
    setConfirming(order.hub_id + order.destination_district)
    try {
      await confirmDispatch({
        hub_id: order.hub_id,
        destination_district: order.destination_district,
        vaccine_type: order.vaccine_type,
        doses: order.doses,
        confirmed_by: 'logistics_officer',
      })
      setConfirmed((prev) => new Set([...prev, order.hub_id + order.destination_district]))
      setToast({ msg: `✅ Dispatched ${order.doses.toLocaleString()} doses to ${order.destination_district}`, type: 'success' })
      setTimeout(() => setToast(null), 4000)
      if (onConfirm) onConfirm(order)
    } catch {
      setToast({ msg: '❌ Confirmation failed. Please retry.', type: 'error' })
      setTimeout(() => setToast(null), 4000)
    }
    setConfirming(null)
  }

  const COLS = [
    { key: 'hub_id', label: 'Hub' },
    { key: 'destination_district', label: 'District', sortable: true },
    { key: 'vaccine_type', label: 'Vaccine' },
    { key: 'doses', label: 'Doses', sortable: true },
    { key: 'priority', label: 'Priority', sortable: true },
    { key: 'estimated_days', label: 'Est. Delivery' },
    { key: 'reason', label: 'Reason' },
    { key: 'action', label: 'Action' },
  ]

  return (
    <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl overflow-hidden fade-in">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg text-sm font-medium shadow-xl transition-all ${
          toast.type === 'success' ? 'bg-green-500/20 border border-green-500/40 text-green-300' : 'bg-red-500/20 border border-red-500/40 text-red-300'
        }`}>
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-700/50">
        <div>
          <h3 className="text-base font-semibold text-white">RL Dispatch Plan</h3>
          <p className="text-xs text-slate-500">PPO-optimized • {plan?.length ?? 0} orders</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Sort:</span>
          {['priority', 'doses', 'destination_district'].map((k) => (
            <button
              key={k}
              onClick={() => setSortKey(k)}
              className={`text-xs px-2 py-1 rounded transition-all ${
                sortKey === k ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {k === 'destination_district' ? 'District' : k.charAt(0).toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/50">
              {COLS.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide cursor-pointer hover:text-slate-300"
                  onClick={() => col.sortable && setSortKey(col.key)}
                >
                  {col.label}
                  {col.sortable && sortKey === col.key && <span className="ml-1 text-blue-400">↓</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((order, i) => {
              const key = order.hub_id + order.destination_district
              const isConfirmed = confirmed.has(key)
              return (
                <tr
                  key={i}
                  className={`border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors ${
                    isConfirmed ? 'opacity-50' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-xs font-mono text-slate-400">{order.hub_id}</td>
                  <td className="px-4 py-3 font-semibold text-white">{order.destination_district}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-slate-700/50 text-slate-300 px-2 py-0.5 rounded font-mono">
                      {order.vaccine_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-white">
                    {order.doses?.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <span className={PRIORITY_STYLES[order.priority] ?? 'badge-low'}>
                      {order.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs">
                    {order.estimated_days === 1 ? 'Today' : `${order.estimated_days} days`}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400 max-w-48 truncate" title={order.reason}>
                    {order.reason}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleConfirm(order)}
                      disabled={isConfirmed || confirming === key}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
                        isConfirmed
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30 cursor-not-allowed'
                          : 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/30 hover:border-blue-400/60'
                      }`}
                    >
                      {isConfirmed ? '✓ Done' : confirming === key ? '...' : 'Confirm'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

DistributionTable.propTypes = {
  plan: PropTypes.arrayOf(
    PropTypes.shape({
      hub_id: PropTypes.string,
      hub_name: PropTypes.string,
      destination_district: PropTypes.string,
      vaccine_type: PropTypes.string,
      doses: PropTypes.number,
      priority: PropTypes.string,
      estimated_days: PropTypes.number,
      reason: PropTypes.string,
    })
  ),
  loading: PropTypes.bool,
  onConfirm: PropTypes.func,
}

DistributionTable.defaultProps = {
  plan: [],
  loading: false,
  onConfirm: null,
}
