import React, { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useNavigate } from 'react-router-dom'
import KPICards from './components/KPICards'
import ForecastChart from './components/ForecastChart'
import DemandHeatmap from './components/DemandHeatmap'
import AlertBanner from './components/AlertBanner'
import DistributionTable from './components/DistributionTable'
import InventoryChart from './components/InventoryChart'
import SecurityPanel from './components/SecurityPanel'
import {
  getDashboardKPIs, getDistrictMap, getForecastChart, getInventoryChart,
  getDemandForecast, getRiskZones, getDispatchPlan, getHubInventory,
  getAlerts, getTrainingHistory
} from './services/api'

// ── Nav items ──────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { path: '/',            label: 'Dashboard',    icon: '📊' },
  { path: '/forecast',   label: 'Forecast',     icon: '📈' },
  { path: '/distribution', label: 'Distribution', icon: '🚚' },
  { path: '/security',   label: 'Security',     icon: '🔐' },
  { path: '/alerts',     label: 'Alerts',       icon: '🔔' },
]

// ── Shared Layout ──────────────────────────────────────────────────────────
function Layout({ children, wsStatus, lastUpdate }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f172a]">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-16' : 'w-56'} transition-all duration-300 bg-[#1e293b] border-r border-slate-700/50 flex flex-col shrink-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700/50">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-lg shrink-0">
            💉
          </div>
          {!collapsed && (
            <div>
              <p className="text-sm font-bold text-white">VaxAI</p>
              <p className="text-xs text-slate-500">Distribution System</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
                }`
              }
            >
              <span className="text-base shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="p-4 text-slate-500 hover:text-slate-300 border-t border-slate-700/50 text-left"
        >
          {collapsed ? '→' : '← Collapse'}
        </button>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-[#1e293b] border-b border-slate-700/50 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400">Tamil Nadu AI Vaccine Distribution System</span>
            <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full">
              DEMO MODE
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span className="text-xs text-slate-500">
              Updated: {lastUpdate ? new Date(lastUpdate).toLocaleTimeString() : '—'}
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${wsStatus === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}
              />
              <span className="text-xs text-slate-400">
                {wsStatus === 'connected' ? 'Live' : 'Offline'}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

// ── Pages ──────────────────────────────────────────────────────────────────

function DashboardPage({ liveAlert }) {
  const [kpis, setKpis] = useState(null)
  const [mapData, setMapData] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [alerts, setAlerts] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        const [kpiRes, mapRes, chartRes, alertRes] = await Promise.all([
          getDashboardKPIs(), getDistrictMap(), getForecastChart(), getAlerts()
        ])
        setKpis(kpiRes.data.kpis)
        setMapData(mapRes.data.districts)
        setChartData(chartRes.data)
        const allAlerts = alertRes.data.alerts || []
        if (liveAlert) allAlerts.unshift(liveAlert)
        setAlerts(allAlerts)
      } catch (e) {
        console.error('Dashboard load error:', e)
      }
      setLoading(false)
    }
    fetchAll()
  }, [])

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-white">System Dashboard</h1>
        <p className="text-sm text-slate-500">Real-time monitoring • Tamil Nadu • 38 Districts</p>
      </div>
      <AlertBanner alerts={alerts} loading={loading} />
      <KPICards kpis={kpis} loading={loading} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <ForecastChart data={chartData} loading={loading} />
        <DemandHeatmap districts={mapData} loading={loading} />
      </div>
    </div>
  )
}

function ForecastPage() {
  const [forecast, setForecast] = useState(null)
  const [riskZones, setRiskZones] = useState(null)
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [months, setMonths] = useState(6)
  const [selectedDistricts, setSelectedDistricts] = useState([])

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const [fRes, rRes, hRes] = await Promise.all([
          getForecastChart(), getRiskZones(), getTrainingHistory()
        ])
        setForecast(fRes.data)
        setRiskZones(rRes.data)
        setHistory(hRes.data)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  const RISK_COLORS = { HIGH: 'text-red-400', MEDIUM: 'text-amber-400', LOW: 'text-green-400' }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Demand Forecast</h1>
        <p className="text-sm text-slate-500">LSTM model • 7 features • 12-month lookback</p>
      </div>

      <ForecastChart data={forecast} loading={loading} />

      {/* Training history mini chart */}
      {history && (
        <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Model Training History</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[#0f172a] rounded-lg p-3">
              <p className="text-xs text-slate-500">Total Epochs</p>
              <p className="text-lg font-bold text-white">{history.epochs}</p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-3">
              <p className="text-xs text-slate-500">Final Train Loss</p>
              <p className="text-lg font-bold text-blue-400">
                {history.train_loss?.slice(-1)[0]?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-3">
              <p className="text-xs text-slate-500">Final Val Loss</p>
              <p className="text-lg font-bold text-emerald-400">
                {history.val_loss?.slice(-1)[0]?.toFixed(4) ?? '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Risk zone table */}
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-slate-700/50">
          <h3 className="text-base font-semibold text-white">Risk Zone Analysis</h3>
          <p className="text-xs text-slate-500">{riskZones?.high_risk ?? 0} districts at HIGH risk</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                {['District', 'Risk Level', 'Predicted Demand', 'Current Supply', 'Gap', 'Ratio'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(riskZones?.risk_zones || []).slice(0, 15).map((zone, i) => (
                <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                  <td className="px-4 py-3 font-semibold text-white">{zone.district}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-bold ${RISK_COLORS[zone.risk_level]}`}>
                      ● {zone.risk_level}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{Number(zone.predicted_demand).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-slate-300">{Number(zone.current_supply).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-red-400">{Number(zone.gap).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, zone.ratio * 100)}%`,
                            background: zone.risk_level === 'HIGH' ? '#ef4444' : zone.risk_level === 'MEDIUM' ? '#f59e0b' : '#10b981'
                          }}
                        />
                      </div>
                      <span className="text-xs text-slate-400">{(zone.ratio * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function DistributionPage() {
  const [plan, setPlan] = useState(null)
  const [inventory, setInventory] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const [pRes, iRes] = await Promise.all([getDispatchPlan(), getInventoryChart()])
        setPlan(pRes.data.dispatch_plan)
        setInventory(iRes.data)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Distribution Optimization</h1>
        <p className="text-sm text-slate-500">PPO Reinforcement Learning agent • 8 hubs • 38 districts</p>
      </div>
      <InventoryChart data={inventory} loading={loading} />
      <DistributionTable plan={plan} loading={loading} />
    </div>
  )
}

function SecurityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Security Module</h1>
        <p className="text-sm text-slate-500">AES-128-CBC encryption • SHA-256 hash chain • RBAC</p>
      </div>
      <SecurityPanel />
    </div>
  )
}

function AlertsPage() {
  const [alerts, setAlerts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [resolved, setResolved] = useState(new Set())

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const res = await getAlerts()
        setAlerts(res.data.alerts)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  const FILTERS = ['All', 'EXPIRY', 'STOCKOUT', 'TEMPERATURE', 'SECURITY']
  const SEVERITY_ICON = { CRITICAL: '🔴', HIGH: '🟠', MEDIUM: '🟡' }

  const filtered = (alerts || []).filter((a) => {
    if (resolved.has(a.alert_id)) return false
    if (filter === 'All') return true
    return a.type === filter
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Active Alerts</h1>
          <p className="text-sm text-slate-500">{filtered.length} active • {resolved.size} resolved</p>
        </div>
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                filter === f
                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                  : 'text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-[#1e293b] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-12 text-center">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-white font-semibold">No active alerts</p>
          <p className="text-slate-500 text-sm mt-1">All systems operating normally</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((alert) => (
            <div
              key={alert.alert_id}
              className={`bg-[#1e293b] border rounded-xl p-4 flex items-start gap-4 fade-in ${
                alert.severity === 'CRITICAL' ? 'border-red-600/40' :
                alert.severity === 'HIGH' ? 'border-red-500/30' : 'border-amber-500/20'
              }`}
            >
              <span className="text-2xl shrink-0">{SEVERITY_ICON[alert.severity] ?? '🔵'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{alert.message}</p>
                <div className="flex gap-4 mt-1">
                  <span className="text-xs text-slate-500">{alert.hub_name || alert.hub_id}</span>
                  <span className="text-xs text-slate-500">
                    {new Date(alert.timestamp).toLocaleString()}
                  </span>
                </div>
                {alert.recommended_action && (
                  <p className="text-xs text-blue-400 mt-1.5">→ {alert.recommended_action}</p>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <span className={`text-xs px-2 py-1 rounded font-semibold ${
                  alert.severity === 'CRITICAL' ? 'badge-critical' :
                  alert.severity === 'HIGH' ? 'badge-high' : 'badge-medium'
                }`}>
                  {alert.severity}
                </span>
                <button
                  onClick={() => setResolved((prev) => new Set([...prev, alert.alert_id]))}
                  className="text-xs px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-all"
                >
                  Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  const [wsStatus, setWsStatus] = useState('disconnected')
  const [lastUpdate, setLastUpdate] = useState(null)
  const [liveAlert, setLiveAlert] = useState(null)

  useEffect(() => {
    let ws
    const connect = () => {
      try {
        ws = new WebSocket('ws://localhost:8000/ws/live-updates')
        ws.onopen = () => setWsStatus('connected')
        ws.onmessage = (e) => {
          const data = JSON.parse(e.data)
          setLastUpdate(data.timestamp)
          if (data.event === 'alert') {
            setLiveAlert({
              alert_id: `LIVE_${Date.now()}`,
              type: 'TEMPERATURE',
              severity: data.severity || 'HIGH',
              hub_id: data.hub_id,
              hub_name: data.hub_name,
              message: data.message,
              timestamp: data.timestamp,
              recommended_action: 'Check cold chain unit immediately',
            })
          }
        }
        ws.onclose = () => {
          setWsStatus('disconnected')
          setTimeout(connect, 5000)
        }
        ws.onerror = () => { ws.close() }
      } catch {}
    }
    connect()
    return () => ws?.close()
  }, [])

  return (
    <BrowserRouter>
      <Layout wsStatus={wsStatus} lastUpdate={lastUpdate}>
        <Routes>
          <Route path="/" element={<DashboardPage liveAlert={liveAlert} />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/distribution" element={<DistributionPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
