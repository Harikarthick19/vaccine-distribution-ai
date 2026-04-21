import React, { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const URGENCY_COLORS = {
  EXPRESS:  { stroke: '#ef4444', fill: '#ef444430', label: 'text-red-400' },
  HIGH:     { stroke: '#f97316', fill: '#f9731630', label: 'text-orange-400' },
  STANDARD: { stroke: '#3b82f6', fill: '#3b82f630', label: 'text-blue-400' },
}

const HUB_POSITIONS = {
  HUB_01: [13.0827, 80.2707], HUB_02: [11.0168, 76.9558],
  HUB_03: [9.9252,  78.1198], HUB_04: [10.7905, 78.7047],
  HUB_05: [11.6643, 78.1460], HUB_06: [12.9165, 79.1325],
  HUB_07: [8.7139,  77.7567], HUB_08: [10.7870, 79.1378],
}

const DISTRICT_POSITIONS = {
  Chennai: [13.0827, 80.2707], Coimbatore: [11.0168, 76.9558],
  Madurai: [9.9252, 78.1198], Tiruchirappalli: [10.7905, 78.7047],
  Salem: [11.6643, 78.1460], Tirunelveli: [8.7139, 77.7567],
  Tiruppur: [11.1085, 77.3411], Vellore: [12.9165, 79.1325],
  Erode: [11.3410, 77.7172], Thoothukudi: [8.7642, 78.1348],
  Dindigul: [10.3624, 77.9695], Thanjavur: [10.7870, 79.1378],
  Nilgiris: [11.4916, 76.7337], Dharmapuri: [12.1211, 78.1582],
  Perambalur: [11.2340, 78.8828], Ariyalur: [11.1392, 79.0755],
  Kanyakumari: [8.0883, 77.5385], Nagapattinam: [10.7672, 79.8420],
  Ramanathapuram: [9.3639, 78.8395], Tirupattur: [12.4958, 78.5730],
  Namakkal: [11.2189, 78.1674], Karur: [10.9601, 78.0766],
}

function FitBounds({ routes }) {
  const map = useMap()
  useEffect(() => {
    if (!routes?.length) return
    const coords = []
    routes.forEach(r => {
      const hubPos = HUB_POSITIONS[r.hub_id]
      const distPos = DISTRICT_POSITIONS[r.destination_district]
      if (hubPos) coords.push(hubPos)
      if (distPos) coords.push(distPos)
    })
    if (coords.length > 0) {
      try { map.fitBounds(coords, { padding: [30, 30] }) } catch {}
    }
  }, [routes, map])
  return null
}

export default function RouteMap({ data, loading }) {
  const [selectedRoute, setSelectedRoute] = useState(null)
  const [filter, setFilter] = useState('ALL')

  if (loading) {
    return <div className="glass rounded-2xl p-5 h-96 skeleton" />
  }

  const routes = data?.routes || []
  const filtered = filter === 'ALL' ? routes : routes.filter(r => r.urgency === filter)

  const totalCost = routes.reduce((s, r) => s + (r.cost_inr || 0), 0)
  const totalDist = routes.reduce((s, r) => s + (r.distance_km || 0), 0)
  const savings = data?.savings_inr || 0

  return (
    <div className="glass rounded-2xl overflow-hidden fade-in">
      {/* Header */}
      <div className="p-4 border-b border-slate-700/40">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Route Optimization Map</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {data?.algorithm || 'Dijkstra shortest-path'} • {routes.length} routes
            </p>
          </div>
          <div className="flex gap-3 text-center">
            {[
              { label: 'Total km',      val: `${totalDist.toFixed(0)}`,             cls: 'text-blue-400' },
              { label: 'Total Cost',    val: `₹${(totalCost/1000).toFixed(1)}k`,    cls: 'text-amber-400' },
              { label: 'Saved',         val: `₹${(savings/1000).toFixed(1)}k`,      cls: 'text-emerald-400' },
            ].map(({ label, val, cls }) => (
              <div key={label} className="glass-bright rounded-lg px-3 py-1.5">
                <p className={`text-sm font-bold ${cls}`}>{val}</p>
                <p className="text-[10px] text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-1.5 mt-3">
          {['ALL', 'EXPRESS', 'HIGH', 'STANDARD'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all font-medium ${
                filter === f ? 'nav-active text-blue-400' : 'text-slate-400 border-slate-700/40 hover:text-white'
              }`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Map */}
      <div className="h-80">
        <MapContainer
          center={[10.9, 78.5]}
          zoom={7}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <FitBounds routes={filtered} />

          {/* Hub markers */}
          {Object.entries(HUB_POSITIONS).map(([hubId, pos]) => (
            <CircleMarker key={hubId} center={pos} radius={10}
              pathOptions={{ color: '#3b82f6', fillColor: '#1d4ed8', fillOpacity: 0.9, weight: 2 }}>
              <Popup>
                <div className="text-xs font-semibold">{hubId}</div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Route lines + district markers */}
          {filtered.map((route, i) => {
            const hubPos = HUB_POSITIONS[route.hub_id]
            const distPos = DISTRICT_POSITIONS[route.destination_district]
            if (!hubPos || !distPos) return null
            const cfg = URGENCY_COLORS[route.urgency] || URGENCY_COLORS.STANDARD
            const isSelected = selectedRoute === i

            return (
              <React.Fragment key={i}>
                <Polyline
                  positions={[hubPos, distPos]}
                  pathOptions={{
                    color: isSelected ? '#f59e0b' : cfg.stroke,
                    weight: isSelected ? 3 : route.near_expiry ? 2.5 : 1.5,
                    opacity: isSelected ? 1 : 0.7,
                    dashArray: route.urgency === 'STANDARD' ? '5,5' : undefined,
                  }}
                  eventHandlers={{ click: () => setSelectedRoute(isSelected ? null : i) }}
                />
                <CircleMarker center={distPos} radius={7}
                  pathOptions={{ color: cfg.stroke, fillColor: cfg.stroke, fillOpacity: 0.7, weight: 1.5 }}
                  eventHandlers={{ click: () => setSelectedRoute(isSelected ? null : i) }}>
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[180px]">
                      <p className="font-bold text-slate-800">{route.destination_district}</p>
                      <p>From: {route.hub_name}</p>
                      <p>Vaccine: {route.vaccine_type} • {route.doses?.toLocaleString('en-IN')} doses</p>
                      <p>Distance: {route.distance_km} km • {route.time_hours}h</p>
                      <p>Cost: ₹{route.cost_inr?.toLocaleString('en-IN')}</p>
                      {route.near_expiry && <p className="text-red-600 font-bold">⚠ Near Expiry — EXPRESS</p>}
                    </div>
                  </Popup>
                </CircleMarker>
              </React.Fragment>
            )
          })}
        </MapContainer>
      </div>

      {/* Route list */}
      <div className="p-4 border-t border-slate-700/40 max-h-48 overflow-y-auto space-y-2">
        {filtered.map((route, i) => {
          const cfg = URGENCY_COLORS[route.urgency] || URGENCY_COLORS.STANDARD
          return (
            <div key={i}
              onClick={() => setSelectedRoute(selectedRoute === i ? null : i)}
              className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all border ${
                selectedRoute === i
                  ? 'bg-amber-500/15 border-amber-500/30'
                  : 'hover:bg-slate-700/30 border-slate-700/20'
              }`}>
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: cfg.stroke }} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {route.hub_name?.replace(' Hub', '')} → <span className="text-slate-300">{route.destination_district}</span>
                </p>
                <p className="text-[10px] text-slate-500">
                  {route.vaccine_type} • {route.doses?.toLocaleString('en-IN')} doses • {route.distance_km} km
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-amber-400 font-semibold">₹{route.cost_inr?.toLocaleString('en-IN')}</p>
                <p className={`text-[10px] font-bold ${cfg.label}`}>{route.urgency}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
