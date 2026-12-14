'use client';

import { useState, useEffect } from 'react';
import { Footprints, Droplets, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { updateActivity, getToken } from '@/lib/api';

const LIME = '#10B981';
const LIME_GLOW = 'rgba(16,185,129,0.18)';
const BLUE = '#38BDF8';
const BLUE_GLOW = 'rgba(56,189,248,0.18)';
const SURFACE = '#121212';
const SURFACE2 = '#181818';
const BORDER = '#1F1F1F';
const BORDER2 = '#2A2A2A';
const TEXT = '#EAEAEA';
const MUTED = '#A1A1A1';
const DANGER = '#EF4444';

interface ActivityTrackerProps {
  initialSteps?: number;
  initialWater?: number;
  onActivitySaved?: (steps: number, water: number) => void;
}

export default function ActivityTracker({
  initialSteps = 0,
  initialWater = 0,
  onActivitySaved,
}: ActivityTrackerProps) {
  const [steps, setSteps] = useState<string>(initialSteps > 0 ? String(initialSteps) : '');
  const [water, setWater] = useState<string>(initialWater > 0 ? String(initialWater) : '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync state if props change after initial mount
  useEffect(() => {
    if (initialSteps > 0) setSteps(String(initialSteps));
  }, [initialSteps]);

  useEffect(() => {
    if (initialWater > 0) setWater(String(initialWater));
  }, [initialWater]);

  const handleSave = async (e?: React.SyntheticEvent) => {
    // Strictly prevent default form submit to avoid unexpected page reload or request cancellation
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSaving(true);
    setSaved(false);
    setErrorMessage(null);

    // Verify token retrieval from localStorage, sessionStorage, or cookies
    const token = getToken();
    console.log('[ActivityTracker] Auth token verification:', {
      hasToken: Boolean(token),
      tokenPreview: token ? `${token.slice(0, 8)}...` : 'NONE',
    });

    const stepsVal = steps ? parseInt(steps, 10) : 0;
    const waterVal = water ? parseFloat(water) : 0;

    console.log('[ActivityTracker] Submitting activity protocol:', {
      steps: stepsVal,
      water_liters: waterVal,
      tokenAttached: Boolean(token),
    });

    try {
      const res = await updateActivity({
        steps: stepsVal,
        water_liters: waterVal,
      });
      console.log('[ActivityTracker] Protocol updated successfully:', res);
      setSaved(true);
      if (onActivitySaved) {
        onActivitySaved(stepsVal, waterVal);
      }
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      console.error('[ActivityTracker] Update submission failed:', {
        name: err?.name,
        message: err?.message,
        stack: err?.stack,
      });
      setErrorMessage(err?.message || 'Failed to update activity');
      setTimeout(() => setErrorMessage(null), 6000);
    } finally {
      setSaving(false);
    }
  };

  const stepsNum = parseInt(steps, 10) || 0;
  const waterNum = parseFloat(water) || 0;
  const stepsTarget = 10000;
  const waterTarget = 3.5;
  const stepsPct = Math.min(Math.round((stepsNum / stepsTarget) * 100), 100);
  const waterPct = Math.min(Math.round((waterNum / waterTarget) * 100), 100);

  return (
    <div
      className="card relative overflow-hidden flex flex-col justify-between"
      style={{
        background: SURFACE,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
        minHeight: '260px',
      }}
    >
      {/* Sleek Watermark Background Typography */}
      <div
        className="pointer-events-none absolute right-2 -bottom-2 select-none overflow-hidden"
        style={{
          fontFamily: "'Oswald', sans-serif",
          fontSize: '4.5rem',
          fontWeight: 800,
          color: 'rgba(255,255,255,0.015)',
          letterSpacing: '0.05em',
          lineHeight: 1,
          whiteSpace: 'nowrap',
          textTransform: 'uppercase',
        }}
      >
        RELENTLESS
      </div>

      <form onSubmit={handleSave} className="flex flex-col justify-between h-full">
        <div>
          {/* Header */}
          <div
            className="flex items-center justify-between pb-3 mb-4"
            style={{ borderBottom: `1px solid ${BORDER2}` }}
          >
            <div className="flex items-center gap-2">
              <Footprints size={18} style={{ color: LIME }} />
              <h3
                style={{
                  margin: 0,
                  fontFamily: "'Oswald', sans-serif",
                  fontSize: '1.05rem',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: TEXT,
                }}
              >
                Activity & Hydration
              </h3>
            </div>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
              style={{
                background: 'rgba(56,189,248,0.12)',
                color: BLUE,
                border: '1px solid rgba(56,189,248,0.25)',
              }}
            >
              Daily Protocol
            </span>
          </div>

          {/* Input Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {/* Steps Input */}
            <div
              className="p-3 rounded-lg flex flex-col justify-between"
              style={{ background: SURFACE2, border: `1px solid ${BORDER2}` }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: MUTED }}>
                  Steps
                </span>
                <Footprints size={14} style={{ color: LIME }} />
              </div>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                  className="w-full bg-transparent font-bold text-lg outline-none"
                  style={{
                    fontFamily: "'Oswald', sans-serif",
                    color: TEXT,
                  }}
                />
                <span className="text-xs font-semibold" style={{ color: MUTED }}>
                  /10k
                </span>
              </div>
              {/* Progress bar */}
              <div
                className="w-full mt-2 rounded-full overflow-hidden"
                style={{ height: '4px', background: BORDER }}
              >
                <div
                  style={{
                    width: `${stepsPct}%`,
                    height: '100%',
                    background: LIME,
                    boxShadow: `0 0 8px ${LIME_GLOW}`,
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
            </div>

            {/* Water Input */}
            <div
              className="p-3 rounded-lg flex flex-col justify-between"
              style={{ background: SURFACE2, border: `1px solid ${BORDER2}` }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: MUTED }}>
                  Water (L)
                </span>
                <Droplets size={14} style={{ color: BLUE }} />
              </div>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  placeholder="0.0"
                  value={water}
                  onChange={(e) => setWater(e.target.value)}
                  className="w-full bg-transparent font-bold text-lg outline-none"
                  style={{
                    fontFamily: "'Oswald', sans-serif",
                    color: TEXT,
                  }}
                />
                <span className="text-xs font-semibold" style={{ color: MUTED }}>
                  /3.5L
                </span>
              </div>
              {/* Progress bar */}
              <div
                className="w-full mt-2 rounded-full overflow-hidden"
                style={{ height: '4px', background: BORDER }}
              >
                <div
                  style={{
                    width: `${waterPct}%`,
                    height: '100%',
                    background: BLUE,
                    boxShadow: `0 0 8px ${BLUE_GLOW}`,
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Inline Error Alert */}
          {errorMessage && (
            <div
              className="mb-3 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 animate-fade-in"
              style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: DANGER,
              }}
            >
              <AlertCircle size={14} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 px-4 rounded-lg font-bold text-xs uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          style={{
            background: saved ? 'rgba(16,185,129,0.2)' : `linear-gradient(135deg, ${LIME}, #059669)`,
            color: saved ? LIME : '#080808',
            border: saved ? `1px solid ${LIME}` : 'none',
            boxShadow: saved ? `0 0 15px ${LIME_GLOW}` : undefined,
          }}
        >
          {saving ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>SAVING...</span>
            </>
          ) : saved ? (
            <>
              <CheckCircle2 size={14} />
              <span>PROTOCOL UPDATED</span>
            </>
          ) : (
            <span>UPDATE ACTIVITY</span>
          )}
        </button>
      </form>
    </div>
  );
}
