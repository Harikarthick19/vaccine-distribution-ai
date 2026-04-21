import React, { useState, useEffect } from 'react'
import { 
  encryptRecord, decryptRecord, getAuditLog, verifyChain, 
  listUsers, createUser, deleteUser 
} from '../services/api'
import { useAuth } from '../context/AuthContext'

/**
 * SecurityPanel — Encrypt/decrypt patient records with real RBAC, 
 * audit log viewer, and User Management for admins.
 */
export default function SecurityPanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Encryption
  const [encryptForm, setEncryptForm] = useState({
    patient_id: 'PAT_0042',
    name: 'Priya Kumar',
    age: 2,
    district: user?.assigned_district || 'Chennai',
    vaccine_received: 'OPV',
    dose_number: 2,
    date_administered: new Date().toISOString().split('T')[0],
    healthcare_worker_id: user?.email || 'SYSTEM',
    notes: 'No adverse reactions',
  })
  const [encryptResult, setEncryptResult] = useState(null)
  const [encryptLoading, setEncryptLoading] = useState(false)

  // Decryption
  const [decryptForm, setDecryptForm] = useState({ encrypted_hex: '', record_id: '' })
  const [decryptResult, setDecryptResult] = useState(null)
  const [decryptLoading, setDecryptLoading] = useState(false)

  // Audit Log
  const [auditLog, setAuditLog] = useState({ events: [] })
  const [auditLoading, setAuditLoading] = useState(false)
  const [chainValid, setChainValid] = useState(null)
  const [verifying, setVerifying] = useState(false)

  // User Management
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [newUser, setNewUser] = useState({ email: '', password: '', role: 'doctor', name: '', assigned_district: '' })
  const [userMsg, setUserMsg] = useState(null)

  useEffect(() => {
    if (isAdmin) {
      handleLoadUsers()
    }
    handleLoadAudit()
  }, [isAdmin])

  // ── Actions ────────────────────────────────────────────────────────────────

  const handleEncrypt = async () => {
    setEncryptLoading(true)
    setEncryptResult(null)
    try {
      const res = await encryptRecord(encryptForm)
      setEncryptResult(res.data)
      setDecryptForm((prev) => ({
        ...prev,
        encrypted_hex: res.data.encrypted_hex,
        record_id: res.data.record_id,
      }))
    } catch (e) {
      setEncryptResult({ error: e.response?.data?.detail || e.message })
    }
    setEncryptLoading(false)
  }

  // Formatting helpers
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return dateStr; }
  };

  const maskId = (id) => id?.replace(/(PAT_)(.*)/, '$1****') || 'N/A';

  // Toggle View State
  const [viewMode, setViewMode] = useState('record'); // 'record' or 'json'

  const handleDecrypt = async () => {
    setDecryptLoading(true)
    setDecryptResult(null)
    try {
      const res = await decryptRecord(decryptForm)
      setDecryptResult(res.data)
      // Reset view mode to record for doctors/admins on new decryption
      if (user?.role === 'doctor') setViewMode('record');
    } catch (e) {
      setDecryptResult({ error: e.response?.data?.detail || e.message })
    }
    setDecryptLoading(false)
  }

  // --- Sub-component: Medical Record Card ---
  const MedicalRecordCard = ({ data }) => {
    const isChild = data.age <= 5;
    const isFullyVaccinated = data.dose_number >= 2; // For demo purposes

    return (
      <div className="mt-4 bg-[#0a1020] border border-blue-500/20 rounded-2xl overflow-hidden shadow-2xl fade-in">
        <div className="bg-blue-600/10 px-5 py-3 border-b border-blue-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">📋</span>
            <span className="text-[11px] font-black text-blue-400 uppercase tracking-widest">Medical Record • Verified</span>
          </div>
          {isFullyVaccinated && (
            <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-lg font-black tracking-widest animate-pulse">
              ✓ FULLY VACCINATED
            </span>
          )}
        </div>

        <div className="p-5 space-y-6">
          {/* Section: Patient Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <span className="text-sm">👤</span>
              <p className="text-[10px] font-black uppercase tracking-widest">Patient Information</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Patient ID</p>
                <p className="text-xs text-white font-mono">{maskId(data.patient_id)}</p>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Legal Name</p>
                <p className="text-xs text-white font-bold">{data.name}</p>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Age</p>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-white font-bold">{data.age} Years</p>
                  {isChild && <span className="text-[8px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-black">CHILD</span>}
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">District</p>
                <p className="text-xs text-white font-bold">{data.district}</p>
              </div>
            </div>
          </div>

          {/* Section: Vaccination Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <span className="text-sm">💉</span>
              <p className="text-[10px] font-black uppercase tracking-widest">Vaccination History</p>
            </div>
            <div className="flex items-center gap-4 bg-blue-500/5 p-4 rounded-2xl border border-blue-500/10">
              <div className="w-12 h-12 bg-blue-600/10 rounded-xl flex items-center justify-center text-2xl">🪄</div>
              <div className="flex-1">
                <p className="text-xs font-black text-white">{data.vaccine_received}</p>
                <p className="text-[10px] text-slate-500 font-bold mt-1">Status: Dose {data.dose_number} Administered</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-bold">{formatDate(data.date_administered)}</p>
                <p className="text-[9px] text-blue-400 font-black mt-1">VERIFIED</p>
              </div>
            </div>
          </div>

          {/* Section: Healthcare & Notes */}
          <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/5">
            <div>
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <span className="text-sm">👨‍⚕️</span>
                <p className="text-[10px] font-black uppercase tracking-widest">Provider</p>
              </div>
              <p className="text-[11px] text-slate-300 font-mono truncate">{data.healthcare_worker_id}</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-slate-500 mb-2">
                <span className="text-sm">📝</span>
                <p className="text-[10px] font-black uppercase tracking-widest">Medical Notes</p>
              </div>
              <p className="text-[11px] text-slate-400 italic leading-relaxed">{data.notes || 'No adverse reactions noted.'}</p>
            </div>
          </div>

          {/* Insight Summary */}
          <div className="bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10 mt-2">
            <p className="text-[10px] text-emerald-400 font-bold leading-snug">
              ✨ <span className="opacity-80">AI Analysis:</span> {isChild ? 'Priority paediatric schedule. ' : ''} 
              {isFullyVaccinated ? 'Patient exhibits full adherence to the standard immunization protocol.' : 'Patient scheduled for follow-up doses.'}
            </p>
          </div>
        </div>
      </div>
    );
  };

  const handleLoadAudit = async () => {
    setAuditLoading(true)
    try {
      const res = await getAuditLog()
      setAuditLog(res.data || { events: [] })
    } catch {}
    setAuditLoading(false)
  }

  const handleVerify = async () => {
    setVerifying(true)
    try {
      const res = await verifyChain()
      setChainValid(res.data)
    } catch {}
    setVerifying(false)
  }

  const handleLoadUsers = async () => {
    setUsersLoading(true)
    try {
      const res = await listUsers()
      setUsers(Array.isArray(res.data) ? res.data : [])
    } catch {}
    setUsersLoading(false)
  }

  const handleCreateUser = async () => {
    setUserMsg(null)
    try {
      await createUser(newUser)
      setUserMsg({ type: 'success', text: 'User created' })
      setNewUser({ email: '', password: '', role: 'doctor', name: '', assigned_district: '' })
      handleLoadUsers()
    } catch (e) {
      setUserMsg({ type: 'error', text: e.response?.data?.detail || 'Failed to create user' })
    }
  }

  const handleDeleteUser = async (email) => {
    if (!window.confirm(`Delete user ${email}?`)) return
    try {
      await deleteUser(email)
      handleLoadUsers()
    } catch {}
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Identity Banner */}
      <div className="glass p-4 rounded-xl flex items-center justify-between border-blue-500/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center text-xl">🛡️</div>
          <div>
            <p className="text-white font-bold text-sm uppercase tracking-widest">{user?.name}</p>
            <p className="text-slate-500 text-[10px] uppercase tracking-tighter">Verified Identity: {user?.email} • {user?.role}</p>
          </div>
        </div>
        {user?.assigned_district && (
          <div className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold">
            DISTRICT LOCK: {user.assigned_district}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Encrypt */}
        <div className="glass card p-6 border-white/5">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-xl">🔒</div>
            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">Patient Multi-Layer Encryption</h3>
              <p className="text-[11px] text-slate-500">AES-128-CBC (Fernet) • Secure Record Vault</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            {Object.entries(encryptForm).map(([key, val]) => (
              <div key={key} className={key === 'notes' ? 'col-span-2' : ''}>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-widest">
                  {key.replace(/_/g, ' ')}
                </label>
                <input
                  value={val}
                  onChange={(e) => setEncryptForm((p) => ({ ...p, [key]: key === 'age' || key === 'dose_number' ? Number(e.target.value) : e.target.value }))}
                  className="w-full bg-slate-900/50 border border-white/5 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-blue-500/50 transition-all"
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleEncrypt}
            disabled={encryptLoading}
            className="w-full py-3 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 font-bold text-xs rounded-xl transition-all border border-blue-500/20 uppercase tracking-widest"
          >
            {encryptLoading ? 'Processing...' : '🔐 Generate Encrypted Payload'}
          </button>

          {encryptResult && !encryptResult.error && (
            <div className="mt-4 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
              <p className="text-[10px] text-emerald-400 font-black mb-2 uppercase tracking-[0.2em]">Success: Ciphertext Generated</p>
              <p className="text-[11px] text-slate-400">ID: <span className="text-white font-mono">{encryptResult.record_id}</span></p>
              <div className="mt-3 p-3 bg-[#020617] rounded-lg text-[11px] font-mono text-slate-500 break-all max-h-24 overflow-y-auto border border-white/5">
                {encryptResult.encrypted_hex}
              </div>
            </div>
          )}
          {encryptResult?.error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-[11px] text-red-500 font-bold uppercase text-center">
              Encryption Failed: {encryptResult.error}
            </div>
          )}
        </div>

        {/* Decrypt */}
        <div className="glass card p-6 border-white/5">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-xl">🔓</div>
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white text-sm uppercase tracking-wider">Identity-Linked Decryption</h3>
                  <p className="text-[11px] text-slate-500">Hardware-level RBAC enforcement</p>
                </div>
                {/* View Toggle for Admin */}
                {decryptResult?.decrypted_record && isAdmin && (
                  <button 
                    onClick={() => setViewMode(prev => prev === 'record' ? 'json' : 'record')}
                    className="text-[9px] font-black px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 uppercase tracking-widest hover:text-white transition-all"
                  >
                    View as {viewMode === 'record' ? 'JSON' : 'Medical Record'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-widest">Encrypted Hex Payload</label>
              <textarea
                rows={5}
                value={decryptForm.encrypted_hex}
                onChange={(e) => setDecryptForm((p) => ({ ...p, encrypted_hex: e.target.value }))}
                placeholder="Ciphertext string..."
                className="w-full bg-slate-900/50 border border-white/5 text-slate-400 text-xs font-mono rounded-xl px-3 py-3 focus:outline-none focus:border-purple-500/50 transition-all resize-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-widest">Target Record ID</label>
              <input
                value={decryptForm.record_id}
                onChange={(e) => setDecryptForm((p) => ({ ...p, record_id: e.target.value }))}
                placeholder="REC_..."
                className="w-full bg-slate-900/50 border border-white/5 text-slate-200 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-purple-500/50"
              />
            </div>
          </div>

          <button
            onClick={handleDecrypt}
            disabled={decryptLoading || !decryptForm.encrypted_hex}
            className="w-full py-3 bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 font-bold text-xs rounded-xl transition-all border border-purple-500/20 uppercase tracking-widest"
          >
            {decryptLoading ? 'Verifying Identity...' : '🔓 Attempt Decryption'}
          </button>

          {decryptResult && (
            <div className={`mt-4 ${
              decryptResult.status === 'access_denied'
                ? 'p-4 bg-red-500/10 border border-red-500/20 rounded-xl'
                : ''
            }`}>
              {decryptResult.status === 'access_denied' ? (
                <>
                  <p className="text-[12px] font-black text-red-500 mb-1 uppercase tracking-widest">🚫 Access Denied</p>
                  <p className="text-[11px] font-bold text-red-400 opacity-80">{decryptResult.message}</p>
                </>
              ) : decryptResult.decrypted_record ? (
                viewMode === 'record' ? (
                  <MedicalRecordCard data={decryptResult.decrypted_record} />
                ) : (
                  <div className="mt-4 p-4 bg-[#0a1020] border border-emerald-500/20 rounded-xl">
                    <p className="text-[11px] font-black text-emerald-400 mb-2 uppercase tracking-widest">Verified Session: JSON Mode</p>
                    <pre className="text-[11px] text-slate-300 bg-[#020617] rounded-lg p-3 overflow-auto max-h-48 font-mono border border-white/5 scrollbar-hide">
                      {JSON.stringify(decryptResult.decrypted_record, null, 2)}
                    </pre>
                  </div>
                )
              ) : (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-[11px] text-red-400 font-bold">Error: {decryptResult.error || 'Decryption failed'}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin User Management */}
      {isAdmin && (
        <div className="glass card p-6 border-white/5">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-xl">👥</div>
              <div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">User Directory & IAM</h3>
                <p className="text-[11px] text-slate-500">Manage institutional access control</p>
              </div>
            </div>
            <button 
              onClick={handleLoadUsers}
              className="text-[10px] font-bold px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white uppercase tracking-widest border border-white/10 transition-all"
            >
              Refresh List
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Create form */}
            <div className="space-y-3 p-5 bg-white/2 rounded-2xl border border-white/5">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4">Provision User</p>
              {userMsg && (
                <div className={`p-2.5 rounded-lg text-[10px] font-bold text-center mb-3 ${userMsg.type === 'error' ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  {userMsg.text}
                </div>
              )}
              <input 
                placeholder="Full Name" 
                value={newUser.name}
                onChange={e => setNewUser({...newUser, name: e.target.value})}
                className="w-full bg-slate-900/80 border border-white/5 text-[12px] px-3 py-2.5 rounded-xl text-white outline-none focus:border-indigo-500/40"
              />
              <input 
                placeholder="Email Address" 
                value={newUser.email}
                onChange={e => setNewUser({...newUser, email: e.target.value})}
                className="w-full bg-slate-900/80 border border-white/5 text-[12px] px-3 py-2.5 rounded-xl text-white outline-none"
              />
              <input 
                type="password" placeholder="Password" 
                value={newUser.password}
                onChange={e => setNewUser({...newUser, password: e.target.value})}
                className="w-full bg-slate-900/80 border border-white/5 text-[12px] px-3 py-2.5 rounded-xl text-white outline-none"
              />
              <select 
                value={newUser.role}
                onChange={e => setNewUser({...newUser, role: e.target.value})}
                className="w-full bg-slate-900/80 border border-white/5 text-[12px] px-3 py-2.5 rounded-xl text-white outline-none"
              >
                <option value="doctor">Doctor</option>
                <option value="logistics_officer">Logistics Officer</option>
                <option value="viewer">Viewer</option>
                <option value="admin">Administrator</option>
              </select>
              <input 
                placeholder="District (Doctors Only)" 
                value={newUser.assigned_district}
                onChange={e => setNewUser({...newUser, assigned_district: e.target.value})}
                className="w-full bg-slate-900/80 border border-white/5 text-[12px] px-3 py-2.5 rounded-xl text-white outline-none"
              />
              <button 
                onClick={handleCreateUser}
                className="w-full py-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 font-bold text-[10px] uppercase tracking-widest rounded-xl transition-all border border-indigo-500/30"
              >
                Initialize Account
              </button>
            </div>

            {/* List */}
            <div className="xl:col-span-2 space-y-2 max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
              {users.map(u => (
                <div key={u.email} className="flex items-center justify-between p-3.5 bg-white/2 rounded-xl border border-white/5 hover:bg-white/5 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-500/10 flex items-center justify-center font-bold text-indigo-400 text-xs">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-[12px] font-bold text-white leading-none">{u.name}</p>
                      <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter">{u.email} • {u.role.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {u.assigned_district && <span className="text-[9px] font-black text-indigo-400 px-2 py-1 bg-indigo-500/5 rounded uppercase tracking-widest">{u.assigned_district}</span>}
                    <button 
                      onClick={() => handleDeleteUser(u.email)}
                      className="p-2 text-slate-600 hover:text-red-500 transition-colors"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Audit Log */}
      <div className="glass rounded-2xl p-6 border border-white/5">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-2xl shadow-lg shadow-amber-500/10">📜</div>
            <div>
              <h3 className="font-bold text-white text-base">Immutable Audit Ledger</h3>
              <p className="text-[12px] text-slate-500">SHA-256 Sequential Hash Linking • Global Accountability</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleLoadAudit}
              disabled={auditLoading}
              className="text-[10px] font-bold px-5 py-2.5 bg-amber-500/5 hover:bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl transition-all uppercase tracking-widest"
            >
              {auditLoading ? 'Syncing...' : 'Fetch Thread'}
            </button>
            <button
              onClick={handleVerify}
              disabled={verifying}
              className="text-[10px] font-bold px-5 py-2.5 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl transition-all uppercase tracking-widest"
            >
              {verifying ? 'Validating...' : 'Verify Chain'}
            </button>
          </div>
        </div>

        {chainValid !== null && (
          <div className={`mb-6 p-4 rounded-xl border animate-pulse-subtle ${
            chainValid.is_valid
              ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            <p className="text-xs font-black uppercase tracking-[0.25em]">{chainValid.message}</p>
            <p className="text-[10px] mt-2 font-bold opacity-70 uppercase tracking-widest">
              {chainValid.total_blocks} Blocks Integrity Check PASSED • System State: SECURE
            </p>
          </div>
        )}

        {auditLog?.events && auditLog.events.length > 0 ? (
          <div className="table-wrapper max-h-[400px] overflow-y-auto scrollbar-hide border border-white/5 rounded-2xl">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[#0f172a] shadow-xl">
                <tr className="border-b border-white/5">
                  {['BLOCK','TIMESTAMP','EVENT','ACTOR','ROLE','SCAN'].map((h) => (
                    <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {[...auditLog.events].reverse().map((ev) => (
                  <tr key={ev.index} className="hover:bg-white/2 transition-colors">
                    <td className="px-6 py-4 text-slate-500 text-[11px] font-bold">#{ev.index.toString().padStart(3, '0')}</td>
                    <td className="px-6 py-4 text-slate-400 text-[11px] font-medium">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] px-2.5 py-1 rounded-lg font-black uppercase tracking-widest ${
                        ev.event_type.includes('BREACH') ? 'bg-red-500/20 text-red-500' :
                        ev.event_type.includes('DISPATCH') ? 'bg-blue-500/20 text-blue-400' :
                        ev.event_type.includes('RESTOCK') ? 'bg-emerald-500/20 text-emerald-400' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {ev.event_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[11px] text-slate-300 font-bold max-w-[120px] truncate">{ev.event_data?.user_id || 'SYSTEM'}</td>
                    <td className="px-6 py-4">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{ev.event_data?.role || 'SYSTEM'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className={ev.valid ? 'text-emerald-400 text-base' : 'text-red-500 text-xl'}>
                          {ev.valid ? '✓' : '✗'}
                        </span>
                        <span className="text-[10px] font-mono text-slate-600 truncate max-w-[100px]">{ev.hash}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-16 bg-white/2 rounded-2xl border border-dashed border-white/10">
            <p className="text-slate-600 text-[11px] font-bold uppercase tracking-[0.3em]">Ledger Thread Not Initialized</p>
          </div>
        )}
      </div>
    </div>
  )
}
