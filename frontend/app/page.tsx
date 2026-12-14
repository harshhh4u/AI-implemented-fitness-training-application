'use client';
import { useState } from 'react';
import { Dumbbell, Zap, Mail, Lock } from 'lucide-react';
import { login, signup, setToken } from '@/lib/api';

const BG = '#080808';
const SURFACE = '#121212';
const LIME = '#10B981';
const AMBER = '#F59E0B';
const DANGER = '#EF4444';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CLIENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      if (isLogin) {
        const data = await login(email, password);
        setToken(data.access_token);
        window.location.href = '/dashboard';
      } else {
        await signup({ email, password, role });
        const data = await login(email, password);
        setToken(data.access_token);
        window.location.href = role === 'TRAINER' ? '/trainer' : '/dashboard';
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center relative overflow-hidden animate-fade-in"
      style={{ background: BG }}>
      
      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: `
          repeating-linear-gradient(rgba(255,255,255,0.015) 0px, transparent 1px, transparent 60px, rgba(255,255,255,0.015) 60px),
          repeating-linear-gradient(90deg, rgba(255,255,255,0.015) 0px, transparent 1px, transparent 60px, rgba(255,255,255,0.015) 60px)
        `
      }} />
      
      {/* Atmospheric blobs */}
      <div className="absolute pointer-events-none" style={{ top: '-10%', left: '50%', transform: 'translateX(-50%)', width: '700px', height: '400px', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(16,185,129,0.06), transparent)', filter: 'blur(60px)' }} />
      <div className="absolute pointer-events-none" style={{ bottom: '-5%', right: '-5%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(245,158,11,0.04), transparent)', filter: 'blur(40px)' }} />

      <div className="w-full max-w-md px-4 z-10">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative mb-5">
            <div className="absolute inset-0 rounded-xl blur-2xl" style={{ background: 'rgba(16,185,129,0.25)' }} />
            <div className="relative p-5 rounded-xl" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)' }}>
              <Dumbbell className="w-12 h-12" style={{ color: LIME }} />
            </div>
          </div>
          <h1 style={{ fontFamily: "'Oswald', sans-serif", fontSize: '2.8rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#EAEAEA', marginBottom: '8px' }}>FitCoach</h1>
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5" style={{ color: LIME }} />
            <p style={{ color: LIME, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.25em', textTransform: 'uppercase' }}>Train Smarter. Not Harder.</p>
            <Zap className="w-3.5 h-3.5" style={{ color: LIME }} />
          </div>
        </div>

        {/* Card */}
        <div style={{ background: 'rgba(18,18,18,0.85)', border: '1px solid #1F1F1F', borderRadius: '16px', padding: '32px', backdropFilter: 'blur(24px)', boxShadow: '0 0 60px rgba(16,185,129,0.06), 0 24px 80px rgba(0,0,0,0.8)' }}>
          {/* Tabs */}
          <div className="flex p-1 mb-7" style={{ background: '#080808', border: '1px solid #1F1F1F', borderRadius: '10px' }}>
            <button onClick={() => setIsLogin(true)}
              className="flex-1 py-2 text-sm font-bold uppercase tracking-widest transition-all"
              style={isLogin ? { background: 'rgba(16,185,129,0.15)', color: LIME, borderRadius: '8px', border: '1px solid rgba(16,185,129,0.25)' } : { color: '#5A5A5A' }}>
              Sign In
            </button>
            <button onClick={() => setIsLogin(false)}
              className="flex-1 py-2 text-sm font-bold uppercase tracking-widest transition-all"
              style={!isLogin ? { background: 'rgba(16,185,129,0.15)', color: LIME, borderRadius: '8px', border: '1px solid rgba(16,185,129,0.25)' } : { color: '#5A5A5A' }}>
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#5A5A5A' }} />
              <input type="email" placeholder="Email address" required value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                style={{ paddingLeft: '38px' }}
              />
            </div>
            {/* Password */}
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: '#5A5A5A' }} />
              <input type="password" placeholder="Password" required value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                style={{ paddingLeft: '38px' }}
              />
            </div>
            {!isLogin && (
              <select value={role} onChange={(e) => setRole(e.target.value)}
                className="input-field" style={{ appearance: 'none' }}>
                <option value="CLIENT">I am a Client</option>
                <option value="TRAINER">I am a Trainer</option>
              </select>
            )}
            {error && (
              <div className="text-sm font-semibold text-center py-2.5 px-4 rounded-lg"
                style={{ background: 'rgba(239,68,68,0.1)', color: DANGER, border: '1px solid rgba(239,68,68,0.3)' }}>
                {error}
              </div>
            )}
            <button type="submit" disabled={loading}
              className="btn-primary w-full mt-2" style={{ width: '100%' }}>
              {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
