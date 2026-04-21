import React, { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom'

// Auth
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'

// Components
import KPICards          from './components/KPICards'
import ForecastChart     from './components/ForecastChart'
import DemandHeatmap     from './components/DemandHeatmap'
import AlertBanner       from './components/AlertBanner'
import DistributionTable from './components/DistributionTable'
import InventoryChart    from './components/InventoryChart'
import SecurityPanel     from './components/SecurityPanel'

// Components — new
import UncertaintyChart  from './components/UncertaintyChart'
import AnomalyPanel      from './components/AnomalyPanel'
import RouteMap          from './components/RouteMap'
import PatientDashboard  from './components/PatientDashboard'
import DigitalTwin       from './components/DigitalTwin'
import XAIPanel          from './components/XAIPanel'
import MetricsPanel      from './components/MetricsPanel'

import {
  getDashboardKPIs, getDistrictMap, getForecastChart, getInventoryChart,
  getRiskZones, getDispatchPlan, getAlerts, getTrainingHistory,
  getAnomalies, getOptimizedRoutes, getExpiryStatus, getPatientAnalytics,
  getXAIExplanations, getMetrics, getDigitalTwin,
} from './services/api'

// ── Nav config ─────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { path: '/',            label: 'Dashboard',    icon: '📊', group: 'core', roles: ['admin', 'doctor', 'logistics_officer', 'viewer'] },
  { path: '/forecast',   label: 'Forecast',     icon: '📈', group: 'core', roles: ['admin', 'logistics_officer', 'viewer'] },
  { path: '/analytics',  label: 'Analytics',    icon: '🧠', group: 'core', roles: ['admin', 'doctor', 'logistics_officer', 'viewer'] },
  { path: '/distribution',label:'Distribution', icon: '🚚', group: 'core', roles: ['admin', 'logistics_officer'] },
  { path: '/routes',     label: 'Routes',       icon: '🗺️', group: 'core', roles: ['admin', 'logistics_officer'] },
  { path: '/security',   label: 'Security',     icon: '🔐', group: 'ops',  roles: ['admin', 'doctor'] },
  { path: '/patients',   label: 'Patients',     icon: '👤', group: 'ops',  roles: ['admin', 'doctor'] },
  { path: '/alerts',     label: 'Alerts',       icon: '🔔', group: 'ops',  roles: ['admin', 'logistics_officer'] },
  { path: '/twin',       label: 'Digital Twin', icon: '🌐', group: 'ops',  roles: ['admin'] },
]

const ROLE_COLORS = {
  admin:             'text-purple-400 bg-purple-500/15 border-purple-500/30',
  doctor:            'text-blue-400 bg-blue-500/15 border-blue-500/30',
  logistics_officer: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  viewer:            'text-slate-400 bg-slate-500/15 border-slate-500/30',
}

// ── Protected Route ────────────────────────────────────────────────────────
function ProtectedRoute({ children, requiredRoles }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="h-screen bg-[#060c1a] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-white/10 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRoles && !requiredRoles.includes(user.role)) {
    return <Navigate to="/" state={{ denied: true }} replace />;
  }
  
  return children;
}

// ── Toast system ────────────────────────────────────────────────────────────
function ToastContainer({ toasts, dismiss }) {
  return (
    <div className="toast-container relative z-[9999]">
      {toasts.map(t => (
        <div key={t.id}
          onClick={() => dismiss(t.id)}
          className={`toast cursor-pointer ${
            t.severity === 'CRITICAL' ? 'toast-critical' :
            t.severity === 'HIGH'     ? 'toast-high'     :
            t.severity === 'MEDIUM'   ? 'toast-medium'   :
            t.type === 'success'      ? 'toast-success'  : 'toast-info'
          }`}>
          <span className="text-lg shrink-0">{t.icon || '🔔'}</span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[13px] leading-snug">{t.title}</p>
            {t.message && <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{t.message}</p>}
          </div>
          <button className="shrink-0 opacity-60 hover:opacity-100 ml-1">✕</button>
        </div>
      ))}
    </div>
  )
}

