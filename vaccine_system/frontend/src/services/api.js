import axios from 'axios'

const API_BASE = 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
})

// Dashboard endpoints
export const getDashboardKPIs = () => api.get('/dashboard/kpis')
export const getDistrictMap = () => api.get('/dashboard/district-map')
export const getForecastChart = () => api.get('/dashboard/forecast-chart')
export const getInventoryChart = () => api.get('/dashboard/inventory-chart')

// Forecast endpoints
export const getDemandForecast = (monthsAhead = 6) =>
  api.get('/forecast/demand', { params: { months_ahead: monthsAhead } })
export const getRiskZones = () => api.get('/forecast/risk-zones')
export const getTrainingHistory = () => api.get('/forecast/training-history')
export const retrainModel = () => api.post('/forecast/retrain')

// Distribution endpoints
export const getDispatchPlan = () => api.get('/distribution/dispatch-plan')
export const getHubInventory = () => api.get('/distribution/hub-inventory')
export const getAlerts = () => api.get('/distribution/alerts')
export const confirmDispatch = (order) => api.post('/distribution/confirm', order)

// Security endpoints
export const encryptRecord = (record) => api.post('/security/encrypt-record', record)
export const decryptRecord = (payload) => api.post('/security/decrypt-record', payload)
export const getAuditLog = () => api.get('/security/audit-log')
export const verifyChain = () => api.get('/security/verify-chain')

export default api
