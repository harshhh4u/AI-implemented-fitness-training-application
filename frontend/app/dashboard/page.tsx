'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Dumbbell, LogOut, Activity, Flame, Trophy, Zap, Loader2, Footprints, MessageSquare } from 'lucide-react';
import { getTodayDashboard, logSet } from '@/lib/api';
import { getCurrentUser, logout, User } from '@/lib/auth';
import TodaysLift from '@/components/TodaysLift';
import DailyFuel from '@/components/DailyFuel';
import ActivityTracker from '@/components/ActivityTracker';
import DirectLine from '@/components/DirectLine';

const B = {
  bg: '#080808',
  surface: '#121212',
  surface2: '#181818',
  border: '#1F1F1F',
  border2: '#2A2A2A',
  text: '#EAEAEA',
  muted: '#A1A1A1',
  subtle: '#5A5A5A',
  lime: '#10B981',
  limeBright: '#34D399',
  limeGlow: 'rgba(16,185,129,0.18)',
  amber: '#F59E0B',
  danger: '#EF4444',
};

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardData = await getTodayDashboard();
      setData(dashboardData);
    } catch (e: any) {
      setError(e.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const usr = await getCurrentUser();
      if (!usr) {
        router.push('/');
        return;
      }
      if (usr.role === 'TRAINER') {
        router.push('/trainer');
        return;
      }
      setUser(usr);
      await loadData();
    };
    init();
  }, [router, loadData]);

  // In-place workout set logging without route reloads or scroll jumps
  const handleLogSet = async (logPayload: {
    exercise_name: string;
    set_number: number;
    weight_kg?: number;
    reps?: number;
    rpe?: number;
  }) => {
    await logSet(logPayload);
    // Silent background refresh of food/macro totals without resetting page scroll
    getTodayDashboard()
      .then((fresh) =>
        setData((prev: any) => ({
          ...prev,
          food_totals: fresh.food_totals,
          todays_logs: fresh.todays_logs,
          activity: fresh.activity || prev?.activity,
        }))
      )
      .catch(() => {});
  };

  const handleActivitySaved = (steps: number, water: number) => {
    setData((prev: any) => ({
      ...prev,
      activity: { steps, water_liters: water },
    }));
  };

  if (loading) {
    return (
      <div
        style={{
          backgroundColor: B.bg,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <Loader2 size={48} color={B.lime} className="animate-spin" />
        <p
          style={{
            fontFamily: "'Oswald', sans-serif",
            color: B.text,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            fontSize: '1.1rem',
          }}
        >
          Loading Daily Protocol...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        style={{
          backgroundColor: B.bg,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            backgroundColor: B.surface,
            border: `1px solid ${B.danger}`,
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            maxWidth: '400px',
            boxShadow: '0 0 40px rgba(239,68,68,0.1)',
          }}
        >
          <Zap size={48} color={B.danger} style={{ margin: '0 auto 16px' }} />
          <h2
            style={{
              fontFamily: "'Oswald', sans-serif",
              color: B.text,
              marginBottom: '12px',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            System Sync Error
          </h2>
          <p style={{ color: B.muted, marginBottom: '24px', fontSize: '14px' }}>
            {error || 'Could not load today’s protocol'}
          </p>
          <button
            type="button"
            onClick={loadData}
            style={{
              backgroundColor: B.lime,
              color: '#080808',
              border: 'none',
              padding: '12px 28px',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: "'Oswald', sans-serif",
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              fontSize: '14px',
            }}
          >
            Retry Sync
          </button>
        </div>
      </div>
    );
  }

  const todayPlan: any[] = data.todays_plan || [];
  const todayLogs: any[] = data.todays_logs || [];
  const foodTotals = data.food_totals || {
    logged_calories: 0,
    logged_protein_g: 0,
    logged_carbs_g: 0,
    logged_fat_g: 0,
    entries: [],
  };
  const macroTargets = data.macro_targets || {
    target_calories: 2000,
    target_protein_g: 150,
    current_split_title: '',
  };
  const activityData = data.activity || { steps: 0, water_liters: 0.0 };

  const totalSets = todayPlan.reduce((acc: number, ex: any) => acc + (ex.sets || 0), 0);
  const loggedSets = todayLogs.length;
  const completionPct = totalSets > 0 ? Math.min(Math.round((loggedSets / totalSets) * 100), 100) : 0;

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'GOOD MORNING';
    if (h < 17) return 'GOOD AFTERNOON';
    return 'GOOD EVENING';
  })();

  const userName = user?.email?.split('@')[0]?.toUpperCase() ?? 'ATHLETE';

  return (
    <div style={{ backgroundColor: B.bg, minHeight: '100vh', color: B.text, paddingBottom: '64px' }}>
      {/* ── STICKY TOP NAV ────────────────────────────────────────────── */}
      <header
        style={{
          backgroundColor: B.bg,
          borderBottom: `1px solid ${B.limeGlow}`,
          padding: '0 24px',
          height: '56px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          boxShadow: `0 4px 30px ${B.limeGlow}`,
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '6px', background: B.limeGlow, borderRadius: '8px', display: 'flex' }}>
              <Dumbbell color={B.lime} size={20} />
            </div>
            <span
              style={{
                fontFamily: "'Oswald', sans-serif",
                fontSize: '1.25rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              FitCoach
            </span>
          </div>

          {/* Right side stats & logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: B.surface2,
                padding: '5px 12px',
                borderRadius: '999px',
                border: `1px solid ${B.border2}`,
              }}
            >
              <Trophy size={14} color={B.lime} />
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {completionPct}% protocol done
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: B.muted,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = B.text)}
              onMouseLeave={(e) => (e.currentTarget.style.color = B.muted)}
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px' }}>
        {/* ── BANNER CARD WITH SLEEK WATERMARK TYPOGRAPHY ────────────────── */}
        <div
          className="relative overflow-hidden p-8 rounded-2xl mb-8"
          style={{
            background: `linear-gradient(135deg, ${B.surface}, #171717)`,
            border: `1px solid ${B.border}`,
            boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
          }}
        >
          {/* Subtle Aggressive Watermark Text */}
          <div
            className="pointer-events-none absolute right-4 -bottom-4 select-none overflow-hidden"
            style={{
              fontFamily: "'Oswald', sans-serif",
              fontSize: 'clamp(4rem, 10vw, 8rem)',
              fontWeight: 900,
              color: 'rgba(255,255,255,0.02)',
              letterSpacing: '0.04em',
              lineHeight: 1,
              whiteSpace: 'nowrap',
              textTransform: 'uppercase',
            }}
          >
            DISCIPLINE OVER MOTIVATION
          </div>

          <div className="relative z-10">
            <p
              style={{
                color: B.lime,
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                marginBottom: '6px',
              }}
            >
              ⚡ DAILY PROTOCOL · NO COMPROMISE
            </p>
            <h1
              style={{
                fontFamily: "'Oswald', sans-serif",
                fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
                margin: '0 0 6px 0',
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
                lineHeight: 1.05,
              }}
            >
              {greeting}, {userName}
            </h1>
            <p style={{ color: B.muted, fontSize: '15px', margin: 0, fontWeight: 500 }}>
              Split: <strong style={{ color: B.text }}>{macroTargets.current_split_title || 'Push / Pull / Legs'}</strong>
              {' · '}
              Execute every set. Log every gram. No excuses.
            </p>
          </div>
        </div>

        {/* ── PROTOCOL SUMMARY STATS ──────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: 'Sets Finished',
              val: `${loggedSets}/${totalSets}`,
              sub: 'Lifts today',
              color: B.lime,
              icon: <Dumbbell size={18} color={B.lime} />,
            },
            {
              label: 'Calories In',
              val: `${Math.round(foodTotals.logged_calories)}`,
              sub: `Target: ${macroTargets.target_calories} kcal`,
              color: B.amber,
              icon: <Flame size={18} color={B.amber} />,
            },
            {
              label: 'Protein Consumed',
              val: `${Math.round(foodTotals.logged_protein_g)}g`,
              sub: `Target: ${macroTargets.target_protein_g}g`,
              color: B.limeBright,
              icon: <Activity size={18} color={B.limeBright} />,
            },
            {
              label: 'Steps / Water',
              val: `${activityData.steps || 0}`,
              sub: `${activityData.water_liters || 0}L hydrated`,
              color: '#38BDF8',
              icon: <Footprints size={18} color="#38BDF8" />,
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl relative overflow-hidden"
              style={{
                background: B.surface,
                border: `1px solid ${B.border}`,
                boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: B.muted }}>
                  {item.label}
                </span>
                {item.icon}
              </div>
              <div
                style={{
                  fontFamily: "'Oswald', sans-serif",
                  fontSize: '1.75rem',
                  fontWeight: 700,
                  color: item.color,
                  lineHeight: 1,
                }}
              >
                {item.val}
              </div>
              <div className="text-[11px] font-medium mt-1" style={{ color: B.subtle }}>
                {item.sub}
              </div>
            </div>
          ))}
        </div>

        {/* ── UNIFIED DAILY CLIENT LOGGING PROTOCOL (3 DEDICATED CARDS) ──── */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap size={18} style={{ color: B.lime }} />
              <h2
                style={{
                  margin: 0,
                  fontFamily: "'Oswald', sans-serif",
                  fontSize: '1.4rem',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: B.text,
                }}
              >
                Daily Protocol Logging
              </h2>
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: B.muted }}>
              Auto-saves in place · Offline SQLite
            </span>
          </div>

          {/* 3 Unified Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Card A: WORKOUT LOG */}
            <div className="lg:col-span-1 h-full">
              <TodaysLift
                workoutPlan={todayPlan}
                todayLogs={todayLogs}
                onLogSet={handleLogSet}
              />
            </div>

            {/* Card B: NATURAL LANGUAGE FOOD LOG */}
            <div className="lg:col-span-1 h-full">
              <DailyFuel
                targetCalories={macroTargets.target_calories}
                targetCaloriesMin={macroTargets.target_calories_min}
                targetCaloriesMax={macroTargets.target_calories_max}
                targetProtein={macroTargets.target_protein_g}
                targetProteinMin={macroTargets.target_protein_min}
                targetProteinMax={macroTargets.target_protein_max}
                foodTotals={foodTotals}
                onRefresh={loadData}
              />
            </div>

            {/* Card C: ACTIVITY TRACKER + COACH DIRECT LINE */}
            <div className="lg:col-span-1 flex flex-col gap-6">
              {/* Activity Tracker Card */}
              <ActivityTracker
                initialSteps={activityData.steps}
                initialWater={activityData.water_liters}
                onActivitySaved={handleActivitySaved}
              />

              {/* Direct Line Chat Card */}
              <div
                className="card relative overflow-hidden flex flex-col"
                style={{
                  background: B.surface,
                  border: `1px solid ${B.border}`,
                  boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
                  height: '420px',
                }}
              >
                <div
                  className="flex items-center gap-2 pb-3 mb-3"
                  style={{ borderBottom: `1px solid ${B.border2}` }}
                >
                  <MessageSquare size={18} style={{ color: B.lime }} />
                  <h3
                    style={{
                      margin: 0,
                      fontFamily: "'Oswald', sans-serif",
                      fontSize: '1.05rem',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: B.text,
                    }}
                  >
                    Coach & AI Fallback
                  </h3>
                </div>
                <div className="flex-1 min-h-0">
                  <DirectLine clientId={user?.id || ''} currentUserId={user?.id || ''} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
