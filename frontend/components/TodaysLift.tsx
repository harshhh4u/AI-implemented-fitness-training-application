'use client';

import { useState, useRef, useCallback } from 'react';
import { Dumbbell, Check, Loader2 } from 'lucide-react';

interface WorkoutPlanItem {
  id: string;
  exercise_name: string;
  sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  notes: string | null;
}

interface DailyLogOut {
  id: string;
  exercise_name: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  rpe: number | null;
  logged_at: string;
}

interface LogSetData {
  exercise_name: string;
  set_number: number;
  weight_kg?: number;
  reps?: number;
  rpe?: number;
}

interface TodaysLiftProps {
  workoutPlan: WorkoutPlanItem[];
  todayLogs: DailyLogOut[];
  onLogSet: (data: LogSetData) => void;
}

const LIME = '#10B981';
const LIME_GLOW = 'rgba(16,185,129,0.18)';
const SURFACE = '#121212';
const SURFACE2 = '#181818';
const BORDER = '#1F1F1F';
const BORDER2 = '#2A2A2A';
const TEXT = '#EAEAEA';
const MUTED = '#A1A1A1';
const SUBTLE = '#5A5A5A';

export default function TodaysLift({ workoutPlan, todayLogs, onLogSet }: TodaysLiftProps) {
  const [loggingStates, setLoggingStates] = useState<Record<string, boolean>>({});
  const [optimisticLogs, setOptimisticLogs] = useState<DailyLogOut[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isSetLogged = useCallback(
    (exerciseName: string, setNumber: number): DailyLogOut | undefined =>
      optimisticLogs.find(
        (l) => l.exercise_name === exerciseName && l.set_number === setNumber
      ) ||
      todayLogs.find(
        (l) => l.exercise_name === exerciseName && l.set_number === setNumber
      ),
    [optimisticLogs, todayLogs]
  );

  const handleLog = useCallback(
    async (
      exerciseName: string,
      setNumber: number,
      weight: string,
      reps: string,
      rpe: string
    ) => {
      const key = `${exerciseName}-${setNumber}`;
      if (loggingStates[key]) return;

      const savedScrollTop = scrollRef.current?.scrollTop ?? 0;
      setLoggingStates((prev) => ({ ...prev, [key]: true }));

      const optimistic: DailyLogOut = {
        id: `opt-${key}-${Date.now()}`,
        exercise_name: exerciseName,
        set_number: setNumber,
        weight_kg: weight ? parseFloat(weight) : null,
        reps: reps ? parseInt(reps, 10) : null,
        rpe: rpe ? parseInt(rpe, 10) : null,
        logged_at: new Date().toISOString(),
      };
      setOptimisticLogs((prev) => [...prev, optimistic]);

      try {
        await onLogSet({
          exercise_name: exerciseName,
          set_number: setNumber,
          weight_kg: weight ? parseFloat(weight) : undefined,
          reps: reps ? parseInt(reps, 10) : undefined,
          rpe: rpe ? parseInt(rpe, 10) : undefined,
        });
      } catch {
        setOptimisticLogs((prev) => prev.filter((l) => l.id !== optimistic.id));
      } finally {
        requestAnimationFrame(() => {
          if (scrollRef.current) scrollRef.current.scrollTop = savedScrollTop;
        });
        setLoggingStates((prev) => ({ ...prev, [key]: false }));
      }
    },
    [loggingStates, onLogSet]
  );

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const totalSets = workoutPlan.reduce((sum, item) => sum + item.sets, 0);
  const loggedSets = workoutPlan.reduce((sum, item) => {
    let n = 0;
    for (let i = 1; i <= item.sets; i++) {
      if (isSetLogged(item.exercise_name, i)) n++;
    }
    return sum + n;
  }, 0);
  const completion =
    totalSets === 0 ? 100 : Math.min(Math.round((loggedSets / totalSets) * 100), 100);

  return (
    <div
      className="card relative overflow-hidden flex flex-col h-full"
      style={{
        background: SURFACE,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* Sleek Watermark Background Typography */}
      <div
        className="pointer-events-none absolute right-4 -bottom-4 select-none overflow-hidden"
        style={{
          fontFamily: "'Oswald', sans-serif",
          fontSize: '6rem',
          fontWeight: 800,
          color: 'rgba(255,255,255,0.015)',
          letterSpacing: '0.05em',
          lineHeight: 1,
          whiteSpace: 'nowrap',
          textTransform: 'uppercase',
        }}
      >
        IRON DISCIPLINE
      </div>

      {/* Header */}
      <div
        className="flex items-center justify-between pb-3 mb-4"
        style={{ borderBottom: `1px solid ${BORDER2}` }}
      >
        <div className="flex items-center gap-2">
          <Dumbbell size={20} style={{ color: LIME }} />
          <h2
            style={{
              margin: 0,
              fontFamily: "'Oswald', sans-serif",
              fontSize: '1.15rem',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: TEXT,
            }}
          >
            Today's Assigned Routine
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {totalSets > 0 && (
            <span
              style={{
                color: completion === 100 ? LIME : TEXT,
                fontSize: '0.8rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                fontFamily: "'Oswald', sans-serif",
              }}
            >
              {completion}% COMPLETED
            </span>
          )}
          <span
            className="px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider rounded"
            style={{
              background: 'rgba(16,185,129,0.12)',
              color: LIME,
              border: '1px solid rgba(16,185,129,0.25)',
            }}
          >
            {todayStr}
          </span>
        </div>
      </div>

      {/* Content */}
      {workoutPlan.length === 0 ? (
        <div className="flex-1 flex items-center justify-center flex-col text-center p-8">
          <h3
            style={{
              fontFamily: "'Oswald', sans-serif",
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: TEXT,
              fontSize: '1.5rem',
              marginBottom: '4px',
            }}
          >
            Active Recovery Day
          </h3>
          <p style={{ color: MUTED, fontSize: '0.9rem' }}>
            No lifts scheduled today. Rest, hydrate, and hit your macros.
          </p>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="space-y-4 flex-1 overflow-y-auto pr-1"
          style={{ scrollBehavior: 'auto' }}
        >
          {workoutPlan.map((exercise) => (
            <div
              key={exercise.id}
              className="p-4 rounded-xl transition-all duration-200"
              style={{
                background: SURFACE2,
                border: `1px solid ${BORDER2}`,
                borderLeft: `3px solid ${LIME}`,
              }}
            >
              <div className="flex items-baseline justify-between mb-2">
                <h3
                  style={{
                    fontFamily: "'Oswald', sans-serif",
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: TEXT,
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    margin: 0,
                  }}
                >
                  {exercise.exercise_name}
                </h3>
                <span className="text-xs font-semibold" style={{ color: LIME }}>
                  {exercise.sets} sets × {exercise.target_reps}
                  {exercise.target_weight_kg ? ` @ ${exercise.target_weight_kg}kg` : ''}
                </span>
              </div>

              {exercise.notes && (
                <p className="text-xs italic mb-3" style={{ color: MUTED, margin: '0 0 10px 0' }}>
                  {exercise.notes}
                </p>
              )}

              {/* Set logging rows with inline inputs */}
              <div className="space-y-2">
                {Array.from({ length: exercise.sets }).map((_, i) => {
                  const setNumber = i + 1;
                  const loggedData = isSetLogged(exercise.exercise_name, setNumber);
                  return (
                    <SetRow
                      key={`${exercise.id}-set-${setNumber}`}
                      exerciseName={exercise.exercise_name}
                      setNumber={setNumber}
                      targetWeight={exercise.target_weight_kg}
                      loggedData={loggedData}
                      onLog={handleLog}
                      isLogging={!!loggingStates[`${exercise.exercise_name}-${setNumber}`]}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── SetRow ─────────────────────────────────────────────────────────────────────

interface SetRowProps {
  exerciseName: string;
  setNumber: number;
  targetWeight: number | null;
  loggedData?: DailyLogOut;
  onLog: (ex: string, set: number, w: string, r: string, rpe: string) => void;
  isLogging: boolean;
}

function SetRow({
  exerciseName,
  setNumber,
  targetWeight,
  loggedData,
  onLog,
  isLogging,
}: SetRowProps) {
  const [weight, setWeight] = useState(targetWeight?.toString() ?? '');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');

  const blockEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (!isLogging) onLog(exerciseName, setNumber, weight, reps, rpe);
    }
  };

  const handleClickLog = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLogging) onLog(exerciseName, setNumber, weight, reps, rpe);
  };

  if (loggedData) {
    return (
      <div
        className="flex items-center justify-between p-2.5 rounded-lg"
        style={{
          background: 'rgba(16,185,129,0.06)',
          border: '1px solid rgba(16,185,129,0.2)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold"
            style={{ background: LIME, color: '#080808' }}
          >
            {setNumber}
          </span>
          <span className="text-xs font-semibold" style={{ color: TEXT }}>
            Set {setNumber} Complete
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold" style={{ color: MUTED }}>
          <span>{loggedData.weight_kg ?? '—'} kg</span>
          <span>{loggedData.reps ?? '—'} reps</span>
          {loggedData.rpe && <span style={{ color: SUBTLE }}>RPE {loggedData.rpe}</span>}
          <Check size={16} style={{ color: LIME }} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2 p-1.5 rounded-lg"
      style={{ background: 'rgba(0,0,0,0.3)', border: `1px solid ${BORDER}` }}
      role="group"
      aria-label={`Set ${setNumber}`}
    >
      <span
        className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0"
        style={{ background: BORDER2, color: MUTED }}
      >
        {setNumber}
      </span>

      <div className="flex-1 grid grid-cols-2 gap-2">
        <div className="flex items-center gap-1 bg-[#121212] px-2 py-1.5 rounded border border-[#2A2A2A]">
          <input
            type="number"
            min={0}
            step={0.5}
            placeholder="Weight (kg)"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onKeyDown={blockEnter}
            className="w-full bg-transparent text-xs font-semibold outline-none"
            style={{ color: TEXT }}
          />
          <span className="text-[10px] uppercase font-bold" style={{ color: SUBTLE }}>
            kg
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#121212] px-2 py-1.5 rounded border border-[#2A2A2A]">
          <input
            type="number"
            min={1}
            placeholder="Reps Done"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            onKeyDown={blockEnter}
            className="w-full bg-transparent text-xs font-semibold outline-none"
            style={{ color: TEXT }}
          />
          <span className="text-[10px] uppercase font-bold" style={{ color: SUBTLE }}>
            reps
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleClickLog}
        disabled={isLogging}
        className="px-3 py-1.5 rounded font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer shrink-0"
        style={{
          background: LIME,
          color: '#080808',
          fontFamily: "'Oswald', sans-serif",
          boxShadow: isLogging ? undefined : `0 0 10px ${LIME_GLOW}`,
        }}
      >
        {isLogging ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
        <span>LOG</span>
      </button>
    </div>
  );
}
