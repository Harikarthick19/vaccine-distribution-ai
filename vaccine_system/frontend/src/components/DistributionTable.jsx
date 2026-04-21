import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { confirmDispatch } from '../services/api'
import { useAuth } from '../context/AuthContext'

const PRIORITY_STYLES = {
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
}

/**
 * DistributionTable — displays the RL-generated dispatch plan in a sortable table.
 */
export default function DistributionTable({ plan, loading, onConfirm }) {
  const { user } = useAuth();
  const [sortKey, setSortKey] = useState('priority')
  const [confirming, setConfirming] = useState(null)
  const [confirmed, setConfirmed] = useState(new Set())
  const [toast, setToast] = useState(null)

  // RBAC: Only admin and logistics_officer can confirm dispatch
  const canConfirm = user?.role === 'admin' || user?.role === 'logistics_officer';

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
    if (!canConfirm) return;
    
    setConfirming(order.hub_id + order.destination_district)
    try {
      await confirmDispatch({
        hub_id: order.hub_id,
        destination_district: order.destination_district,
        vaccine_type: order.vaccine_type,
        doses: order.doses,
        confirmed_by: user?.email || 'authenticated_user',
      })
      setConfirmed((prev) => new Set([...prev, order.hub_id + order.destination_district]))
      setToast({ msg: `✅ Dispatched ${order.doses.toLocaleString()} doses to ${order.destination_district}`, type: 'success' })
      setTimeout(() => setToast(null), 4000)
      if (onConfirm) onConfirm(order)
    } catch (e) {
      setToast({ msg: `❌ ${e.response?.data?.detail || 'Confirmation failed'}`, type: 'error' })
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
        <div className={`fixed top-4 right-4 z-[9999] px-5 py-3 rounded-lg text-sm font-medium shadow-xl transition-all ${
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
          {!canConfirm && (
            <span className="text-[10px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest mr-2">
              Viewing Only
            </span>
          )}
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

      <div className="overflow-x-auto scrollbar-hide">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/50">
              {COLS.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-slate-300"
                  onClick={() => col.sortable && setSortKey(col.key)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && sortKey === col.key && <span className="text-blue-400">↓</span>}
                  </div>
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
                  className={`border-b border-white/5 hover:bg-white/2 transition-colors ${
                    isConfirmed ? 'opacity-40' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-[11px] font-mono text-slate-500">{order.hub_id}</td>
                  <td className="px-4 py-3 font-bold text-white text-[12px]">{order.destination_district}</td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] bg-slate-800/80 text-slate-400 px-2 py-0.5 rounded font-bold tracking-widest border border-white/5">
                      {order.vaccine_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-black text-white text-[12px]">
                    {order.doses?.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-black uppercase tracking-widest ${PRIORITY_STYLES[order.priority] ?? 'text-slate-500'}`}>
                      {order.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400 font-medium text-[11px]">
                    {order.estimated_days === 1 ? 'TODAY' : `IN ${order.estimated_days} DAYS`}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-slate-500 max-w-48 truncate italic" title={order.reason}>
                    {order.reason}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleConfirm(order)}
                      disabled={isConfirmed || confirming === key || !canConfirm}
                      className={`text-[10px] px-3 py-1.5 rounded-lg font-black uppercase tracking-widest transition-all ${
                        isConfirmed
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-not-allowed shadow-[0_0_8px_rgba(16,185,129,0.1)]'
                          : !canConfirm
                          ? 'bg-slate-800/50 text-slate-600 border border-white/5 cursor-not-allowed opacity-50'
                          : 'bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 hover:border-blue-500/40'
                      }`}
                    >
                      {isConfirmed ? 'CONFIRMED' : confirming === key ? '...' : 'DISPATCH'}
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
