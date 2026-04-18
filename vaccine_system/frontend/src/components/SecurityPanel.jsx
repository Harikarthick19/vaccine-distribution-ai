import React, { useState } from 'react'
import { encryptRecord, decryptRecord, getAuditLog, verifyChain } from '../services/api'

/**
 * SecurityPanel — Encrypt/decrypt patient records with RBAC, and audit log viewer.
 */
export default function SecurityPanel() {
  const [encryptForm, setEncryptForm] = useState({
    patient_id: 'PAT_0042',
    name: 'Priya Kumar',
    age: 2,
    district: 'Chennai',
    vaccine_received: 'OPV',
    dose_number: 2,
    date_administered: '2024-04-15',
    healthcare_worker_id: 'HW_4521',
    notes: 'No adverse reactions',
  })
  const [encryptResult, setEncryptResult] = useState(null)
  const [encryptLoading, setEncryptLoading] = useState(false)

  const [decryptForm, setDecryptForm] = useState({ encrypted_hex: '', record_id: '', role: 'doctor' })
  const [decryptResult, setDecryptResult] = useState(null)
  const [decryptLoading, setDecryptLoading] = useState(false)

  const [auditLog, setAuditLog] = useState(null)
  const [auditLoading, setAuditLoading] = useState(false)
  const [chainValid, setChainValid] = useState(null)
  const [verifying, setVerifying] = useState(false)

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
      setEncryptResult({ error: e.message })
    }
    setEncryptLoading(false)
  }

  const handleDecrypt = async () => {
    setDecryptLoading(true)
    setDecryptResult(null)
    try {
      const res = await decryptRecord(decryptForm)
      setDecryptResult(res.data)
    } catch (e) {
      setDecryptResult({ error: e.message })
    }
    setDecryptLoading(false)
  }

  const handleLoadAudit = async () => {
    setAuditLoading(true)
    try {
      const res = await getAuditLog()
      setAuditLog(res.data)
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

  const ROLES = ['admin', 'doctor', 'logistics_officer', 'viewer']

  return (
    <div className="space-y-6 fade-in">
      {/* Encrypt / Decrypt panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Encrypt */}
        <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center text-xl">🔒</div>
            <div>
              <h3 className="font-semibold text-white">Encrypt Patient Record</h3>
              <p className="text-xs text-slate-500">AES-128-CBC (Fernet) encryption</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            {Object.entries(encryptForm).map(([key, val]) => (
              <div key={key} className={key === 'notes' ? 'col-span-2' : ''}>
                <label className="block text-xs text-slate-400 mb-1 capitalize">
                  {key.replace(/_/g, ' ')}
                </label>
                <input
                  value={val}
                  onChange={(e) => setEncryptForm((p) => ({ ...p, [key]: key === 'age' || key === 'dose_number' ? Number(e.target.value) : e.target.value }))}
                  className="w-full bg-[#0f172a] border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleEncrypt}
            disabled={encryptLoading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition-all"
          >
            {encryptLoading ? '🔐 Encrypting...' : '🔐 Encrypt Record'}
          </button>

          {encryptResult && !encryptResult.error && (
            <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-xs text-green-400 font-semibold mb-2">✅ Encrypted successfully</p>
              <p className="text-xs text-slate-400">Record ID: <span className="text-white font-mono">{encryptResult.record_id}</span></p>
              <p className="text-xs text-slate-400 mt-1">Length: <span className="text-white">{encryptResult.hex_length} chars</span></p>
              <div className="mt-2 p-2 bg-[#0f172a] rounded text-xs font-mono text-slate-400 break-all max-h-20 overflow-y-auto">
                {encryptResult.encrypted_hex?.substring(0, 120)}...
              </div>
            </div>
          )}
          {encryptResult?.error && (
            <p className="mt-3 text-xs text-red-400">❌ {encryptResult.error}</p>
          )}
        </div>

        {/* Decrypt */}
        <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center text-xl">🔓</div>
            <div>
              <h3 className="font-semibold text-white">Decrypt Record</h3>
              <p className="text-xs text-slate-500">Role-based access control enforced</p>
            </div>
          </div>

          <div className="space-y-3 mb-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Encrypted Hex</label>
              <textarea
                rows={4}
                value={decryptForm.encrypted_hex}
                onChange={(e) => setDecryptForm((p) => ({ ...p, encrypted_hex: e.target.value }))}
                placeholder="Paste encrypted hex string here (or use Encrypt result above)..."
                className="w-full bg-[#0f172a] border border-slate-700 text-slate-200 text-xs font-mono rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500 transition-colors resize-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Record ID</label>
              <input
                value={decryptForm.record_id}
                onChange={(e) => setDecryptForm((p) => ({ ...p, record_id: e.target.value }))}
                className="w-full bg-[#0f172a] border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Role (RBAC)</label>
              <select
                value={decryptForm.role}
                onChange={(e) => setDecryptForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full bg-[#0f172a] border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.replace(/_/g, ' ').slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleDecrypt}
            disabled={decryptLoading || !decryptForm.encrypted_hex}
            className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition-all"
          >
            {decryptLoading ? '🔓 Decrypting...' : '🔓 Decrypt Record'}
          </button>

          {decryptResult && (
            <div className={`mt-4 p-3 rounded-lg border ${
              decryptResult.status === 'access_denied'
                ? 'bg-red-500/10 border-red-500/30'
                : 'bg-green-500/10 border-green-500/20'
            }`}>
              {decryptResult.status === 'access_denied' ? (
                <>
                  <p className="text-sm font-bold text-red-400 mb-1">🚫 Access Denied</p>
                  <p className="text-xs text-red-300">{decryptResult.message}</p>
                </>
              ) : decryptResult.decrypted_record ? (
                <>
                  <p className="text-xs font-semibold text-green-400 mb-2">✅ Decrypted successfully (Role: {decryptResult.role})</p>
                  <pre className="text-xs text-slate-300 bg-[#0f172a] rounded p-2 overflow-auto max-h-40 font-mono">
                    {JSON.stringify(decryptResult.decrypted_record, null, 2)}
                  </pre>
                </>
              ) : (
                <p className="text-xs text-red-400">{decryptResult.error || 'Decryption failed'}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-[#1e293b] border border-slate-700/50 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center text-xl">📋</div>
            <div>
              <h3 className="font-semibold text-white">Audit Log — Hash Chain</h3>
              <p className="text-xs text-slate-500">SHA-256 tamper-proof ledger</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleLoadAudit}
              disabled={auditLoading}
              className="text-xs px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 rounded-lg transition-all"
            >
              {auditLoading ? 'Loading...' : '📋 Load Audit Log'}
            </button>
            <button
              onClick={handleVerify}
              disabled={verifying}
              className="text-xs px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/30 rounded-lg transition-all"
            >
              {verifying ? 'Verifying...' : '✅ Verify Chain'}
            </button>
          </div>
        </div>

        {chainValid !== null && (
          <div className={`mb-4 p-3 rounded-lg border ${
            chainValid.is_valid
              ? 'bg-green-500/10 border-green-500/30 text-green-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            <p className="text-sm font-semibold">{chainValid.message}</p>
            <p className="text-xs mt-1 opacity-70">
              {chainValid.total_blocks} blocks verified • Algorithm: {chainValid.verification_algorithm}
            </p>
          </div>
        )}

        {auditLog?.events?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50">
                  {['#', 'Timestamp', 'Event Type', 'Hash', 'Valid'].map((h) => (
                    <th key={h} className="px-4 py-2 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {auditLog.events.map((ev) => (
                  <tr key={ev.index} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className="px-4 py-2 text-slate-500 text-xs">{ev.index}</td>
                    <td className="px-4 py-2 text-slate-400 text-xs font-mono">
                      {new Date(ev.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded font-mono ${
                        ev.event_type.includes('BREACH') ? 'bg-red-500/20 text-red-400' :
                        ev.event_type.includes('DISPATCH') ? 'bg-blue-500/20 text-blue-400' :
                        ev.event_type.includes('RESTOCK') ? 'bg-green-500/20 text-green-400' :
                        'bg-slate-700 text-slate-300'
                      }`}>
                        {ev.event_type}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-xs font-mono text-slate-500">{ev.hash}</td>
                    <td className="px-4 py-2">
                      <span className={ev.valid ? 'text-green-400 text-sm' : 'text-red-400 text-sm'}>
                        {ev.valid ? '✓' : '✗'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500 text-sm text-center py-6">
            Click "Load Audit Log" to view the tamper-proof event chain
          </p>
        )}
      </div>
    </div>
  )
}
