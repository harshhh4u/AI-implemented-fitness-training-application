'use client';

import { useState } from 'react';
import { Utensils, Zap, Plus, X, ChevronDown, ChevronUp, Loader2, Check, Sparkles } from 'lucide-react';
import { parseFood, logFoodBulk, deleteFoodEntry } from '@/lib/api';

const LIME = '#10B981';
const LIME_BRIGHT = '#34D399';
const LIME_GLOW = 'rgba(16,185,129,0.18)';
const AMBER = '#F59E0B';
const AMBER_GLOW = 'rgba(245,158,11,0.18)';
const DANGER = '#EF4444';
const BG = '#080808';
const SURFACE = '#121212';
const SURFACE2 = '#181818';
const BORDER = '#1F1F1F';
const BORDER2 = '#2A2A2A';
const TEXT = '#EAEAEA';
const MUTED = '#A1A1A1';
const SUBTLE = '#5A5A5A';

interface ParsedItem {
  food_name: string;
  quantity?: number;
  unit?: string;
  weight_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  is_estimated?: boolean;
}

interface DailyFuelProps {
  targetCalories: number;
  targetCaloriesMin?: number;
  targetCaloriesMax?: number;
  targetProtein: number;
  targetProteinMin?: number;
  targetProteinMax?: number;
  foodTotals: {
    logged_calories: number;
    logged_protein_g: number;
    logged_carbs_g: number;
    logged_fat_g: number;
    entries: Array<{
      id: string;
      food_name: string;
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      logged_at: string;
    }>;
  };
  onRefresh: () => void;
}

