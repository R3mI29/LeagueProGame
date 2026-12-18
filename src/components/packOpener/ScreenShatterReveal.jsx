import React, { useEffect, useRef, useState } from 'react';

const SHARDS = [
  { id: 1, clip: 'polygon(0% 0%, 28% 0%, 42% 40%, 34% 46%, 0% 36%)', dx: '-4vw', dy: '125vh', rot: -14, delay: 0.04 },
  { id: 2, clip: 'polygon(28% 0%, 52% 0%, 58% 38%, 42% 40%)', dx: '-1vw', dy: '130vh', rot: 6, delay: 0.01 },
  { id: 3, clip: 'polygon(52% 0%, 100% 0%, 100% 35%, 58% 38%)', dx: '4vw', dy: '128vh', rot: 12, delay: 0.06 },
  { id: 4, clip: 'polygon(58% 38%, 100% 35%, 100% 70%, 64% 52%)', dx: '6vw', dy: '135vh', rot: 16, delay: 0.03 },
  { id: 5, clip: 'polygon(42% 40%, 58% 38%, 64% 52%, 54% 62%, 38% 58%, 34% 46%)', dx: '0vw', dy: '140vh', rot: -8, delay: 0.0 },
  { id: 6, clip: 'polygon(64% 52%, 100% 70%, 100% 100%, 78% 100%, 54% 62%)', dx: '5vw', dy: '132vh', rot: 10, delay: 0.08 },
  { id: 7, clip: 'polygon(54% 62%, 78% 100%, 24% 100%, 38% 58%)', dx: '-2vw', dy: '136vh', rot: -6, delay: 0.05 },
  { id: 8, clip: 'polygon(38% 58%, 24% 100%, 0% 100%, 0% 72%)', dx: '-6vw', dy: '130vh', rot: -16, delay: 0.07 },
  { id: 9, clip: 'polygon(0% 36%, 34% 46%, 38% 58%, 0% 72%)', dx: '-5vw', dy: '126vh', rot: 8, delay: 0.02 },
];

export default function ScreenShatterReveal({ children, onStartVideo, onShatterComplete }) {
  // 0: Calme | 1-4: Fissures | 5: Tension | 6: Rupture & Chute | 7: Terminé
  const [crackStep, setCrackStep] = useState(0);
  const onStartVideoRef = useRef(onStartVideo);
  const onShatterCompleteRef = useRef(onShatterComplete);

  useEffect(() => {
    onStartVideoRef.current = onStartVideo;
    onShatterCompleteRef.current = onShatterComplete;
  });

  useEffect(() => {
    const timers = [
      setTimeout(() => setCrackStep(1), 800),
      setTimeout(() => setCrackStep(2), 2000),
      setTimeout(() => setCrackStep(3), 3200),
      setTimeout(() => setCrackStep(4), 4400),
      setTimeout(() => setCrackStep(5), 5400),
      setTimeout(() => {
        setCrackStep(6);
        onStartVideoRef.current?.();
      }, 6400),
      setTimeout(() => {
        setCrackStep(7);
        onShatterCompleteRef.current?.();
      }, 7300),
    ];

    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  if (crackStep === 7) return null;

  const isFalling = crackStep >= 6;
  const isTense = crackStep === 5;

  return (
    <div
      className={`fixed inset-0 z-[9995] pointer-events-none overflow-hidden ${
        isTense ? 'animate-[glassTensionHum_0.9s_ease-in-out_infinite]' : ''
      }`}
    >
      {isFalling && (
        <div
          className="absolute inset-0 bg-white pointer-events-none z-50 animate-[shatterBamFlash_0.45s_ease-out_forwards]"
          style={{ mixBlendMode: 'screen' }}
        />
      )}

      <svg
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="crackSpecularGlow">
            <feDropShadow dx="0" dy="0" stdDeviation="0.4" floodColor="#ffffff" floodOpacity="0.95" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="rgba(210,235,255,0.7)" />
          </filter>
        </defs>

        <g
          stroke="#ffffff"
          strokeWidth="0.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          filter="url(#crackSpecularGlow)"
          style={{
            opacity: isFalling ? 0 : 1,
            transition: 'opacity 0.25s ease-out',
          }}
        >
          {crackStep >= 1 && (
            <g>
              <path d="M50,48 L46,44 L42,40 L28,0" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.75s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
              <path d="M42,40 L34,46 L0,36" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.65s 0.25s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
            </g>
          )}
          {crackStep >= 2 && (
            <g>
              <path d="M50,48 L54,46 L58,38 L82,37 L100,35" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.75s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
              <path d="M58,38 L55,20 L52,0" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.6s 0.25s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
            </g>
          )}
          {crackStep >= 3 && (
            <g>
              <path d="M50,48 L52,55 L54,62 L78,100" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.75s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
              <path d="M54,62 L64,52 L80,70 L100,70" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.65s 0.25s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
            </g>
          )}
          {crackStep >= 4 && (
            <g>
              <path d="M50,48 L44,48 L38,58 L24,100" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.75s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
              <path d="M38,58 L14,68 L0,72" pathLength="1" style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: 'drawBranchSlow 0.65s 0.25s cubic-bezier(0.2,0.8,0.2,1) forwards' }} />
            </g>
          )}
        </g>
      </svg>

      {!isFalling && (
        <div className="absolute inset-0 bg-[#050508] z-10">
          {children}
        </div>
      )}

      {isFalling && SHARDS.map(s => (
        <div
          key={s.id}
          className="absolute inset-0 bg-[#050508] z-20"
          style={{
            clipPath: s.clip,
            '--sh-dx': s.dx,
            '--sh-dy': s.dy,
            '--sh-rot': `${s.rot}deg`,
            animation: `shardFallDrop 0.95s cubic-bezier(0.5, 0, 0.85, 0.3) ${s.delay}s forwards`,
            boxShadow: '0 15px 30px rgba(0,0,0,0.8)',
          }}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