function useToasts() {
  const [toasts, setToasts] = useState([])
  const add = useCallback((toast) => {
    const id = Date.now()
    setToasts(prev => [...prev.slice(-4), { id, ...toast }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000)
  }, [])
  const dismiss = useCallback((id) => setToasts(prev => prev.filter(t => t.id !== id)), [])
  return { toasts, add, dismiss }
}

// ── Shared Layout ───────────────────────────────────────────────────────────
function Layout({ children, wsStatus, lastUpdate }) {
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout } = useAuth();
  
  const filteredNav = NAV_ITEMS.filter(item => 
    !item.roles || item.roles.includes(user?.role)
  );

  const groups = [
    { label: 'Core Modules', items: filteredNav.filter(n => n.group === 'core') },
    { label: 'Operations',   items: filteredNav.filter(n => n.group === 'ops')  },
  ]

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#060c1a' }}>
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-[60px]' : 'w-[240px]'} shrink-0 transition-all duration-300 flex flex-col border-r`}
        style={{ background: 'rgba(10,16,32,0.98)', borderColor: 'rgba(148,163,184,0.07)' }}>

        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 py-6 border-b`}
          style={{ borderColor: 'rgba(148,163,184,0.07)' }}>
          <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-lg shadow-lg shadow-blue-500/20"
            style={{ background: 'linear-gradient(135deg,#1d4ed8,#4f46e5)' }}>
            💉
          </div>
          {!collapsed && (
            <div>
              <p className="text-sm font-bold text-white leading-none">VaxAI</p>
              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter font-bold">Admin Portal</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5 scrollbar-hide">
          {groups.map(group => (
            <div key={group.label}>
              {!collapsed && (
                <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em] px-3 mb-3">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map(item => (
                  <NavLink key={item.path} to={item.path} end={item.path === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] font-medium transition-all duration-200 ${
                        isActive ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                      }`
                    }>
                    <span className="text-base shrink-0">{item.icon}</span>
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User context */}
        {!collapsed && user && (
          <div className="px-3 pb-3 pt-3 border-t bg-slate-900/20" style={{ borderColor: 'rgba(148,163,184,0.07)' }}>
            <div className={`p-3 rounded-xl border ${ROLE_COLORS[user.role]}`}>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full bg-current opacity-20 flex items-center justify-center text-[10px]">
                  👤
                </div>
                <span className="text-[11px] font-bold truncate">{user.name}</span>
              </div>
              <p className="text-[9px] uppercase tracking-widest opacity-70 mb-2">{user.role.replace('_', ' ')}</p>
              {user.assigned_district && (
                <p className="text-[9px] font-bold opacity-80 border-t border-current/10 pt-2 mb-2">📍 {user.assigned_district}</p>
              )}
              <button 
                onClick={logout}
                className="w-full py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold transition-all border border-red-500/20"
              >
                LOGOUT
              </button>
            </div>
          </div>
        )}

        {/* Collapse */}
        <button onClick={() => setCollapsed(c => !c)}
          className="p-4 text-slate-600 hover:text-slate-300 transition-colors text-[11px] border-t font-semibold tracking-widest uppercase"
          style={{ borderColor: 'rgba(148,163,184,0.07)' }}>
          {collapsed ? '→' : '← Hide Panel'}
        </button>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 shrink-0 flex items-center justify-between px-6 border-b"
          style={{ background: 'rgba(10,16,32,0.98)', borderColor: 'rgba(148,163,184,0.07)' }}>
          <div className="flex items-center gap-4">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Tamil Nadu AI Distribution Grid</span>
            <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-bold tracking-widest">
              SECURE
            </span>
          </div>
          <div className="flex items-center gap-6">
            <span className="text-[10px] font-medium text-slate-600">
              {lastUpdate ? `LAST SYNC: ${new Date(lastUpdate).toLocaleTimeString()}` : 'CONNECTING...'}
            </span>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${wsStatus === 'connected' ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-red-500'}`} />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{wsStatus === 'connected' ? 'Live Data' : 'Offline'}</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 scroll-smooth">
          {children}
        </main>
      </div>
    </div>
  )
}

// ── Page header helper ──────────────────────────────────────────────────────
function PageHeader({ title, subtitle, badge }) {
  return (
    <div className="mb-6 flex items-end justify-between">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="text-[12px] font-medium text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {badge && (
        <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1.5 rounded-full font-bold uppercase tracking-widest">
          {badge}
        </span>
      )}
    </div>
  )
}

// ── Pages ───────────────────────────────────────────────────────────────────

