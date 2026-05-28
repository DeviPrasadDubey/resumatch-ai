import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useResumeStore } from '../../store/resumeStore.js';
import { useJobStore } from '../../store/jobStore.js';
import { streamChatWithContext } from '../../services/aiService.js';

/* ─── Bot icon SVG ─────────────────────────────────────────── */
function BotIcon({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="2" y="8" width="20" height="12" rx="4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.5" cy="14" r="1.5" fill="currentColor" />
      <circle cx="15.5" cy="14" r="1.5" fill="currentColor" />
      <path d="M9.5 17.5c.7.67 1.8 1 2.5 1s1.8-.33 2.5-1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 8V5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="4" r="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 8V6.5a1 1 0 0 1 1-1h1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M19 8V6.5a1 1 0 0 0-1-1h-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/* ─── typing indicator ─────────────────────────────────────── */
function TypingDots() {
  return (
    <div className="typing-dots" aria-label="AI is typing…">
      <span /><span /><span />
    </div>
  );
}

/* ─── message bubble ───────────────────────────────────────── */
function MessageBubble({ message, isStreaming }) {
  const isEmpty = !message.text;
  const isAI = message.role === 'ai';

  return (
    <motion.div
      className={`float-chat-msg ${isAI ? 'float-chat-msg--ai' : 'float-chat-msg--user'}`}
      initial={{ opacity: 0, y: 6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.15 }}
    >
      {isAI && isEmpty && isStreaming ? (
        <TypingDots />
      ) : (
        <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{message.text}</div>
      )}
      <span className="float-chat-ts">{message.ts}</span>
    </motion.div>
  );
}

/* ─── suggested questions ──────────────────────────────────── */
const SUGGESTIONS = [
  'How can I improve my ATS score?',
  'What skills should I learn for this role?',
  'Rewrite my summary for this job',
  'Which sections need most improvement?',
  'Is my experience relevant?',
];

/* ─── main component ───────────────────────────────────────── */
export default function AIChatBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);

  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  const currentResume = useResumeStore((s) => s.currentResume);
  const currentJob = useJobStore((s) => s.currentJob);
  const lastMatch = useResumeStore((s) => s.lastMatch);

  /* build context once dependencies change */
  const context = useMemo(
    () => ({
      resume_summary: (currentResume?.raw_text ?? '').slice(0, 900),
      job_title: currentJob?.title ?? '',
      match_score:
        lastMatch?.scores?.overall != null
          ? `${Math.round(lastMatch.scores.overall)}%`
          : '',
      missing_keywords: lastMatch?.missing_keywords ?? [],
    }),
    [currentResume?.raw_text, currentJob?.title, lastMatch],
  );

  const hasContext = !!(context.resume_summary || context.job_title);

  /* auto-scroll when new content appears */
  const scrollBottom = useCallback(() => {
    setTimeout(() => {
      bodyRef.current?.scrollTo({
        top: bodyRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, 40);
  }, []);

  useEffect(() => {
    if (open) {
      scrollBottom();
      inputRef.current?.focus();
    }
  }, [open, messages, streaming, scrollBottom]);

  /* core send function */
  const send = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || streaming) return;

      setError('');
      setShowSuggestions(false);
      setStreaming(true);

      const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg = { id: `${Date.now()}-u`, role: 'user', text: trimmed, ts };
      const aiId = `${Date.now()}-a`;
      const aiMsg = { id: aiId, role: 'ai', text: '', ts };

      setMessages((prev) => [...prev, userMsg, aiMsg]);

      let aiText = '';
      await streamChatWithContext(
        {
          message: trimmed,
          context,
          model: 'claude-sonnet-4-20250514',
        },
        (chunk) => {
          aiText += chunk;
          setMessages((prev) =>
            prev.map((m) => (m.id === aiId ? { ...m, text: aiText } : m)),
          );
        },
        () => setStreaming(false),
        (err) => {
          setError(err.message);
          setStreaming(false);
          /* remove empty AI placeholder on error */
          setMessages((prev) => prev.filter((m) => m.id !== aiId || m.text));
        },
      );
    },
    [streaming, context],
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg) return;
    setInput('');
    await send(msg);
  };

  const clearChat = () => {
    setMessages([]);
    setError('');
    setInput('');
    setShowSuggestions(true);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  /* context summary for header */
  const contextLine = useMemo(() => {
    if (context.job_title && context.match_score) {
      return `${context.job_title} · ${context.match_score} match`;
    }
    if (context.job_title) return context.job_title;
    if (context.match_score) return `Match: ${context.match_score}`;
    return 'No analysis loaded';
  }, [context.job_title, context.match_score]);

  return (
    <>
      {/* ── floating trigger button ── */}
      <motion.button
        type="button"
        className={`float-chat-btn ${open ? 'float-chat-btn--open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        title="AI Resume Assistant"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{ fontSize: '1.3rem', lineHeight: 1 }}
            >
              ✕
            </motion.span>
          ) : (
            <motion.span
              key="bot"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <BotIcon size={26} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* ── chat panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="float-chat-panel"
            role="dialog"
            aria-label="AI Resume Assistant"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {/* header */}
            <div className="float-chat-header">
              <div className="float-chat-header__left">
                <div className="float-chat-header__icon">
                  <BotIcon size={18} />
                </div>
                <div>
                  <strong>AI Resume Assistant</strong>
                  <p className="float-chat-context-line">{contextLine}</p>
                </div>
              </div>
              <div className="float-chat-header__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={clearChat}
                  title="Clear chat history"
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setOpen(false)}
                  title="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* message body */}
            <div className="float-chat-body" ref={bodyRef}>
              {messages.length === 0 && (
                <motion.div
                  className="float-chat-empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="float-chat-empty__icon">
                    <BotIcon size={36} />
                  </div>
                  <p className="float-chat-empty__title">Hi! I'm your AI Resume Coach.</p>
                  <p className="float-chat-empty__sub text-muted">
                    {hasContext
                      ? 'I have your resume and job match context loaded. Ask me anything!'
                      : 'Upload a resume in the Analyzer for personalized advice, or ask me a general question.'}
                  </p>
                </motion.div>
              )}

              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  isStreaming={streaming && m === messages[messages.length - 1]}
                />
              ))}

              {error && (
                <div className="error-banner" style={{ margin: '0.5rem 0', fontSize: '0.85rem' }}>
                  ⚠ {error}
                </div>
              )}
            </div>

            {/* suggested questions — hidden after first message */}
            <AnimatePresence>
              {showSuggestions && (
                <motion.div
                  className="float-chat-suggestions"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <p className="float-sugg-label">Suggested questions</p>
                  <div className="float-sugg-list">
                    {SUGGESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        className="float-sugg"
                        onClick={() => send(q)}
                        disabled={streaming}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* input form */}
            <form className="float-chat-form" onSubmit={handleSubmit}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder={streaming ? 'AI is responding…' : 'Type a message… (Enter to send)'}
                disabled={streaming}
                rows={1}
                className="float-chat-input"
              />
              <button
                type="submit"
                className="btn btn--primary btn--sm float-chat-send"
                disabled={!input.trim() || streaming}
                title="Send message"
              >
                {streaming ? (
                  <span className="btn__spinner" aria-hidden />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
