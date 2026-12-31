'use client';

import React from 'react';
import { Send, Check, RotateCcw } from 'lucide-react';
import { canSend, isSendBusy, sendButtonLabel } from '../../lib/sendButtonState';

/**
 * Animated share-sheet send button.
 *
 * Behaviour adapted from the reference the founder pointed at
 * (github.com/dilums/send-button-animation): press -> the button morphs
 * toward a circle, a paper plane flies out along an arc leaving a dotted
 * trail, the plane gives way to a tick and "Sent!" is revealed.
 * That repository has no licence file, so this is an original CSS
 * implementation of the behaviour — no code, SVG paths or assets copied.
 * FocusGram branding: cyan -> purple -> pink gradient.
 *
 * States: idle | sending | success | error (see lib/sendButtonState.js).
 * Double-send is prevented by the caller + disabled state here.
 * prefers-reduced-motion: no flight/shake, static label changes only.
 */
export default function ShareSendButton({ state = 'idle', recipientName = '', type = 'submit', onClick }) {
  const busy = isSendBusy(state);
  const label = sendButtonLabel(state, recipientName);

  return (
    <>
      <style>{`
        @keyframes fg-plane-fly {
          0% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
          35% { transform: translate(14px, -16px) rotate(24deg) scale(1.05); opacity: 1; }
          70% { transform: translate(30px, -10px) rotate(48deg) scale(0.85); opacity: 0.9; }
          100% { transform: translate(42px, 2px) rotate(64deg) scale(0.5); opacity: 0; }
        }
        @keyframes fg-trail {
          0% { stroke-dashoffset: 60; opacity: 0; }
          25% { opacity: 0.9; }
          100% { stroke-dashoffset: 0; opacity: 0; }
        }
        @keyframes fg-tick-pop {
          0% { transform: scale(0.4); opacity: 0; }
          60% { transform: scale(1.25); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes fg-sent-reveal {
          0% { transform: translateX(10px); opacity: 0; letter-spacing: 0.12em; }
          100% { transform: translateX(0); opacity: 1; letter-spacing: 0.02em; }
        }
        @keyframes fg-send-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-4px); }
          40% { transform: translateX(4px); }
          60% { transform: translateX(-3px); }
          80% { transform: translateX(3px); }
        }
        .fg-send-btn { position: relative; overflow: visible; transition: border-radius .35s ease, background .35s ease, transform .12s ease; }
        .fg-send-btn:active:not(:disabled) { transform: scale(0.94); }
        .fg-send-btn[data-state="sending"] { border-radius: 999px; }
        .fg-send-btn[data-state="success"] { border-radius: 999px; background: linear-gradient(135deg,#059669,#10b981) !important; box-shadow: 0 4px 14px rgba(16,185,129,.45) !important; }
        .fg-send-btn[data-state="error"] { background: linear-gradient(135deg,#dc2626,#ef4444) !important; box-shadow: 0 4px 14px rgba(220,38,38,.4) !important; animation: fg-send-shake .45s ease; }
        .fg-send-plane { display: inline-flex; }
        .fg-send-btn[data-state="sending"] .fg-send-plane { animation: fg-plane-fly .85s ease-in-out forwards; }
        .fg-send-trail { position: absolute; left: 55%; top: -14px; pointer-events: none; opacity: 0; }
        .fg-send-btn[data-state="sending"] .fg-send-trail { animation: fg-trail .85s ease-in-out forwards; }
        .fg-send-tick { display: inline-flex; animation: fg-tick-pop .4s ease both; }
        .fg-send-sent { animation: fg-sent-reveal .4s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .fg-send-btn, .fg-send-plane, .fg-send-tick, .fg-send-sent { animation: none !important; transition: none !important; }
          .fg-send-trail { display: none; }
        }
      `}</style>
      <button
        type={type}
        onClick={onClick}
        disabled={busy || !canSend(state)}
        data-state={state}
        aria-label={label}
        aria-busy={state === 'sending'}
        className="fg-send-btn px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-md cursor-pointer flex-shrink-0 disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#6e00ff]"
        style={{
          background: 'linear-gradient(135deg, #06b6d4 0%, #6e00ff 55%, #ec4899 100%)',
          boxShadow: '0 4px 14px rgba(110, 0, 255, 0.4)',
          minWidth: 92,
          justifyContent: 'center',
        }}
      >
        {/* dotted flight trail */}
        <svg className="fg-send-trail" width="52" height="30" viewBox="0 0 52 30" fill="none" aria-hidden="true">
          <path d="M2 28 C 16 6, 34 2, 50 10" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 5" />
        </svg>

        {state === 'success' ? (
          <>
            <span className="fg-send-tick"><Check size={14} strokeWidth={3.5} /></span>
            <span className="fg-send-sent">Sent!</span>
          </>
        ) : state === 'error' ? (
          <>
            <RotateCcw size={12} strokeWidth={3} />
            <span>Retry</span>
          </>
        ) : state === 'sending' ? (
          <>
            <span>Sending</span>
            <span className="fg-send-plane"><Send size={12} /></span>
          </>
        ) : (
          <>
            <span>Send</span>
            <span className="fg-send-plane"><Send size={12} /></span>
          </>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">{label}</span>
    </>
  );
}