function DashboardPage({ liveAlert }) {
  const [kpis, setKpis] = useState(null)
  const [mapData, setMapData] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [alerts, setAlerts] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const [kpiRes, mapRes, chartRes, alertRes] = await Promise.all([
          getDashboardKPIs(), getDistrictMap(), getForecastChart(), getAlerts()
        ])
        setKpis(kpiRes.data.kpis)
        setMapData(mapRes.data.districts)
        setChartData(chartRes.data)
        const all = alertRes.data.alerts || []
        if (liveAlert) all.unshift(liveAlert)
        setAlerts(all)
      } catch (e) { console.error(e) }
      setLoading(false)
    }
    fetch()
  }, [liveAlert])

  return (
    <div className="fade-in">
      <PageHeader title="System Dashboard" subtitle="Real-time monitoring • Tamil Nadu • 38 Districts" badge="Live Hub Status" />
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

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const [fRes, rRes, hRes] = await Promise.all([getForecastChart(), getRiskZones(), getTrainingHistory()])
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
    <div className="space-y-6 fade-in">
      <PageHeader title="Demand Forecast" subtitle="LSTM + Attention • 7 features • 12-month lookback" />
      <UncertaintyChart data={forecast} loading={loading} />
      <ForecastChart data={forecast} loading={loading} />

      {history && (
        <div className="glass rounded-2xl p-6">
          <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Model Training History</h3>
          <div className="grid grid-cols-3 gap-6">
            {[
              { label: 'Total Epochs', val: history.epochs, cls: 'text-white' },
              { label: 'Final Train Loss', val: history.train_loss?.slice(-1)[0]?.toFixed(4) ?? '—', cls: 'text-blue-400' },
              { label: 'Final Val Loss',   val: history.val_loss?.slice(-1)[0]?.toFixed(4) ?? '—',   cls: 'text-emerald-400' },
            ].map(({ label, val, cls }) => (
              <div key={label} className="glass-bright rounded-xl p-5 border border-white/5">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-2">{label}</p>
                <p className={`text-2xl font-bold ${cls}`}>{val}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass rounded-2xl overflow-hidden border border-white/5">
        <div className="px-6 py-4 border-b border-white/5">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Risk Zone Analysis</h3>
          <p className="text-[11px] text-slate-500 mt-1">{riskZones?.high_risk ?? 0} districts at HIGH risk phase</p>
        </div>
        <div className="table-wrapper">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                {['District','Risk','Predicted','Supply','Gap','Coverage'].map(h => (
                  <th key={h} className="px-6 py-4 text-left text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(riskZones?.risk_zones || []).slice(0, 15).map((zone, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="px-6 py-4 font-bold text-white text-[12px]">{zone.district}</td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${RISK_COLORS[zone.risk_level]}`}>{zone.risk_level}</span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 text-[12px] font-medium">{Number(zone.predicted_demand).toLocaleString('en-IN')}</td>
                  <td className="px-6 py-4 text-slate-400 text-[12px] font-medium">{Number(zone.current_supply).toLocaleString('en-IN')}</td>
                  <td className="px-6 py-4 text-red-400 text-[12px] font-bold">{Number(zone.gap).toLocaleString('en-IN')}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full"
                          style={{ width: `${Math.min(100, zone.ratio * 100)}%`,
                            background: zone.risk_level === 'HIGH' ? '#ef4444' : zone.risk_level === 'MEDIUM' ? '#f59e0b' : '#10b981' }} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 tracking-tighter">{(zone.ratio * 100).toFixed(0)}%</span>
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

function AnalyticsPage() {
  const [anomalies, setAnomalies] = useState(null)
  const [xai, setXai] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [expiry, setExpiry] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const [aRes, xRes, mRes, eRes] = await Promise.all([
          getAnomalies(), getXAIExplanations(), getMetrics(), getExpiryStatus()
        ])
        setAnomalies(aRes.data)
        setXai(xRes.data)
        setMetrics(mRes.data)
        setExpiry(eRes.data)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  return (
    <div className="space-y-6 fade-in">
      <PageHeader title="AI Analytics" subtitle="Anomaly detection • XAI explanations • Model evaluation metrics" />
      <MetricsPanel data={metrics} loading={loading} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <AnomalyPanel data={anomalies} loading={loading} />
        <XAIPanel data={xai} loading={loading} />
      </div>

      {!loading && expiry?.fefo && (
        <div className="glass rounded-2xl p-6 border border-white/5">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">FEFO Dispatch Queue</h3>
              <p className="text-[11px] text-slate-500 mt-1">Intelligent Priority Ranking • {expiry.fefo.total_queue_items} items active</p>
            </div>
            <div className="flex gap-4">
              {[
                { label: 'Expiries',   val: expiry.fefo.total_doses_at_risk?.toLocaleString('en-IN'), cls: 'text-amber-400' },
                { label: 'Critical',  val: expiry.fefo.doses_critical_expiry?.toLocaleString('en-IN'), cls: 'text-red-400'   },
                { label: 'Loss %', val: `${expiry.fefo.projected_wastage_pct}%`,                    cls: 'text-orange-400' },
              ].map(({ label, val, cls }) => (
                <div key={label} className="glass-bright rounded-xl px-4 py-2 text-center border border-white/5">
                  <p className={`text-sm font-bold ${cls}`}>{val}</p>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto scrollbar-hide">
            {(expiry.fefo.fefo_queue || []).map((item, i) => (
              <div key={i} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                item.urgency === 'CRITICAL' ? 'bg-red-600/10 border-red-600/20' :
                item.urgency === 'HIGH'     ? 'bg-orange-600/10 border-orange-600/20' :
                'bg-amber-600/10 border-amber-600/20'
              }`}>
                <span className="text-lg">{item.urgency === 'CRITICAL' ? '🆘' : item.urgency === 'HIGH' ? '🚨' : '📅'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold text-white truncate">{item.hub_name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{item.vaccine_type} • {item.action}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[12px] font-bold text-white">{item.doses_available?.toLocaleString('en-IN')}</p>
                  <p className={`text-[10px] font-bold uppercase tracking-widest ${item.urgency === 'CRITICAL' ? 'text-red-400' : 'text-amber-400'}`}>
                    {item.days_to_expiry}d
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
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
    <div className="space-y-6 fade-in">
      <PageHeader title="Distribution Optimization" subtitle="PPO Reinforcement Learning agent • 8 hubs • 38 districts" />
      <InventoryChart data={inventory} loading={loading} />
      <DistributionTable plan={plan} loading={loading} />
    </div>
  )
}

function RoutesPage() {
  const [routes, setRoutes] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const res = await getOptimizedRoutes()
        setRoutes(res.data)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  return (
    <div className="space-y-6 fade-in">
      <PageHeader title="Route Optimization" subtitle="Dijkstra shortest-path • Tamil Nadu road network simulation" />
      <RouteMap data={routes} loading={loading} />

      {!loading && routes?.routes && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { label: 'Total Distance',  val: `${routes.total_distance_km?.toFixed(0)} km`,            cls: 'gradient-text' },
            { label: 'Current Cost',    val: `₹${(routes.total_cost_inr / 1000)?.toFixed(1)}k`,       cls: 'gradient-text-amber' },
            { label: 'Economy Saved',   val: `₹${(routes.savings_inr / 1000)?.toFixed(1)}k`,           cls: 'gradient-text-green' },
          ].map(({ label, val, cls }) => (
            <div key={label} className="glass rounded-2xl p-6 text-center border border-white/5 hover-lift shadow-xl">
              <p className={`text-4xl font-bold ${cls}`}>{val}</p>
              <p className="text-[10px] font-bold text-slate-500 mt-4 uppercase tracking-[0.2em]">{label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SecurityPage() {
  const { user } = useAuth();
  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Command & Security"
        subtitle="Zero Trust Ecosystem • RSA-2048 Cryptography • Hash Chain Audit Ledger"
        badge={`Identity: ${user?.role || 'User'}`} />
      <SecurityPanel />
    </div>
  )
}

function PatientsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const res = await getPatientAnalytics()
        setData(res.data)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  return (
    <div className="space-y-6 fade-in">
      <PageHeader title="Precision Care" subtitle="Vaccination schedules • Overdue alerts • Target demographics" />
      <PatientDashboard data={data} loading={loading} />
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
  const SEVERITY_BORDER = {
    CRITICAL: 'border-red-600/40 bg-red-600/8',
    HIGH:     'border-red-500/30 bg-red-500/5',
    MEDIUM:   'border-amber-500/20 bg-amber-500/5',
  }

  const filtered = (alerts || []).filter(a => {
    if (resolved.has(a.alert_id)) return false
    return filter === 'All' || a.type === filter
  })

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <PageHeader title="Tactical Alerts" subtitle={`${filtered.length} active threats • ${resolved.size} mitigated`} />
        <div className="flex gap-2 mb-6">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`text-[10px] font-bold uppercase tracking-widest px-4 py-2.5 rounded-xl border transition-all ${
                filter === f ? 'bg-blue-600/10 text-blue-400 border-blue-500/20' : 'text-slate-500 border-white/5 hover:text-white hover:bg-white/5'
              }`}>{f}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => <div key={i} className="h-24 skeleton rounded-2xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-2xl p-24 text-center border border-white/5">
          <p className="text-5xl mb-4 grayscale">🛡️</p>
          <p className="text-white font-bold text-lg uppercase tracking-widest">Grid Secured</p>
          <p className="text-slate-500 text-[11px] mt-2 font-medium tracking-wide">No active threats detected in your sector.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(alert => (
            <div key={alert.alert_id}
              className={`glass border rounded-2xl p-5 flex items-start gap-5 fade-in transition-all hover:scale-[1.01] ${SEVERITY_BORDER[alert.severity] || 'border-white/5'}`}>
              <span className="text-xl shrink-0 mt-1">{SEVERITY_ICON[alert.severity] ?? '🔵'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-white leading-snug tracking-wide">{alert.message}</p>
                <div className="flex gap-4 mt-2">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{alert.hub_name || alert.hub_id}</span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{new Date(alert.timestamp).toLocaleString()}</span>
                </div>
                {alert.recommended_action && (
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                    <span className="text-[9px] font-black text-blue-400 uppercase tracking-[0.2em]">Mitigation:</span>
                    <p className="text-[10px] font-bold text-blue-200/70 italic">{alert.recommended_action}</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <span className={`px-2 py-1 rounded text-[9px] font-black text-center uppercase tracking-widest ${
                  alert.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400' :
                  alert.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400' : 'bg-amber-500/20 text-amber-400'
                }`}>{alert.severity}</span>
                <button
                  onClick={() => setResolved(prev => new Set([...prev, alert.alert_id]))}
                  className="text-[9px] font-black uppercase tracking-widest px-4 py-2 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg transition-all border border-white/10 hover:border-white/20">
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function DigitalTwinPage() {
  const [twinData, setTwinData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const res = await getDigitalTwin(30)
        setTwinData(res.data)
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title="Digital Twin Simulation"
        subtitle="30-day virtual network forecasting • Inventory flow • Coverage evolution"
        badge="Deep Simulation" />
      <DigitalTwin data={twinData} loading={loading} />
    </div>
  )
}

// ── Root App ────────────────────────────────────────────────────────────────
export function DashboardApp() {
  const [wsStatus, setWsStatus] = useState('disconnected')
  const [lastUpdate, setLastUpdate] = useState(null)
  const [liveAlert, setLiveAlert] = useState(null)
  const { toasts, add: addToast, dismiss } = useToasts()

  const location = useLocation()

  useEffect(() => {
    if (location.state?.denied) {
      addToast({
        title: 'Permission Denied',
        message: 'Your account role does not have authorization for that module.',
        icon: '🛡️',
        severity: 'HIGH'
      })
      // Clear state so toast doesn't repeat
      window.history.replaceState({}, document.title)
    }
  }, [location, addToast])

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
              alert_id: `LIVE_${Date.now()}`, type: 'TEMPERATURE', severity: data.severity || 'HIGH',
              hub_id: data.hub_id, hub_name: data.hub_name, message: data.message,
              timestamp: data.timestamp, recommended_action: 'Check cold chain unit immediately',
            })
            addToast({ title: 'Temperature Alert', message: data.message,
              icon: '🌡️', severity: data.severity || 'HIGH' })
          } else if (data.event === 'anomaly') {
            addToast({ title: 'Anomaly Detected', message: data.message,
              icon: '⚠️', severity: 'HIGH' })
          } else if (data.event === 'fefo_alert') {
            addToast({ title: 'FEFO Expiry Alert', message: data.message,
              icon: '🗓', severity: 'HIGH' })
          } else if (data.event === 'patient_reminder') {
            addToast({ title: 'Patient Reminder', message: data.message,
              icon: '📋', type: 'info' })
          } else if (data.event === 'route_optimized') {
            addToast({ title: 'Route Optimized', message: data.message,
              icon: '🗺️', type: 'success' })
          }
        }
        ws.onclose = () => { setWsStatus('disconnected'); setTimeout(connect, 5000) }
        ws.onerror = () => ws.close()
      } catch {}
    }
    connect()
    return () => ws?.close()
  }, [addToast])

  return (
    <Layout wsStatus={wsStatus} lastUpdate={lastUpdate}>
      <Routes>
        <Route path="/"            element={<DashboardPage liveAlert={liveAlert} />} />
        <Route path="/forecast"    element={<ForecastPage />} />
        <Route path="/analytics"   element={<AnalyticsPage />} />
        <Route path="/distribution"element={<DistributionPage />} />
        <Route path="/routes"      element={<RoutesPage />} />
        <Route path="/security"    element={<SecurityPage />} />
        <Route path="/patients"    element={<PatientsPage />} />
        <Route path="/alerts"      element={<AlertsPage />} />
        <Route path="/twin"        element={<DigitalTwinPage />} />
      </Routes>
      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <ProtectedRoute>
              <DashboardApp />
            </ProtectedRoute>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
