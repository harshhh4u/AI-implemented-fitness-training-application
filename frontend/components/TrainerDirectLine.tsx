'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, Bot, User2, Wifi, WifiOff, Shield } from 'lucide-react';
import { createChatSocket, getChatHistory } from '@/lib/api';

interface TrainerDirectLineProps {
  clientId: string;
  clientEmail: string;
}

interface ChatMessage {
  sender_type: 'CLIENT' | 'TRAINER' | 'AI';
  message_text: string;
  timestamp: string;
}

const THEME = {
  bg: '#080808', surface: '#121212', surface2: '#181818', border: '#1F1F1F',
  text: '#EAEAEA', muted: '#A1A1A1', subtle: '#5A5A5A',
  lime: '#10B981', limeGlow: 'rgba(16,185,129,0.18)',
  amber: '#F59E0B', amberGlow: 'rgba(245,158,11,0.18)'
};

export default function TrainerDirectLine({ clientId, clientEmail }: TrainerDirectLineProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const historyLoaded = useRef(false);

  useEffect(() => {
    let reconnectTimer: NodeJS.Timeout;
    let cancelled = false;

    const init = async () => {
      if (!historyLoaded.current) {
        try {
          const history = await getChatHistory(clientId);
          if (!cancelled) {
            const sorted = [...history].sort(
              (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
            setMessages(sorted);
          }
        } catch {}
        historyLoaded.current = true;
      }
      if (!cancelled) connect();
    };

    const connect = () => {
      setStatus((prev) => (prev === 'connected' ? 'reconnecting' : 'connecting'));
      const ws = createChatSocket(clientId);
      wsRef.current = ws;

      ws.onopen = () => { if (!cancelled) setStatus('connected'); };
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (!cancelled) setMessages((prev) => [...prev, data]);
        } catch {}
      };
      ws.onclose = () => {
        if (!cancelled) {
          setStatus('reconnecting');
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
      ws.onerror = () => ws.close();
    };

    init();
    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [clientId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || status !== 'connected' || !wsRef.current) return;
    const optimistic: ChatMessage = {
      sender_type: 'TRAINER',
      message_text: input,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    wsRef.current.send(JSON.stringify({ message_text: input, sender_type: 'TRAINER' }));
    setInput('');
  };

  const formatTime = (iso: string) => {
    try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  };

  const isOnline = status === 'connected';

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#121212] rounded-xl p-4 border border-[#1F1F1F]">
      {/* Sub-header */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1F1F1F]">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5" style={{ color: THEME.lime }} />
          <h2 style={{ fontFamily: "'Oswald', sans-serif", textTransform: 'uppercase', letterSpacing: '0.04em', color: THEME.text, fontSize: '1.1rem', fontWeight: 'bold' }}>COACHING {clientEmail}</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {isOnline
            ? <><span className="w-2 h-2 rounded-full" style={{ background: THEME.lime }} /><span className="text-xs font-bold tracking-wider" style={{ color: THEME.lime }}>LIVE</span></>
            : <><span className="w-2 h-2 rounded-full animate-pulse" style={{ background: THEME.amber }} /><span className="text-xs font-bold tracking-wider" style={{ color: THEME.amber }}>SYNCING</span></>
          }
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1 min-h-0 custom-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-center opacity-50">
            <p className="text-sm font-semibold" style={{ color: THEME.muted }}>No messages yet with this client</p>
          </div>
        )}
        {messages.map((msg, idx) => {
          const isTrainer = msg.sender_type === 'TRAINER';
          const isClient = msg.sender_type === 'CLIENT';
          const isAI = msg.sender_type === 'AI';

          if (isTrainer) {
            return (
              <div key={idx} className="flex justify-end">
                <div className="max-w-[80%] flex flex-col items-end gap-1">
                  <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm font-semibold leading-relaxed" style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#080808' }}>
                    {msg.message_text}
                  </div>
                  <span className="text-[10px] font-bold tracking-wider" style={{ color: THEME.subtle }}>{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            );
          }
          if (isClient) {
            return (
              <div key={idx} className="flex justify-start gap-2">
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1" style={{ background: THEME.surface2, border: `1px solid ${THEME.border}` }}>
                  <User2 className="w-3.5 h-3.5" style={{ color: THEME.muted }} />
                </div>
                <div className="max-w-[80%] flex flex-col gap-1">
                  <span className="text-[10px] font-bold tracking-wider" style={{ color: THEME.muted }}>CLIENT</span>
                  <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm text-sm leading-relaxed" style={{ background: THEME.surface2, border: `1px solid ${THEME.border}`, color: THEME.text }}>
                    {msg.message_text}
                  </div>
                  <span className="text-[10px] font-bold tracking-wider" style={{ color: THEME.subtle }}>{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            );
          }
          // AI
          return (
            <div key={idx} className="flex justify-start gap-2">
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1" style={{ background: THEME.amberGlow, border: `1px solid rgba(245,158,11,0.3)` }}>
                <Bot className="w-3.5 h-3.5" style={{ color: THEME.amber }} />
              </div>
              <div className="max-w-[80%] flex flex-col gap-1">
                <span className="text-[10px] font-bold tracking-wider" style={{ color: THEME.amber }}>AI ASSISTANT</span>
                <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm text-sm leading-relaxed whitespace-pre-line" style={{ background: THEME.amberGlow, border: `1px solid rgba(245,158,11,0.2)`, color: THEME.text }}>
                  {msg.message_text}
                </div>
                <span className="text-[10px] font-bold tracking-wider" style={{ color: THEME.subtle }}>{formatTime(msg.timestamp)}</span>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Reply to client..."
          disabled={!isOnline}
          className="flex-1 text-sm px-4 py-3 rounded-xl outline-none transition-colors disabled:opacity-40"
          style={{ background: THEME.surface2, border: `1px solid ${THEME.border}`, color: THEME.text }}
          onFocus={e => (e.target.style.borderColor = THEME.lime)}
          onBlur={e => (e.target.style.borderColor = THEME.border)}
        />
        <button
          type="submit"
          disabled={!input.trim() || !isOnline}
          className="px-4 py-3 rounded-xl font-bold uppercase tracking-wider transition-all shrink-0 disabled:opacity-40 flex items-center justify-center"
          style={{ background: THEME.lime, color: '#080808' }}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
