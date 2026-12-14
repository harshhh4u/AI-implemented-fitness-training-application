'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Dumbbell, ChevronLeft, User2, Calendar, MessageCircle,
  ListChecks, Save, Plus, Trash2, Activity, Loader2, Zap, Sparkles,
} from 'lucide-react';
import {
  getClientProfile, updateClientProfile,
  getClientPlan, createPlanEntry, deletePlanEntry,
  getClientLogsToday, generateWorkout,
} from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import TrainerDirectLine from '@/components/TrainerDirectLine';

// ── Types ──────────────────────────────────────────────────────────────────────
interface ClientProfile {
  target_calories: number;
  target_calories_min?: number;
  target_calories_max?: number;
  target_protein_g: number;
  target_protein_min?: number;
  target_protein_max?: number;
  current_split_title: string;
  active_injuries: string | null;
  trainer_notes: string | null;
}

interface PlanEntry {
  id: string;
  day_of_week: number;
  exercise_name: string;
  sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  notes: string | null;
}

interface GeneratedExercise {
  exercise_name: string;
  sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  notes: string | null;
  rest_seconds: number;
  exercise_type: 'compound' | 'isolation';
}

interface DailyLog {
  id: string;
  exercise_name: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  rpe: number | null;
  logged_at: string;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const THEME = {
  bg: '#080808',
  surface: '#121212',
  surfaceHover: '#181818',
  border: '#1F1F1F',
  border2: '#2A2A2A',
  text: '#EAEAEA',
  muted: '#A1A1A1',
  subtle: '#5A5A5A',
  lime: '#10B981',
  limeBright: '#34D399',
  limeDim: '#059669',
  limeGlow: 'rgba(16,185,129,0.18)',
  amber: '#F59E0B',
  amberGlow: 'rgba(245,158,11,0.18)',
  danger: '#EF4444',
  dangerGlow: 'rgba(239,68,68,0.18)',
};

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;
  const [activeTab, setActiveTab] = useState<'profile' | 'plan' | 'logs' | 'chat'>('profile');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const check = async () => {
      const u = await getCurrentUser();
      if (!u || u.role !== 'TRAINER') {
        router.push(u ? '/dashboard' : '/');
        return;
      }
      setLoading(false);
    };
    check();
  }, [router]);

  const tabs = [
    { key: 'profile', label: 'Profile', icon: <User2 className="w-4 h-4" /> },
    { key: 'plan', label: 'Workout Plan', icon: <Calendar className="w-4 h-4" /> },
    { key: 'logs', label: "Today's Logs", icon: <ListChecks className="w-4 h-4" /> },
    { key: 'chat', label: 'Chat', icon: <MessageCircle className="w-4 h-4" /> },
  ] as const;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: THEME.bg }}>
        <Loader2 className="w-10 h-10 animate-spin" style={{ color: THEME.lime }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: THEME.bg, color: THEME.text }}>
      {/* Nav */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md"
        style={{ background: 'rgba(13,17,23,0.85)', borderBottom: `1px solid ${THEME.border}` }}
      >
        <div className="max-w-5xl mx-auto px-4 md:px-8 h-14 flex items-center gap-4">
          <button
            onClick={() => router.push('/trainer')}
            className="flex items-center gap-1.5 text-sm transition-colors"
            style={{ color: THEME.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = THEME.text)}
            onMouseLeave={e => (e.currentTarget.style.color = THEME.muted)}
          >
            <ChevronLeft className="w-4 h-4" /> Trainer HQ
          </button>
          <div className="h-4 w-px" style={{ background: THEME.border }} />
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4" style={{ color: THEME.lime }} />
            <span className="font-semibold text-sm">Client Detail</span>
          </div>
          <span className="text-xs font-mono hidden md:block" style={{ color: THEME.subtle }}>
            {clientId.slice(0, 8)}…
          </span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 md:px-8 py-8">
        {/* Tab bar */}
        <div
          className="flex gap-1 p-1 rounded-xl mb-8 w-fit"
          style={{ background: THEME.surface, border: `1px solid ${THEME.border}` }}
        >
          {tabs.map((t) => (
            <button
              key={t.key}
              id={`tab-${t.key}`}
              onClick={() => setActiveTab(t.key)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
              style={
                activeTab === t.key
                  ? { background: THEME.lime, color: THEME.bg }
                  : { color: THEME.muted }
              }
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'profile' && <ProfileTab clientId={clientId} />}
        {activeTab === 'plan' && <PlanTab clientId={clientId} />}
        {activeTab === 'logs' && <LogsTab clientId={clientId} />}
        {activeTab === 'chat' && (
          <div
            className="rounded-xl flex flex-col"
            style={{ background: THEME.surface, border: `1px solid ${THEME.border}`, height: '600px', padding: '24px' }}
          >
            <div className="flex items-center gap-3 mb-4 pb-4 shrink-0" style={{ borderBottom: `1px solid ${THEME.border}` }}>
              <MessageCircle className="w-5 h-5" style={{ color: THEME.text }} />
              <h2 className="text-lg font-bold">Client Chat</h2>
            </div>
            <div className="flex-1 min-h-0">
              <TrainerDirectLine clientId={clientId} clientEmail={clientId.slice(0, 8) + '…'} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Profile Tab ────────────────────────────────────────────────────────────────
function ProfileTab({ clientId }: { clientId: string }) {
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [form, setForm] = useState({
    target_calories: 2000, target_calories_min: '', target_calories_max: '',
    target_protein_g: 150, target_protein_min: '', target_protein_max: '',
    current_split_title: '', active_injuries: '', trainer_notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getClientProfile(clientId)
      .then((p: any) => {
        setProfile(p);
        setForm({
          target_calories: p.target_calories,
          target_calories_min: p.target_calories_min ?? '',
          target_calories_max: p.target_calories_max ?? '',
          target_protein_g: p.target_protein_g,
          target_protein_min: p.target_protein_min ?? '',
          target_protein_max: p.target_protein_max ?? '',
          current_split_title: p.current_split_title || '',
          active_injuries: p.active_injuries || '',
          trainer_notes: p.trainer_notes || '',
        });
      })
      .catch(() => setError('Failed to load profile'));
  }, [clientId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(''); setSaved(false);
    try {
      await updateClientProfile(clientId, {
        target_calories: form.target_calories,
        target_calories_min: form.target_calories_min ? Number(form.target_calories_min) : undefined,
        target_calories_max: form.target_calories_max ? Number(form.target_calories_max) : undefined,
        target_protein_g: form.target_protein_g,
        target_protein_min: form.target_protein_min ? Number(form.target_protein_min) : undefined,
        target_protein_max: form.target_protein_max ? Number(form.target_protein_max) : undefined,
        current_split_title: form.current_split_title,
        active_injuries: form.active_injuries || undefined,
        trainer_notes: form.trainer_notes || undefined,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (!profile && !error) return (
    <div className="flex justify-center py-20">
      <Loader2 className="w-8 h-8 animate-spin" style={{ color: THEME.lime }} />
    </div>
  );

  const labelCls = 'block text-xs font-semibold uppercase tracking-wider mb-2';
  const inputStyle = {
    width: '100%', padding: '10px 16px', borderRadius: '8px',
    background: THEME.bg, border: `1px solid ${THEME.border}`,
    color: THEME.text, fontSize: '14px', outline: 'none',
  };

  return (
    <form onSubmit={handleSave}
      className="rounded-xl p-6 max-w-2xl animate-fade-in"
      style={{ background: THEME.surface, border: `1px solid ${THEME.border}` }}
    >
      <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
        <User2 className="w-5 h-5" style={{ color: THEME.lime }} /> Client Profile
      </h2>

      {/* Calories */}
      <div className="mb-5">
        <p className={labelCls} style={{ color: THEME.muted }}>Daily Calories</p>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-xs mb-1.5" style={{ color: THEME.subtle }}>Target (kcal)</p>
            <input type="number" value={form.target_calories}
              onChange={(e) => setForm({ ...form, target_calories: Number(e.target.value) })}
              min={500} max={10000} style={inputStyle}
              onFocus={e => (e.target.style.borderColor = THEME.lime)}
              onBlur={e => (e.target.style.borderColor = THEME.border)}
            />
          </div>
          <div>
            <p className="text-xs mb-1.5" style={{ color: THEME.subtle }}>Min Range</p>
            <input type="number" value={form.target_calories_min}
              onChange={(e) => setForm({ ...form, target_calories_min: e.target.value })}
              placeholder="e.g. 1900" style={inputStyle}
              onFocus={e => (e.target.style.borderColor = THEME.lime)}
              onBlur={e => (e.target.style.borderColor = THEME.border)}
            />
          </div>
          <div>
            <p className="text-xs mb-1.5" style={{ color: THEME.subtle }}>Max Range</p>
            <input type="number" value={form.target_calories_max}
              onChange={(e) => setForm({ ...form, target_calories_max: e.target.value })}
              placeholder="e.g. 2300" style={inputStyle}
              onFocus={e => (e.target.style.borderColor = THEME.lime)}
              onBlur={e => (e.target.style.borderColor = THEME.border)}
            />
          </div>
        </div>
        <p className="text-xs mt-1.5" style={{ color: THEME.subtle }}>
          Optional range gives the client a visual target zone on their dashboard.
        </p>
      </div>

      {/* Protein */}
      <div className="mb-5">
        <p className={labelCls} style={{ color: THEME.muted }}>Daily Protein</p>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-xs mb-1.5" style={{ color: THEME.subtle }}>Target (g)</p>
            <input type="number" value={form.target_protein_g}
              onChange={(e) => setForm({ ...form, target_protein_g: Number(e.target.value) })}
              min={0} max={1000} style={inputStyle}
              onFocus={e => (e.target.style.borderColor = THEME.lime)}
              onBlur={e => (e.target.style.borderColor = THEME.border)}
            />
          </div>
          <div>
            <p className="text-xs mb-1.5" style={{ color: THEME.subtle }}>Min Range</p>
            <input type="number" value={form.target_protein_min}
              onChange={(e) => setForm({ ...form, target_protein_min: e.target.value })}
              placeholder="e.g. 130" style={inputStyle}
              onFocus={e => (e.target.style.borderColor = THEME.lime)}
              onBlur={e => (e.target.style.borderColor = THEME.border)}
            />
          </div>
          <div>
            <p className="text-xs mb-1.5" style={{ color: THEME.subtle }}>Max Range</p>
            <input type="number" value={form.target_protein_max}
              onChange={(e) => setForm({ ...form, target_protein_max: e.target.value })}
              placeholder="e.g. 160" style={inputStyle}
              onFocus={e => (e.target.style.borderColor = THEME.lime)}
              onBlur={e => (e.target.style.borderColor = THEME.border)}
            />
          </div>
        </div>
      </div>

      {/* Split */}
      <div className="mb-5">
        <label className={labelCls} style={{ color: THEME.muted }}>Programme / Split</label>
        <input type="text" value={form.current_split_title}
          onChange={(e) => setForm({ ...form, current_split_title: e.target.value })}
          placeholder="e.g. Upper/Lower 4-day, PPL, Full Body"
          style={inputStyle}
          onFocus={e => (e.target.style.borderColor = THEME.lime)}
          onBlur={e => (e.target.style.borderColor = THEME.border)}
        />
      </div>

      {/* Injuries */}
      <div className="mb-5">
        <label className={labelCls} style={{ color: THEME.muted }}>Active Injuries & Limitations</label>
        <textarea value={form.active_injuries || ''}
          onChange={(e) => setForm({ ...form, active_injuries: e.target.value })}
          placeholder="Injuries, restrictions, exercises to avoid..."
          rows={3} style={{ ...inputStyle, resize: 'none' as const }}
          onFocus={e => (e.target.style.borderColor = THEME.lime)}
          onBlur={e => (e.target.style.borderColor = THEME.border)}
        />
      </div>

      {/* Trainer Notes */}
      <div className="mb-7">
        <label className={labelCls} style={{ color: THEME.muted }}>Trainer Notes</label>
        <textarea value={form.trainer_notes || ''}
          onChange={(e) => setForm({ ...form, trainer_notes: e.target.value })}
          placeholder="Internal coaching notes — also used by AI assistant when you're offline..."
          rows={4} style={{ ...inputStyle, resize: 'none' as const }}
          onFocus={e => (e.target.style.borderColor = THEME.lime)}
          onBlur={e => (e.target.style.borderColor = THEME.border)}
        />
      </div>

      {error && (
        <p className="text-sm mb-4 font-medium" style={{ color: THEME.danger }}>{error}</p>
      )}

      <button type="submit" disabled={saving}
        className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all disabled:opacity-50"
        style={{ background: saving ? THEME.limeDim : THEME.lime, color: THEME.bg }}
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Profile'}
      </button>
    </form>
  );
}

// ── Plan Tab with Workout Generator ───────────────────────────────────────────
function PlanTab({ clientId }: { clientId: string }) {
  const [plan, setPlan] = useState<PlanEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(
    new Date().getDay() === 0 ? 6 : new Date().getDay() - 1
  );

  // Manual add form
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [form, setForm] = useState({
    exercise_name: '', sets: '3', target_reps: '8-12',
    target_weight_kg: '', notes: '',
  });
  const [formErr, setFormErr] = useState('');
  const [saving, setSaving] = useState(false);

  // Workout Generator
  const [genInput, setGenInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genPreview, setGenPreview] = useState<GeneratedExercise[] | null>(null);
  const [genMuscles, setGenMuscles] = useState<string[]>([]);
  const [genUnrecog, setGenUnrecog] = useState<string[]>([]);
  const [genSaving, setGenSaving] = useState(false);

  const loadPlan = useCallback(async () => {
    try {
      const data = await getClientPlan(clientId);
      setPlan(data);
    } catch {}
    setLoading(false);
  }, [clientId]);

  useEffect(() => { loadPlan(); }, [loadPlan]);

  const dayPlan = plan.filter((e) => e.day_of_week === selectedDay);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.exercise_name.trim()) { setFormErr('Exercise name is required'); return; }
    const sets = parseInt(form.sets, 10);
    if (!sets || sets < 1) { setFormErr('Sets must be at least 1'); return; }
    setSaving(true); setFormErr('');
    try {
      await createPlanEntry(clientId, {
        day_of_week: selectedDay,
        exercise_name: form.exercise_name.trim(),
        sets, target_reps: form.target_reps || '8-12',
        target_weight_kg: form.target_weight_kg ? parseFloat(form.target_weight_kg) : undefined,
        notes: form.notes.trim() || undefined,
      });
      setForm({ exercise_name: '', sets: '3', target_reps: '8-12', target_weight_kg: '', notes: '' });
      setShowForm(false);
      await loadPlan();
    } catch (err: any) { setFormErr(err.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (planId: string) => {
    setDeleting(planId);
    try { await deletePlanEntry(planId); await loadPlan(); } catch {}
    setDeleting(null);
  };

  const handleGenerate = async () => {
    if (!genInput.trim()) return;
    setGenerating(true); setGenPreview(null);
    try {
      const result = await generateWorkout(clientId, genInput);
      setGenPreview(result.exercises);
      setGenMuscles(result.muscle_groups_detected);
      setGenUnrecog(result.unrecognised_groups);
    } catch (err: any) {
      alert(err.message || 'Generation failed');
    } finally { setGenerating(false); }
  };

  const handleSaveGenerated = async () => {
    if (!genPreview) return;
    setGenSaving(true);
    try {
      for (const ex of genPreview) {
        await createPlanEntry(clientId, {
          day_of_week: selectedDay,
          exercise_name: ex.exercise_name,
          sets: ex.sets,
          target_reps: ex.target_reps,
          target_weight_kg: ex.target_weight_kg ?? undefined,
          notes: ex.notes ?? undefined,
        });
      }
      setGenPreview(null);
      setGenInput('');
      await loadPlan();
    } catch {}
    finally { setGenSaving(false); }
  };

  const inputStyle = {
    background: THEME.bg, border: `1px solid ${THEME.border}`,
    color: THEME.text, borderRadius: '8px', fontSize: '13px',
    padding: '8px 12px', outline: 'none', width: '100%',
  };

  return (
    <div className="rounded-xl p-6 animate-fade-in" style={{ background: THEME.surface, border: `1px solid ${THEME.border}` }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Calendar className="w-5 h-5" style={{ color: THEME.lime }} /> Workout Plan
        </h2>
        <button onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
          style={{ background: THEME.limeGlow, color: THEME.lime, border: `1px solid rgba(16,185,129,0.3)` }}
        >
          <Plus className="w-4 h-4" /> Add Exercise
        </button>
      </div>

      {/* Day selector */}
      <div className="flex gap-1.5 flex-wrap mb-6">
        {DAYS.map((day, idx) => (
          <button key={idx} onClick={() => setSelectedDay(idx)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={selectedDay === idx
              ? { background: THEME.lime, color: THEME.bg }
              : { background: THEME.bg, border: `1px solid ${THEME.border}`, color: THEME.muted }}
          >
            {day.slice(0, 3).toUpperCase()}
          </button>
        ))}
      </div>

      {/* ── AI Workout Generator ────────────────────────────────────────────── */}
      <div className="mb-6 rounded-xl p-4" style={{ background: THEME.bg, border: `1px solid ${THEME.border}` }}>
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4" style={{ color: THEME.amber }} />
          <span className="text-sm font-bold" style={{ color: THEME.amber }}>Smart Routine Generator</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
            style={{ background: 'rgba(245,158,11,0.1)', color: THEME.amber, border: '1px solid rgba(245,158,11,0.3)' }}>
            OFFLINE · No API Key
          </span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={genInput}
            onChange={(e) => setGenInput(e.target.value)}
            placeholder="Type muscle groups, e.g. &quot;Chest and Triceps&quot; or &quot;Legs &amp; Abs&quot;"
            className="flex-1"
            style={inputStyle}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            onFocus={e => (e.target.style.borderColor = THEME.amber)}
            onBlur={e => (e.target.style.borderColor = THEME.border)}
          />
          <button onClick={handleGenerate} disabled={generating || !genInput.trim()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all disabled:opacity-50 shrink-0"
            style={{ background: THEME.amber, color: THEME.bg }}
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating ? 'Generating...' : 'Generate'}
          </button>
        </div>

        {/* Generated Preview */}
        {genPreview && (
          <div className="mt-4 animate-fade-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex gap-2 flex-wrap">
                {genMuscles.map(m => (
                  <span key={m} className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: THEME.limeGlow, color: THEME.lime, border: '1px solid rgba(16,185,129,0.3)' }}>
                    {m}
                  </span>
                ))}
                {genUnrecog.length > 0 && genUnrecog.map(m => (
                  <span key={m} className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: 'rgba(248,81,73,0.1)', color: THEME.danger, border: '1px solid rgba(248,81,73,0.3)' }}>
                    {m} (unrecognised)
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-2 mb-3 max-h-64 overflow-y-auto">
              {genPreview.map((ex, idx) => (
                <div key={idx} className="flex items-center gap-3 px-3 py-2.5 rounded-lg"
                  style={{ background: THEME.surface, border: `1px solid ${THEME.border}` }}>
                  <span className="text-xs px-1.5 py-0.5 rounded font-bold uppercase shrink-0"
                    style={ex.exercise_type === 'compound'
                      ? { background: THEME.limeGlow, color: THEME.lime }
                      : { background: 'rgba(139,92,246,0.15)', color: '#8B5CF6' }}>
                    {ex.exercise_type === 'compound' ? 'CMP' : 'ISO'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold" style={{ color: THEME.text }}>{ex.exercise_name}</p>
                    <p className="text-xs" style={{ color: THEME.subtle }}>
                      {ex.sets} × {ex.target_reps} · {ex.rest_seconds}s rest
                      {ex.notes ? ` · ${ex.notes}` : ''}
                    </p>
                  </div>
                  <button onClick={() => setGenPreview(prev => prev?.filter((_, i) => i !== idx) ?? null)}
                    className="p-1 rounded shrink-0 transition-colors"
                    style={{ color: THEME.subtle }}
                    onMouseEnter={e => (e.currentTarget.style.color = THEME.danger)}
                    onMouseLeave={e => (e.currentTarget.style.color = THEME.subtle)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={handleSaveGenerated} disabled={genSaving}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all disabled:opacity-50"
                style={{ background: THEME.lime, color: THEME.bg }}
              >
                {genSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {genSaving ? 'Adding...' : `Add All to ${DAYS[selectedDay]}`}
              </button>
              <button onClick={() => setGenPreview(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                style={{ background: THEME.surfaceHover, color: THEME.muted, border: `1px solid ${THEME.border}` }}
              >
                Discard
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Add form */}
      {showForm && (
        <form onSubmit={handleAdd} className="mb-6 p-4 rounded-xl space-y-3"
          style={{ background: THEME.bg, border: `1px solid ${THEME.border}` }}>
          <p className="text-sm font-semibold">
            Adding exercise for <span style={{ color: THEME.lime }}>{DAYS[selectedDay]}</span>
          </p>
          <input type="text" placeholder="Exercise name" value={form.exercise_name}
            onChange={(e) => setForm({ ...form, exercise_name: e.target.value })}
            style={inputStyle}
          />
          <div className="grid grid-cols-3 gap-2">
            <input type="number" placeholder="Sets" value={form.sets}
              onChange={(e) => setForm({ ...form, sets: e.target.value })}
              min={1} max={20} style={inputStyle}
            />
            <input type="text" placeholder="Reps (e.g. 8-10)" value={form.target_reps}
              onChange={(e) => setForm({ ...form, target_reps: e.target.value })}
              style={inputStyle}
            />
            <input type="number" placeholder="Weight kg" value={form.target_weight_kg}
              onChange={(e) => setForm({ ...form, target_weight_kg: e.target.value })}
              min={0} step={0.5} style={inputStyle}
            />
          </div>
          <input type="text" placeholder="Form cues / notes" value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            style={inputStyle}
          />
          {formErr && <p className="text-xs" style={{ color: THEME.danger }}>{formErr}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={saving}
              className="flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: THEME.lime, color: THEME.bg }}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {saving ? 'Saving...' : 'Add'}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setFormErr(''); }}
              className="px-4 py-2 rounded-lg text-sm transition-colors"
              style={{ background: THEME.surfaceHover, color: THEME.muted, border: `1px solid ${THEME.border}` }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Plan entries */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: THEME.lime }} />
        </div>
      ) : dayPlan.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">🏖️</p>
          <p className="text-sm" style={{ color: THEME.muted }}>No exercises for {DAYS[selectedDay]}.</p>
          <p className="text-xs mt-1" style={{ color: THEME.subtle }}>Use "Generate" or "Add Exercise" above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {dayPlan.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between px-4 py-3 rounded-xl transition-all"
              style={{ background: THEME.bg, border: `1px solid ${THEME.border}` }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = THEME.border)}
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm" style={{ color: THEME.text }}>{entry.exercise_name}</p>
                <p className="text-xs mt-0.5" style={{ color: THEME.subtle }}>
                  {entry.sets} × {entry.target_reps}
                  {entry.target_weight_kg ? ` @ ${entry.target_weight_kg}kg` : ''}
                  {entry.notes ? ` · ${entry.notes}` : ''}
                </p>
              </div>
              <button onClick={() => handleDelete(entry.id)} disabled={deleting === entry.id}
                className="ml-4 shrink-0 p-1.5 rounded-lg transition-all"
                style={{ color: THEME.subtle }}
                onMouseEnter={e => {
                  (e.currentTarget.style.color = THEME.danger);
                  (e.currentTarget.style.background = 'rgba(248,81,73,0.1)');
                }}
                onMouseLeave={e => {
                  (e.currentTarget.style.color = THEME.subtle);
                  (e.currentTarget.style.background = 'transparent');
                }}
              >
                {deleting === entry.id
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Trash2 className="w-4 h-4" />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Logs Tab ───────────────────────────────────────────────────────────────────
function LogsTab({ clientId }: { clientId: string }) {
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getClientLogsToday(clientId)
      .then((data: any[]) => setLogs(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [clientId]);

  const grouped = logs.reduce<Record<string, DailyLog[]>>((acc, log) => {
    if (!acc[log.exercise_name]) acc[log.exercise_name] = [];
    acc[log.exercise_name].push(log);
    return acc;
  }, {});

  return (
    <div className="rounded-xl p-6 animate-fade-in" style={{ background: THEME.surface, border: `1px solid ${THEME.border}` }}>
      <h2 className="text-xl font-bold flex items-center gap-2 mb-6">
        <ListChecks className="w-5 h-5" style={{ color: THEME.lime }} /> Today's Logged Sets
      </h2>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: THEME.lime }} />
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12">
          <Activity className="w-10 h-10 mx-auto mb-3" style={{ color: THEME.border }} />
          <p style={{ color: THEME.muted }}>No sets logged yet today.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(grouped).map(([exercise, entries]) => (
            <div key={exercise} className="rounded-xl p-4" style={{ background: THEME.bg, border: `1px solid ${THEME.border}` }}>
              <h3 className="font-bold text-sm mb-3" style={{ color: THEME.text }}>{exercise}</h3>
              <div className="space-y-2">
                {entries.sort((a, b) => a.set_number - b.set_number).map((log) => (
                  <div key={log.id} className="flex items-center gap-3 text-sm">
                    <span className="w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold shrink-0"
                      style={{ background: THEME.limeGlow, color: THEME.lime }}>
                      {log.set_number}
                    </span>
                    <div className="flex gap-4" style={{ color: THEME.muted }}>
                      <span>{log.weight_kg ?? '—'} kg</span>
                      <span>{log.reps ?? '—'} reps</span>
                      {log.rpe != null && <span style={{ color: THEME.amber }}>RPE {log.rpe}</span>}
                    </div>
                    <span className="ml-auto text-xs" style={{ color: THEME.subtle }}>
                      {new Date(log.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
