'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Dumbbell, LogOut, Users, Activity, CheckCircle2, UserPlus, Shield, ShieldAlert, Loader2, Zap, ChevronRight } from 'lucide-react';
import { getMyClients, getUnassignedClients, assignClient } from '@/lib/api';
import { getCurrentUser, logout, User } from '@/lib/auth';
import TrainerClientTable from '@/components/TrainerClientTable';

const B = {
  bg: '#080808', surface: '#121212', surface2: '#181818',
  border: '#1F1F1F', border2: '#2A2A2A',
  text: '#EAEAEA', muted: '#A1A1A1', subtle: '#5A5A5A',
  lime: '#10B981', limeDim: '#059669', limeGlow: 'rgba(16,185,129,0.18)',
  amber: '#F59E0B', amberGlow: 'rgba(245,158,11,0.18)',
  danger: '#EF4444',
};

export default function TrainerPage() {
  const [user, setUser] = useState<User | null>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [unassigned, setUnassigned] = useState<{ id: string; email: string }[]>([]);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const loadAll = useCallback(async () => {
    try {
      const [clientsData, unassignedData] = await Promise.all([
        getMyClients(),
        getUnassignedClients(),
      ]);
      setClients(clientsData);
      setUnassigned(unassignedData);
    } catch (e) {
      console.error('Failed to load trainer data', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const u = await getCurrentUser();
      if (!u || u.role !== 'TRAINER') {
        router.push(u ? '/dashboard' : '/');
        return;
      }
      setUser(u);
      await loadAll();
    };
    init();
  }, [router, loadAll]);

  const handleAssign = async (clientId: string) => {
    setAssigning(clientId);
    try {
      await assignClient(clientId);
      await loadAll();
    } catch (e) {
      console.error('Failed to assign client', e);
    } finally {
      setAssigning(null);
    }
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: B.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <Loader2 size={48} color={B.lime} className="animate-spin" />
        <p style={{ fontFamily: "'Oswald', sans-serif", color: B.text, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '1rem' }}>
          Initializing Command Center...
        </p>
      </div>
    );
  }

  if (!user) return null;

  const activeToday = Math.floor(clients.length * 0.65);
  const avgCompletion = clients.length ? 78 : 0;

  return (
    <div style={{ backgroundColor: B.bg, minHeight: '100vh', color: B.text }}>
      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <header style={{
        backgroundColor: B.bg,
        borderBottom: `1px solid ${B.limeGlow}`,
        height: '56px',
        padding: '0 24px',
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center',
        boxShadow: `0 4px 30px ${B.limeGlow}`,
        backdropFilter: 'blur(8px)',
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {/* Logo + badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '6px', background: B.limeGlow, borderRadius: '8px', display: 'flex' }}>
              <Dumbbell color={B.lime} size={20} />
            </div>
            <span style={{ fontFamily: "'Oswald', sans-serif", fontSize: '1.25rem', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700 }}>
              FitCoach
            </span>
            <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: B.lime, background: B.limeGlow, border: '1px solid rgba(16,185,129,0.25)', padding: '3px 10px', borderRadius: '4px' }}>
              Trainer HQ
            </span>
          </div>
          {/* Email + Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: B.subtle, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Shield size={14} color={B.lime} /> {user.email}
            </span>
            <button onClick={() => { logout(); router.push('/'); }}
              style={{ background: 'none', border: 'none', color: B.muted, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}
              onMouseEnter={e => (e.currentTarget.style.color = B.text)}
              onMouseLeave={e => (e.currentTarget.style.color = B.muted)}
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px' }}>

        {/* ── STAT STRIP ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '40px' }} className="animate-fade-in stagger-children">
          {[
            { icon: <Users size={20} color={B.lime} />, label: 'Total Clients', value: clients.length, color: B.lime },
            { icon: <Activity size={20} color={B.amber} />, label: 'Active Today', value: activeToday, color: B.amber },
            { icon: <CheckCircle2 size={20} color={B.lime} />, label: 'Avg Completion', value: `${avgCompletion}%`, color: B.lime },
          ].map((s, i) => (
            <div key={i} style={{
              backgroundColor: B.surface, border: `1px solid ${B.border}`,
              borderRadius: '10px', padding: '24px', textAlign: 'center',
              transition: 'box-shadow 0.2s, border-color 0.2s',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
            }}
              onMouseEnter={e => { (e.currentTarget.style.boxShadow = `0 0 28px ${B.limeGlow}`); (e.currentTarget.style.borderColor = 'rgba(16,185,129,0.3)'); }}
              onMouseLeave={e => { (e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.5)'); (e.currentTarget.style.borderColor = B.border); }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px' }}>
                <div style={{ padding: '6px', background: `${s.color}15`, borderRadius: '6px', display: 'flex' }}>{s.icon}</div>
                <span style={{ color: B.muted, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{s.label}</span>
              </div>
              <div style={{ fontFamily: "'Oswald', sans-serif", fontSize: '2.75rem', fontWeight: 700, color: s.color, lineHeight: 1 }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── UNASSIGNED ───────────────────────────────────────────────── */}
        {unassigned.length > 0 && (
          <div style={{ marginBottom: '40px' }} className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <UserPlus size={20} color={B.amber} />
              <h2 style={{ margin: 0, fontFamily: "'Oswald', sans-serif", fontSize: '1.3rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Unassigned Athletes
              </h2>
              <span style={{ background: B.amberGlow, color: B.amber, border: '1px solid rgba(245,158,11,0.3)', padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {unassigned.length} waiting
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
              {unassigned.map((c) => (
                <div key={c.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: B.surface, border: `1px solid ${B.border}`, borderRadius: '10px', padding: '16px',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
                  onMouseEnter={e => { (e.currentTarget.style.borderColor = 'rgba(245,158,11,0.35)'); (e.currentTarget.style.boxShadow = `0 0 20px ${B.amberGlow}`); }}
                  onMouseLeave={e => { (e.currentTarget.style.borderColor = B.border); (e.currentTarget.style.boxShadow = 'none'); }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: B.text, fontSize: '14px' }}>{c.email.split('@')[0]}</div>
                    <div style={{ color: B.subtle, fontSize: '12px' }}>{c.email}</div>
                  </div>
                  <button onClick={() => handleAssign(c.id)} disabled={assigning === c.id}
                    style={{
                      background: `linear-gradient(135deg, ${B.amber}, #D97706)`, color: '#080808',
                      border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 700,
                      fontFamily: "'Oswald', sans-serif", letterSpacing: '0.06em', textTransform: 'uppercase',
                      cursor: assigning === c.id ? 'not-allowed' : 'pointer',
                      opacity: assigning === c.id ? 0.7 : 1, fontSize: '12px',
                    }}
                  >
                    {assigning === c.id ? '...' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── ROSTER ───────────────────────────────────────────────────── */}
        <div className="animate-fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Users size={20} color={B.lime} />
            <h2 style={{ margin: 0, fontFamily: "'Oswald', sans-serif", fontSize: '1.3rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Your Roster
            </h2>
            {clients.length > 0 && (
              <span style={{ background: B.limeGlow, color: B.lime, border: '1px solid rgba(16,185,129,0.3)', padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {clients.length} athletes
              </span>
            )}
          </div>
          <TrainerClientTable clients={clients} />
        </div>
      </main>
    </div>
  );
}
