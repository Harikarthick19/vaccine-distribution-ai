import axios from 'axios'

const API_BASE = 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000, // Reduced to 15s for tighter feedback loops
})

// Auto-inject JWT from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vaxai_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, (error) => Promise.reject(error))

// Global response handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error('Request timed out');
    }
    if (error.response?.status === 401) {
      localStorage.removeItem('vaxai_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
)

// Auth endpoints
export const loginUser           = (email, password) => {
  const params = new URLSearchParams()
  params.append('username', email)
  params.append('password', password)
  return api.post('/auth/login', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  })
}
export const getMyProfile        = () => api.get('/auth/me')

// User Management (Admin Only)
export const listUsers           = () => api.get('/users')
export const createUser           = (userData) => api.post('/users', userData)
export const deleteUser           = (email) => api.delete(`/users/${email}`)

// Dashboard endpoints
export const getDashboardKPIs    = () => api.get('/dashboard/kpis')
export const getDistrictMap      = () => api.get('/dashboard/district-map')
export const getForecastChart    = () => api.get('/dashboard/forecast-chart')
export const getInventoryChart   = () => api.get('/dashboard/inventory-chart')

// Forecast endpoints
export const getDemandForecast   = (monthsAhead = 6) => api.get('/forecast/demand', { params: { months_ahead: monthsAhead } })
export const getRiskZones        = () => api.get('/forecast/risk-zones')
export const getTrainingHistory  = () => api.get('/forecast/training-history')
export const retrainModel        = () => api.post('/forecast/retrain')

// Distribution endpoints
export const getDispatchPlan     = () => api.get('/distribution/dispatch-plan')
export const getHubInventory     = () => api.get('/distribution/hub-inventory')
export const getAlerts           = () => api.get('/distribution/alerts')
export const confirmDispatch     = (order) => api.post('/distribution/confirm', order)

// Security endpoints
export const encryptRecord       = (record)  => api.post('/security/encrypt-record', record)
export const decryptRecord       = (payload) => api.post('/security/decrypt-record', payload)
export const getAuditLog         = () => api.get('/security/audit-log')
export const verifyChain         = () => api.get('/security/verify-chain')
export const generateRSAKeys     = () => api.post('/security/generate-rsa-keys')
export const rsaEncrypt          = (payload) => api.post('/security/rsa-encrypt', payload)
export const getRBACMatrix       = () => api.get('/security/rbac-matrix')
export const zeroTrustValidate   = (payload) => api.post('/security/zero-trust-validate', payload)

// Analytics endpoints
export const getAnomalies        = () => api.get('/analytics/anomalies')
export const getOptimizedRoutes  = () => api.get('/analytics/routes')
export const getSingleRoute      = (hubId, district, doses, vaccine) =>
  api.get(`/analytics/routes/${hubId}/${district}`, { params: { doses, vaccine_type: vaccine } })
export const getExpiryStatus     = () => api.get('/analytics/expiry')
export const getPatientAnalytics = () => api.get('/analytics/patients')
export const getOverduePatients  = (limit = 50) => api.get('/analytics/patients/overdue', { params: { limit } })
export const getMissedByDistrict = () => api.get('/analytics/patients/missed-by-district')
export const getXAIExplanations  = () => api.get('/analytics/xai')
export const getMetrics          = () => api.get('/analytics/metrics')
export const getDigitalTwin      = (days = 30) => api.get('/analytics/digital-twin', { params: { days } })

export default api
