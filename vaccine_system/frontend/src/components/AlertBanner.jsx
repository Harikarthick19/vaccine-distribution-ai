import React, { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'

/**
 * AlertBanner — scrolling banner of active system alerts with severity styling.
 */
export default function AlertBanner({ alerts, loading }) {
  const scrollRef = useRef(null)

  useEffect(() => {
    if (!scrollRef.current || !alerts?.length) return
    const el = scrollRef.current
    let pos = el.scrollWidth / 2
    const speed = 0.6
    let animId

    const tick = () => {
      pos -= speed
      if (pos <= 0) pos = el.scrollWidth / 2
      el.scrollLeft = pos
      animId = requestAnimationFrame(tick)
    }
    animId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animId)
  }, [alerts])

  if (loading) {
    return <div className="h-12 bg-[#1e293b] rounded-xl animate-pulse mb-6" />
  }

  if (!alerts?.length) {
    return (
      <div className="h-12 bg-[#1e293b] border border-slate-700/50 rounded-xl flex items-center px-5 mb-6">
        <span className="text-sm text-green-400">✅ No active alerts — System operating normally</span>
      </div>
    )
  }

  const getBg = (severity) => {
    if (severity === 'CRITICAL') return 'bg-red-600/20 border-red-600/40'
    if (severity === 'HIGH') return 'bg-red-500/10 border-red-500/30'
    return 'bg-amber-500/10 border-amber-500/30'
  }
  const getTextColor = (severity) => {
    if (severity === 'CRITICAL') return 'text-red-300'
    if (severity === 'HIGH') return 'text-red-400'
    return 'text-amber-400'
  }

  return (
    <div className={`mb-6 border rounded-xl overflow-hidden ${alerts[0]?.severity === 'CRITICAL' ? 'border-red-600/40 bg-red-600/10' : 'border-amber-500/30 bg-amber-500/5'}`}>
      <div className="flex items-center">
        <div className={`px-4 py-3 text-xs font-bold uppercase tracking-widest shrink-0 border-r ${alerts[0]?.severity === 'CRITICAL' ? 'border-red-600/30 text-red-400 bg-red-600/20' : 'border-amber-500/20 text-amber-400'}`}>
          🔔 ALERTS ({alerts.length})
        </div>
        <div
          ref={scrollRef}
          className="overflow-hidden flex gap-8 flex-1 py-3 px-6"
          style={{ scrollBehavior: 'auto', whiteSpace: 'nowrap' }}
        >
          {[...alerts, ...alerts].map((alert, i) => (
            <span
              key={i}
              className={`inline-flex items-center gap-2 text-sm font-medium flex-shrink-0 ${getTextColor(alert.severity)}`}
            >
              <span className={`inline-block w-2 h-2 rounded-full ${alert.severity === 'CRITICAL' ? 'bg-red-500 animate-ping' : alert.severity === 'HIGH' ? 'bg-red-400' : 'bg-amber-400'}`} />
              {alert.message}
              <span className="mx-4 text-slate-600">|</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

AlertBanner.propTypes = {
  alerts: PropTypes.arrayOf(
    PropTypes.shape({
      alert_id: PropTypes.string,
      type: PropTypes.string,
      severity: PropTypes.string,
      message: PropTypes.string,
    })
  ),
  loading: PropTypes.bool,
}

AlertBanner.defaultProps = {
  alerts: [],
  loading: false,
}
