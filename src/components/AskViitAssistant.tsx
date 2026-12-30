import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Compass,
  ExternalLink,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Navigation,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  VIIT_OFFICIAL_LINKS,
  VIIT_SUGGESTED_QUESTIONS,
} from '../data/viitKnowledgeBase';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { answerViitQuestion, AskViitReply } from '../lib/askViitEngine';
import { loadSessionVoicePreferences } from '../lib/voiceGuidance';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  reply?: AskViitReply;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome',
    sender: 'assistant',
    timestamp: nowTime(),
    text: "Hello! I'm Ask VIIT, your verified campus assistant for Vignan's Institute of Information Technology (VIIT), Visakhapatnam. Ask about campus blocks, labs, the Central Library, Annapoorna Cafeteria, hostels, or request directions to open the map and voice-guided route planner.",
  };
}

export const AskViitAssistant: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 160);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const sendMessage = (raw: string) => {
    const clean = raw.trim();
    if (!clean || isTyping) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: clean,
      timestamp: nowTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const delay = 360 + Math.min(340, clean.length * 6);
    typingTimerRef.current = window.setTimeout(() => {
      const reply = answerViitQuestion(clean);
      const assistantMsg: ChatMessage = {
        id: reply.id,
        sender: 'assistant',
        text: reply.text,
        timestamp: nowTime(),
        reply,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, delay);
  };

  const resetChat = () => {
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    setIsTyping(false);
    setMessages([createWelcomeMessage()]);
  };

  const handleOpenOnMap = (buildingId: string) => {
    navigate(`/map?dest=${buildingId}`);
    if (window.innerWidth < 640) setOpen(false);
  };

  const handleOpenUnified = (roomId: string, liftOnly?: boolean) => {
    navigate(`/navigate?from=hst-s&room=${encodeURIComponent(roomId)}${liftOnly ? '&lift=1' : ''}`);
    if (window.innerWidth < 640) setOpen(false);
  };

  const voiceInput = useVoiceInput((spoken) => {
    setInput(spoken);
    sendMessage(spoken);
  });

  const handleOpen360 = (sceneId: string) => {
    navigate(`/explore/${sceneId}`);
    if (window.innerWidth < 640) setOpen(false);
  };

  return (
    <>
      {/* Floating Ask VIIT Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Ask VIIT campus assistant"
          className="no-print fixed bottom-5 right-5 z-[1500] group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-navy-900 via-brand-blue to-brand-cyan pl-3.5 pr-4 py-3 text-white shadow-glass-lg border border-cyan-300/40 hover:scale-[1.03] active:scale-[0.98] transition-all duration-200"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
            <Bot className="h-4 w-4 text-cyan-200" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-navy-900 animate-pulse" />
          </span>
          <span className="text-left leading-tight">
            <span className="block font-display text-xs sm:text-sm font-bold tracking-tight">Ask VIIT</span>
            <span className="block text-[10px] text-cyan-100/90 font-medium">Campus Assistant</span>
          </span>
        </button>
      )}

      {/* Modern Floating Chat Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Ask VIIT Campus Assistant"
          className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:right-5 z-[1600] flex flex-col w-auto sm:w-[410px] h-[min(82vh,640px)] rounded-3xl bg-white border border-slate-200 shadow-glass-lg overflow-hidden animate-slide-up"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-brand-blue text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-glow">
                <Bot className="h-5 w-5 text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-navy-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-sm font-bold truncate">Ask VIIT</h2>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-cyan-400/20 border border-cyan-300/35 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                    <Sparkles className="h-2.5 w-2.5" />
                    Verified KB
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 truncate">
                  Vignan&apos;s Institute of Information Technology
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={resetChat}
                title="Clear and reset chat"
                aria-label="Reset chat"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close Ask VIIT"
                aria-label="Close Ask VIIT"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Grounding notice */}
          <div className="flex items-center justify-between gap-2 bg-blue-50 border-b border-blue-100 px-3.5 py-1.5 text-[10px] text-blue-900 shrink-0">
            <span className="inline-flex items-center gap-1 font-semibold truncate">
              <ShieldCheck className="h-3 w-3 text-brand-blue shrink-0" />
              Verified local VIIT knowledge base (no API keys exposed)
            </span>
            <a
              href={VIIT_OFFICIAL_LINKS.home}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-bold text-brand-blue hover:underline shrink-0"
            >
              Official
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-cyan-300 mt-0.5">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div className={`max-w-[85%] space-y-2 ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                        isUser
                          ? 'bg-gradient-to-r from-navy-900 to-brand-blue text-white rounded-tr-sm'
                          : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-sm'
                      }`}
                    >
                      {msg.reply?.title && msg.reply.matched && (
                        <p className="font-display text-[11px] font-bold text-brand-blue mb-1">
                          {msg.reply.title}
                        </p>
                      )}
                      <p>{msg.text}</p>

                      {msg.reply?.facts && msg.reply.facts.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                          {msg.reply.facts.map((fact) => (
                            <li key={fact} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-cyan" />
                              <span>{fact}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Direct Navigation & 360° Integration Buttons */}
                      {msg.reply && (msg.reply.unifiedRoomId || msg.reply.mappedBuildingId || msg.reply.sceneId) && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                          {msg.reply.unifiedRoomId ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenUnified(msg.reply!.unifiedRoomId!, msg.reply!.liftOnly)
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-brand-cyan px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm hover:brightness-105 transition-all"
                            >
                              <Navigation className="h-3 w-3" />
                              Navigate from Main Gate
                            </button>
                          ) : msg.reply.mappedBuildingId ? (
                            <button
                              type="button"
                              onClick={() => handleOpenOnMap(msg.reply!.mappedBuildingId!)}
                              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm hover:brightness-105 transition-all"
                            >
                              <Navigation className="h-3 w-3" />
                              Directions &amp; Map
                            </button>
                          ) : null}
                          {msg.reply.sceneId && (
                            <button
                              type="button"
                              onClick={() => handleOpen360(msg.reply!.sceneId!)}
                              className="inline-flex items-center gap-1 rounded-xl bg-navy-900 hover:bg-navy-800 px-2.5 py-1.5 text-[10px] font-bold text-cyan-200 transition-colors"
                            >
                              <Compass className="h-3 w-3" />
                              360° View
                            </button>
                          )}
                        </div>
                      )}

                      {/* Official Source Citations */}
                      {msg.reply?.sources && msg.reply.sources.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-100">
                          {msg.reply.sources.slice(0, 3).map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 hover:bg-blue-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-600 hover:text-brand-blue transition-colors"
                            >
                              <MapPin className="h-2.5 w-2.5" />
                              {src.label}
                              <ExternalLink className="h-2 w-2" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className={`text-[9px] text-slate-400 px-1 ${isUser ? 'text-right' : 'text-left'}`}>
                      {msg.timestamp}
                    </p>
                  </div>

                  {isUser && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-brand-blue mt-0.5">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-cyan-300">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="rounded-2xl rounded-tl-sm bg-white border border-slate-200 px-3.5 py-2.5 shadow-sm flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-blue animate-bounce [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan animate-bounce [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-blue animate-bounce" />
                </div>
              </div>
            )}

            {/* Suggested Questions when thread is short */}
            {messages.length <= 2 && !isTyping && (
              <div className="pt-1">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-0.5">
                  <MessageSquare className="h-3 w-3 text-brand-blue" />
                  Suggested Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {VIIT_SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-xl bg-white border border-slate-200 hover:border-brand-cyan hover:bg-blue-50/70 hover:text-brand-blue px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-slate-200 space-y-1.5 shrink-0"
          >
            {voiceInput.error && (
              <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                {voiceInput.error}
              </p>
            )}
            <div className="flex items-center gap-1.5">
              <input
                ref={inputRef}
                type="text"
                value={voiceInput.listening && voiceInput.transcript ? voiceInput.transcript : input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={voiceInput.listening ? 'Listening… speak room or place' : 'Ask e.g. Take me to G-02, Admin Office...'}
                aria-label="Ask VIIT campus question"
                className="flex-1 rounded-xl bg-slate-100 border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-cyan focus:ring-2 focus:ring-cyan-500/15 transition-all"
              />
              <button
                type="button"
                onClick={() => {
                  if (voiceInput.listening) voiceInput.stop();
                  else voiceInput.start(loadSessionVoicePreferences().language);
                }}
                aria-label={voiceInput.listening ? 'Stop voice input' : 'Speak question'}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all ${
                  voiceInput.listening
                    ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                    : 'bg-blue-50 border-blue-200 text-brand-blue hover:bg-brand-blue hover:text-white'
                }`}
              >
                {voiceInput.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-brand-blue to-brand-cyan text-white shadow-sm hover:brightness-105 disabled:opacity-40 transition-all"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
