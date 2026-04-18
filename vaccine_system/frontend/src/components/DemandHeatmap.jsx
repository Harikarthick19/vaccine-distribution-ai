import React, { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'

/**
 * DemandHeatmap — Leaflet map showing district demand levels as colored circle markers.
 * Falls back gracefully if Leaflet is not available.
 */
export default function DemandHeatmap({ districts, loading }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersRef = useRef([])

  const getRiskColor = (riskLevel, coveragePct) => {
    if (riskLevel === 'HIGH' || coveragePct < 75) return '#ef4444'
    if (riskLevel === 'MEDIUM' || coveragePct < 85) return '#f59e0b'
    return '#10b981'
  }

  useEffect(() => {
    if (loading || !districts?.length) return

    const initMap = async () => {
      try {
        const L = (await import('leaflet')).default

        if (!mapInstanceRef.current && mapRef.current) {
          mapInstanceRef.current = L.map(mapRef.current, {
            center: [10.8505, 78.6677],
            zoom: 7,
            zoomControl: true,
            attributionControl: false,
          })

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            opacity: 0.6,
          }).addTo(mapInstanceRef.current)
        }

        // Clear existing markers
        markersRef.current.forEach((m) => m.remove())
        markersRef.current = []

        districts.forEach((d) => {
          const color = getRiskColor(d.risk_level, d.coverage_pct)
          const radius = Math.max(12000, (d.predicted_demand / 100))

          const circle = L.circle([d.latitude, d.longitude], {
            color: color,
            fillColor: color,
            fillOpacity: 0.45,
            weight: 2,
            radius: radius,
          })
            .bindPopup(`
              <div style="font-family:Inter,sans-serif;min-width:180px">
                <p style="font-size:14px;font-weight:700;color:#f1f5f9;margin:0 0 8px">${d.district}</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:12px">
                  <span style="color:#94a3b8">Coverage</span>
                  <span style="color:#e2e8f0;font-weight:600">${d.coverage_pct}%</span>
                  <span style="color:#94a3b8">Predicted</span>
                  <span style="color:#e2e8f0;font-weight:600">${d.predicted_demand?.toLocaleString('en-IN')} doses</span>
                  <span style="color:#94a3b8">Risk Level</span>
                  <span style="color:${color};font-weight:600">${d.risk_level}</span>
                  <span style="color:#94a3b8">Gap</span>
                  <span style="color:#e2e8f0;font-weight:600">${d.gap?.toLocaleString('en-IN') ?? 0} doses</span>
                </div>
              </div>
            `, { className: 'custom-popup', maxWidth: 220 })
            .addTo(mapInstanceRef.current)

          markersRef.current.push(circle)
        })
      } catch (err) {
        console.warn('Leaflet init error:', err)
      }
    }

    initMap()

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [districts, loading])

  return (
    <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl overflow-hidden fade-in">
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div>
          <h3 className="text-base font-semibold text-white">District Demand Map</h3>
          <p className="text-xs text-slate-500">Tamil Nadu • Click district for details</p>
        </div>
        <div className="flex gap-3">
          {[
            { color: '#10b981', label: 'Low Risk' },
            { color: '#f59e0b', label: 'Medium' },
            { color: '#ef4444', label: 'High Risk' },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full" style={{ background: l.color }} />
              <span className="text-xs text-slate-400">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-72 bg-slate-800/50 animate-pulse flex items-center justify-center">
          <p className="text-slate-500 text-sm">Loading map...</p>
        </div>
      ) : (
        <div ref={mapRef} style={{ height: '320px', width: '100%' }} />
      )}
    </div>
  )
}

DemandHeatmap.propTypes = {
  districts: PropTypes.arrayOf(
    PropTypes.shape({
      district: PropTypes.string,
      latitude: PropTypes.number,
      longitude: PropTypes.number,
      coverage_pct: PropTypes.number,
      predicted_demand: PropTypes.number,
      risk_level: PropTypes.string,
      gap: PropTypes.number,
    })
  ),
  loading: PropTypes.bool,
}

DemandHeatmap.defaultProps = {
  districts: [],
  loading: false,
}
