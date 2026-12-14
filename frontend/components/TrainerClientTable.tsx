'use client';

import { AlertTriangle, ChevronRight, Trophy, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';

const B = {
  bg: '#080808', surface: '#121212', surface2: '#181818',
  border: '#1F1F1F', border2: '#2A2A2A',
  borderLime: 'rgba(16,185,129,0.3)',
  text: '#EAEAEA', muted: '#A1A1A1', subtle: '#5A5A5A',
  lime: '#10B981', limeBright: '#34D399', limeDim: '#059669',
  limeGlow: 'rgba(16,185,129,0.18)',
  amber: '#F59E0B', amberGlow: 'rgba(245,158,11,0.18)',
  danger: '#EF4444', dangerGlow: 'rgba(239,68,68,0.18)',
};

interface TrainerClientRow {
  id: string;
  email: string;
  profile: {
    current_split_title: string | null;
    target_calories: number | null;
    target_protein_g: number | null;
    active_injuries: string | null;
    trainer_notes: string | null;
  } | null;
  todayCompletion?: number;
}

function CompletionBar({ value }: { value: number }) {
  const pct = Math.min(value, 100);
  const color = pct > 80 ? B.lime : pct > 40 ? B.amber : B.subtle;
  return (
    <div style={{ width: '80px', height: '4px', background: B.border2, borderRadius: '999px', overflow: 'hidden' }}>
      <div style={{
        width: `${pct}%`, height: '100%', borderRadius: '999px',
        background: pct > 80
          ? `linear-gradient(90deg, ${B.limeDim}, ${B.lime})`
          : pct > 40
            ? `linear-gradient(90deg, #D97706, ${B.amber})`
            : B.subtle,
        transition: 'width 0.6s ease',
        boxShadow: pct > 80 ? `0 0 6px ${B.limeGlow}` : undefined,
      }} />
    </div>
  );
}

export default function TrainerClientTable({ clients }: { clients: TrainerClientRow[] }) {
  const router = useRouter();

  if (!clients || clients.length === 0) {
    return (
      <div className="rounded-xl py-16 text-center" style={{ background: B.surface, border: `1px solid ${B.border}` }}>
        <Trophy className="w-10 h-10 mx-auto mb-4" style={{ color: B.subtle }} />
        <p className="text-lg mb-1" style={{ color: B.muted, fontFamily: "'Oswald', sans-serif", textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          No Clients Yet
        </p>
        <p className="text-sm" style={{ color: B.subtle }}>Add clients from the Unassigned panel above.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${B.border}` }}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" style={{ color: B.text }}>
          <thead style={{ background: B.surface2, borderBottom: `1px solid ${B.border2}` }}>
            <tr>
              {[
                { label: 'Athlete', w: 'w-5' },
                { label: 'Programme', w: '' },
                { label: 'Targets', w: '' },
                { label: 'Today', w: '' },
                { label: 'Status', w: '' },
                { label: '', w: '' },
              ].map((h, i) => (
                <th key={i} className="px-6 py-4"
                  style={{ color: B.subtle, fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {clients.map((client, i) => {
              const comp = client.todayCompletion ?? 0;

              let badgeStyle: React.CSSProperties;
              let badgeText: string;
              if (comp > 80) {
                badgeStyle = { background: B.limeGlow, color: B.limeBright, border: '1px solid rgba(16,185,129,0.3)' };
                badgeText = 'LOCKED IN 🔒';
              } else if (comp >= 40) {
                badgeStyle = { background: B.amberGlow, color: B.amber, border: '1px solid rgba(245,158,11,0.3)' };
                badgeText = 'GRINDING 🔥';
              } else {
                badgeStyle = { background: B.dangerGlow, color: B.danger, border: '1px solid rgba(239,68,68,0.25)' };
                badgeText = 'RISE UP ⚡';
              }

              return (
                <tr key={client.id}
                  onClick={() => router.push(`/trainer/client/${client.id}`)}
                  className="cursor-pointer transition-all"
                  style={{
                    background: i % 2 === 0 ? B.bg : B.surface,
                    borderTop: `1px solid ${B.border}`,
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget.style.background = B.surface2);
                    (e.currentTarget.style.borderLeft = `3px solid ${B.lime}`);
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget.style.background = i % 2 === 0 ? B.bg : B.surface);
                    (e.currentTarget.style.borderLeft = 'none');
                  }}
                >
                  {/* Athlete */}
                  <td className="px-6 py-4">
                    <div className="font-bold" style={{ color: B.text, fontFamily: "'Oswald', sans-serif", letterSpacing: '0.02em' }}>
                      {client.email.split('@')[0].toUpperCase()}
                    </div>
                    <div className="text-xs" style={{ color: B.subtle }}>{client.email}</div>
                    {client.profile?.active_injuries && (
                      <div className="flex items-center gap-1 mt-1">
                        <AlertTriangle className="w-3 h-3" style={{ color: B.danger }} />
                        <span className="text-xs" style={{ color: B.danger }}>Injury flagged</span>
                      </div>
                    )}
                  </td>

                  {/* Programme */}
                  <td className="px-6 py-4" style={{ color: B.muted, fontSize: '13px' }}>
                    {client.profile?.current_split_title
                      ? <span style={{ color: B.lime }}>{client.profile.current_split_title}</span>
                      : <span style={{ color: B.subtle, fontStyle: 'italic' }}>No programme</span>}
                  </td>

                  {/* Targets */}
                  <td className="px-6 py-4" style={{ color: B.muted, fontSize: '13px' }}>
                    {client.profile ? (
                      <div>
                        <div>{client.profile.target_calories} <span style={{ color: B.subtle }}>kcal</span></div>
                        <div>{client.profile.target_protein_g} <span style={{ color: B.subtle }}>g protein</span></div>
                      </div>
                    ) : <span style={{ color: B.subtle }}>—</span>}
                  </td>

                  {/* Progress bar */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1.5">
                      <CompletionBar value={comp} />
                      <span className="text-xs" style={{ color: comp > 80 ? B.lime : B.subtle }}>{comp}%</span>
                    </div>
                  </td>

                  {/* Badge */}
                  <td className="px-6 py-4">
                    <span className="rounded-full text-xs font-bold uppercase tracking-wider"
                      style={{ ...badgeStyle, padding: '3px 10px' }}>
                      {badgeText}
                    </span>
                  </td>

                  {/* Arrow */}
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1" style={{ color: B.subtle }}>
                      <Zap className="w-3.5 h-3.5" style={{ color: B.lime, opacity: 0 }} />
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
