import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loadingForm, setLoadingForm] = useState(false);
  const { login, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!authLoading && user) {
      navigate('/', { replace: true });
    }
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#060c1a] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-white/10 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoadingForm(true);
    setError('');
    
    const result = await login(email, password);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  const demoUsers = [
    { label: 'Admin', email: 'admin@vaxai.ai', pass: 'admin123' },
    { label: 'Doctor (Chennai)', email: 'doctor_chennai@vaxai.ai', pass: 'doctor123' },
    { label: 'Logistics', email: 'logistics@vaxai.ai', pass: 'logistics123' },
    { label: 'Viewer', email: 'viewer@vaxai.ai', pass: 'viewer123' },
  ];

  return (
    <div className="min-h-screen bg-[#060c1a] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px]" />

      <div className="w-full max-w-md glass card p-8 fade-in relative z-10 border border-white/10 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600/20 text-blue-400 text-3xl mb-4 border border-blue-500/20 shadow-lg shadow-blue-500/10">
            💉
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">VaxAI</h1>
          <p className="text-slate-400 mt-2 text-sm">Secure Vaccine Distribution Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center animate-shake">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all outline-none"
              placeholder="name@vaxai.ai"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loadingForm}
            className="w-full glass-button py-3.5 flex items-center justify-center gap-2"
          >
            {loadingForm ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <>Sign In <span>→</span></>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/5">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center mb-4">Quick Demo Access</p>
          <div className="grid grid-cols-2 gap-2">
            {demoUsers.map((u) => (
              <button
                key={u.label}
                onClick={() => { setEmail(u.email); setPassword(u.pass); }}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-[10px] text-slate-300 transition-colors text-left group"
              >
                <div className="font-semibold group-hover:text-blue-400 transition-colors uppercase tracking-widest text-[9px] mb-0.5">{u.label}</div>
                <div className="opacity-50">{u.email}</div>
              </button>
            ))}
          </div>
        </div>
        
        <p className="mt-8 text-center text-[10px] text-slate-500">
          Zero Trust Security Enforced • Protected by RSA-2048
        </p>
      </div>
    </div>
  );
}