export default function DailyFuel({
  targetCalories,
  targetCaloriesMin,
  targetCaloriesMax,
  targetProtein,
  targetProteinMin,
  targetProteinMax,
  foodTotals,
  onRefresh,
}: DailyFuelProps) {
  const [nlInput, setNlInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [aiPowered, setAiPowered] = useState<boolean | null>(null);
  const [aiAlert, setAiAlert] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);
  const [entriesExpanded, setEntriesExpanded] = useState(false);

  const handleParse = async (e: React.MouseEvent<HTMLButtonElement> | React.KeyboardEvent) => {
    if ('preventDefault' in e) e.preventDefault();
    if ('stopPropagation' in e) e.stopPropagation();
    if (!nlInput.trim() || parsing) return;

    setParsing(true);
    setParseError(null);
    setAiAlert(null);
    try {
      const res = await parseFood(nlInput);
      setAiPowered(!!res.ai_powered);
      if (res.alert) {
        setAiAlert(res.alert);
      }
      if (res.items && res.items.length > 0) {
        setParsedItems(res.items);
      } else {
        setParseError('No recognized foods found. Try items like: 4 boiled eggs, 250g chicken breast, 1 bowl rice');
      }
    } catch (err: any) {
      setParseError(err.message || 'Failed to parse food');
    } finally {
      setParsing(false);
    }
  };

  const updateParsedItem = (index: number, field: keyof ParsedItem, value: any) => {
    const updated = [...parsedItems];
    updated[index] = { ...updated[index], [field]: value };
    setParsedItems(updated);
  };

  const removeParsedItem = (index: number) => {
    setParsedItems(parsedItems.filter((_, i) => i !== index));
  };

  const handleLogAll = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (parsedItems.length === 0 || logging) return;

    setLogging(true);
    try {
      await logFoodBulk(
        parsedItems.map((item) => ({
          food_name: item.food_name,
          calories: Math.round(item.calories),
          protein_g: parseFloat(Number(item.protein_g).toFixed(1)),
          carbs_g: parseFloat(Number(item.carbs_g).toFixed(1)),
          fat_g: parseFloat(Number(item.fat_g).toFixed(1)),
        }))
      );
      setParsedItems([]);
      setNlInput('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to log meals');
    } finally {
      setLogging(false);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    try {
      await deleteFoodEntry(entryId);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to delete entry');
    }
  };

  const renderProgressBar = (
    label: string,
    current: number,
    target: number,
    min?: number,
    max?: number,
    unit = 'g'
  ) => {
    const isCalories = unit === 'kcal';
    const hasRange = min !== undefined && max !== undefined && min > 0 && max > 0;
    const baseTarget = hasRange ? max : target;
    const pct = baseTarget > 0 ? Math.min(Math.round((current / baseTarget) * 100), 100) : 0;

    let inRange = false;
    if (hasRange) {
      inRange = current >= min! && current <= max!;
    } else {
      inRange = current >= target * 0.9 && current <= target * 1.1;
    }

    const isOver = hasRange ? current > max! : current > target * 1.15;
    const fillColor = inRange ? LIME : isOver ? DANGER : AMBER;

    return (
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: TEXT }}>
              {label}
            </span>
            {inRange && (
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: LIME, background: 'rgba(16,185,129,0.12)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(16,185,129,0.25)', letterSpacing: '0.04em' }}>
                TARGET HIT ✓
              </span>
            )}
            {isOver && (
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: DANGER, background: 'rgba(239,68,68,0.12)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(239,68,68,0.25)', letterSpacing: '0.04em' }}>
                EXCEEDED
              </span>
            )}
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: MUTED }}>
            <strong style={{ color: TEXT, fontFamily: "'Oswald', sans-serif", fontSize: '0.95rem' }}>{Math.round(current)}</strong>
            {' / '}
            {hasRange ? `${min}-${max}${unit}` : `${target}${unit}`}
          </span>
        </div>

        {/* Progress Bar Container */}
        <div
          style={{
            height: '10px',
            backgroundColor: BORDER,
            borderRadius: '999px',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* Target Zone shaded highlight if range exists */}
          {hasRange && (
            <div
              style={{
                position: 'absolute',
                left: `${Math.round((min! / max!) * 100)}%`,
                width: `${Math.round(((max! - min!) / max!) * 100)}%`,
                top: 0,
                bottom: 0,
                background: 'rgba(16,185,129,0.18)',
                zIndex: 1,
              }}
            />
          )}

          {/* Active fill */}
          <div
            style={{
              height: '100%',
              width: `${pct}%`,
              background: inRange
                ? `linear-gradient(90deg, #059669, ${LIME})`
                : isOver
                ? `linear-gradient(90deg, #DC2626, ${DANGER})`
                : `linear-gradient(90deg, #D97706, ${AMBER})`,
              boxShadow: inRange ? `0 0 10px ${LIME_GLOW}` : undefined,
              transition: 'width 0.4s ease',
              position: 'relative',
              zIndex: 2,
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      className="card relative overflow-hidden"
      style={{
        background: SURFACE,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* Sleek Watermark Background Typography */}
      <div
        className="pointer-events-none absolute right-3 -bottom-3 select-none overflow-hidden"
        style={{
          fontFamily: "'Oswald', sans-serif",
          fontSize: '5rem',
          fontWeight: 800,
          color: 'rgba(255,255,255,0.015)',
          letterSpacing: '0.05em',
          lineHeight: 1,
          whiteSpace: 'nowrap',
          textTransform: 'uppercase',
        }}
      >
        NUTRITION
      </div>

      {/* Header */}
      <div
        className="flex items-center justify-between pb-3 mb-4"
        style={{ borderBottom: `1px solid ${BORDER2}` }}
      >
        <div className="flex items-center gap-2">
          <Utensils size={18} style={{ color: AMBER }} />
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
            Daily Fuel
          </h3>
        </div>
        {aiPowered ? (
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1"
            style={{
              background: 'rgba(16,185,129,0.15)',
              color: LIME,
              border: '1px solid rgba(16,185,129,0.3)',
            }}
          >
            <Sparkles size={11} /> Gemini AI
          </span>
        ) : (
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1"
            style={{
              background: 'rgba(245,158,11,0.12)',
              color: AMBER,
              border: '1px solid rgba(245,158,11,0.25)',
            }}
          >
            Smart Engine
          </span>
        )}
      </div>

      {/* ── Natural Language Input Bar ───────────────────────────────── */}
      <div className="mb-4">
        <label
          className="block text-[11px] font-bold uppercase tracking-wider mb-2"
          style={{ color: MUTED }}
        >
          What did you eat today?
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="e.g. 250g chicken and 4 boiled eggs, or 3 rotis with 1 bowl dal"
            value={nlInput}
            onChange={(e) => setNlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                handleParse(e);
              }
            }}
            className="flex-1 px-3 py-2.5 rounded-lg text-sm outline-none transition-colors"
            style={{
              background: SURFACE2,
              border: `1px solid ${BORDER2}`,
              color: TEXT,
            }}
            onFocus={(e) => (e.target.style.borderColor = AMBER)}
            onBlur={(e) => (e.target.style.borderColor = BORDER2)}
          />
          <button
            type="button"
            onClick={handleParse}
            disabled={parsing || !nlInput.trim()}
            className="px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center shrink-0 cursor-pointer"
            style={{
              background: `linear-gradient(135deg, ${AMBER}, #D97706)`,
              color: '#080808',
              fontFamily: "'Oswald', sans-serif",
              letterSpacing: '0.05em',
              boxShadow: parsing ? undefined : `0 0 12px ${AMBER_GLOW}`,
            }}
          >
            {parsing ? <Loader2 size={16} className="animate-spin" /> : 'LOG MEAL'}
          </button>
        </div>

        {/* Suggestion Quick Chips */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[
            '250g chicken and 4 boiled eggs',
            '2 scoops whey with 300ml milk',
            '3 rotis with 1 bowl dal',
            'had 2 rotis with 1 bowl dal and 200g paneer for lunch',
          ].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setNlInput(ex)}
              className="text-[10px] px-2 py-0.5 rounded transition-colors"
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: `1px solid ${BORDER2}`,
                color: MUTED,
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = TEXT)}
              onMouseLeave={(e) => (e.currentTarget.style.color = MUTED)}
            >
              + {ex}
            </button>
          ))}
        </div>

        {parseError && (
          <p className="text-xs mt-2 font-medium" style={{ color: DANGER }}>
            {parseError}
          </p>
        )}
      </div>

      {/* ── AI Status & Fallback Alerts ──────────────────────────────── */}
      {aiAlert && (
        <div
          className="flex items-start gap-2 p-2.5 rounded-lg mb-4 text-xs"
          style={{
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.25)',
            color: '#EAEAEA',
          }}
        >
          <Sparkles size={15} style={{ color: AMBER, marginTop: '2px', flexShrink: 0 }} />
          <div className="flex-1 text-[11px] leading-relaxed">
            {aiAlert}
          </div>
        </div>
      )}
      {aiPowered && (
        <div
          className="flex items-center gap-2 p-2.5 rounded-lg mb-4 text-xs"
          style={{
            background: 'rgba(16,185,129,0.08)',
            border: '1px solid rgba(16,185,129,0.25)',
            color: '#EAEAEA',
          }}
        >
          <Sparkles size={14} style={{ color: LIME, flexShrink: 0 }} />
          <div className="flex-1 text-[11px] font-medium">
            Analyzed with <strong style={{ color: LIME }}>Google Gemini AI</strong> (cooking method & portion context).
          </div>
        </div>
      )}

      {/* ── Parsed Items Preview Table ──────────────────────────────── */}
      {parsedItems.length > 0 && (
        <div
          className="p-3 rounded-lg mb-4"
          style={{ background: SURFACE2, border: `1px solid ${BORDER2}`, borderLeft: `3px solid ${AMBER}` }}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: TEXT, fontFamily: "'Oswald', sans-serif" }}
            >
              Confirm Parsed Items ({parsedItems.length})
            </span>
            <span className="text-[10px]" style={{ color: MUTED }}>
              Edit values in-place before saving
            </span>
          </div>

          <div className="overflow-x-auto max-h-52 overflow-y-auto mb-3">
            <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ color: MUTED, borderBottom: `1px solid ${BORDER}` }}>
                  <th style={{ textAlign: 'left', padding: '4px' }}>FOOD & PORTION</th>
                  <th style={{ textAlign: 'center', padding: '4px' }}>CAL</th>
                  <th style={{ textAlign: 'center', padding: '4px' }}>P (g)</th>
                  <th style={{ textAlign: 'center', padding: '4px' }}>C (g)</th>
                  <th style={{ textAlign: 'center', padding: '4px' }}>F (g)</th>
                  <th style={{ width: '20px' }}></th>
                </tr>
              </thead>
              <tbody>
                {parsedItems.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '6px 4px', color: TEXT }}>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold">{item.food_name}</span>
                        {item.is_estimated && (
                          <span
                            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                            style={{
                              background: 'rgba(245,158,11,0.18)',
                              color: AMBER,
                              border: '1px solid rgba(245,158,11,0.3)',
                            }}
                          >
                            ESTIMATE
                          </span>
                        )}
                      </div>
                      {item.weight_g > 0 && (
                        <div style={{ color: SUBTLE, fontSize: '10px', marginTop: '1px' }}>
                          {item.quantity ? `${item.quantity} ` : ''}
                          {item.unit && item.unit !== 'g' ? `${item.unit} ` : ''}({Math.round(item.weight_g)}g)
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '4px', textAlign: 'center' }}>
                      <input
                        type="number"
                        min={0}
                        value={item.calories}
                        onChange={(e) =>
                          updateParsedItem(idx, 'calories', parseInt(e.target.value, 10) || 0)
                        }
                        className="w-12 text-center rounded bg-black py-0.5 outline-none font-bold"
                        style={{ border: `1px solid ${BORDER2}`, color: AMBER }}
                      />
                    </td>
                    <td style={{ padding: '4px', textAlign: 'center' }}>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={item.protein_g}
                        onChange={(e) =>
                          updateParsedItem(idx, 'protein_g', parseFloat(e.target.value) || 0)
                        }
                        className="w-10 text-center rounded bg-black py-0.5 outline-none font-bold"
                        style={{ border: `1px solid ${BORDER2}`, color: LIME }}
                      />
                    </td>
                    <td style={{ padding: '4px', textAlign: 'center' }}>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={item.carbs_g}
                        onChange={(e) =>
                          updateParsedItem(idx, 'carbs_g', parseFloat(e.target.value) || 0)
                        }
                        className="w-10 text-center rounded bg-black py-0.5 outline-none font-bold"
                        style={{ border: `1px solid ${BORDER2}`, color: TEXT }}
                      />
                    </td>
                    <td style={{ padding: '4px', textAlign: 'center' }}>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={item.fat_g}
                        onChange={(e) =>
                          updateParsedItem(idx, 'fat_g', parseFloat(e.target.value) || 0)
                        }
                        className="w-10 text-center rounded bg-black py-0.5 outline-none font-bold"
                        style={{ border: `1px solid ${BORDER2}`, color: MUTED }}
                      />
                    </td>
                    <td style={{ padding: '4px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => removeParsedItem(idx)}
                        className="cursor-pointer transition-colors p-1"
                        style={{ color: SUBTLE }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = DANGER)}
                        onMouseLeave={(e) => (e.currentTarget.style.color = SUBTLE)}
                      >
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Real-time batch total preview */}
          {(() => {
            const batchCal = parsedItems.reduce((acc, it) => acc + (it.calories || 0), 0);
            const batchPro = parsedItems.reduce((acc, it) => acc + (Number(it.protein_g) || 0), 0);
            const batchCar = parsedItems.reduce((acc, it) => acc + (Number(it.carbs_g) || 0), 0);
            const batchFat = parsedItems.reduce((acc, it) => acc + (Number(it.fat_g) || 0), 0);
            return (
              <div
                className="flex items-center justify-between p-2 rounded mb-3 text-xs"
                style={{ background: 'rgba(0,0,0,0.5)', border: `1px solid ${BORDER2}` }}
              >
                <span className="font-bold uppercase tracking-wider" style={{ color: MUTED }}>
                  Batch Total:
                </span>
                <span className="font-bold text-xs">
                  <span style={{ color: AMBER }}>{batchCal} kcal</span>
                  {' · '}
                  <span style={{ color: LIME }}>{batchPro.toFixed(1)}g P</span>
                  {' · '}
                  <span style={{ color: TEXT }}>{batchCar.toFixed(1)}g C</span>
                  {' · '}
                  <span style={{ color: MUTED }}>{batchFat.toFixed(1)}g F</span>
                </span>
              </div>
            );
          })()}

          <button
            type="button"
            onClick={handleLogAll}
            disabled={logging}
            className="w-full py-2.5 rounded font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{
              background: `linear-gradient(135deg, ${LIME}, #059669)`,
              color: '#080808',
              fontFamily: "'Oswald', sans-serif",
              boxShadow: `0 0 14px ${LIME_GLOW}`,
            }}
          >
            {logging ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            <span>CONFIRM & SAVE TO TODAY'S LOG</span>
          </button>
        </div>
      )}

      {/* ── Running Macro Progress Bars ──────────────────────────────── */}
      <div className="mb-4">
        {renderProgressBar(
          'Calories',
          foodTotals.logged_calories,
          targetCalories,
          targetCaloriesMin,
          targetCaloriesMax,
          'kcal'
        )}
        {renderProgressBar(
          'Protein',
          foodTotals.logged_protein_g,
          targetProtein,
          targetProteinMin,
          targetProteinMax,
          'g'
        )}
        {renderProgressBar('Carbs', foodTotals.logged_carbs_g, 250, undefined, undefined, 'g')}
        {renderProgressBar('Fats', foodTotals.logged_fat_g, 70, undefined, undefined, 'g')}
      </div>

      {/* ── Collapsible Logged Entries List ──────────────────────────── */}
      <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: '12px' }}>
        <button
          type="button"
          onClick={() => setEntriesExpanded(!entriesExpanded)}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider cursor-pointer py-1"
          style={{ color: MUTED, background: 'none', border: 'none' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = TEXT)}
          onMouseLeave={(e) => (e.currentTarget.style.color = MUTED)}
        >
          <span>Today's Meals ({foodTotals.entries?.length || 0})</span>
          {entriesExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {entriesExpanded && (
          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1">
            {foodTotals.entries && foodTotals.entries.length > 0 ? (
              foodTotals.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between p-2 rounded text-xs"
                  style={{ background: SURFACE2, border: `1px solid ${BORDER2}` }}
                >
                  <div>
                    <span className="font-semibold" style={{ color: TEXT }}>
                      {entry.food_name}
                    </span>
                    <div style={{ color: SUBTLE, fontSize: '10px', marginTop: '2px' }}>
                      {entry.calories} kcal · {entry.protein_g}g P · {entry.carbs_g}g C · {entry.fat_g}g F
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="p-1 cursor-pointer transition-colors"
                    style={{ color: SUBTLE }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = DANGER)}
                    onMouseLeave={(e) => (e.currentTarget.style.color = SUBTLE)}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-center py-3" style={{ color: SUBTLE }}>
                No meals logged today yet.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
