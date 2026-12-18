import React from 'react';

function FirstStandBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#F0F2F6]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% -10%, rgba(255, 92, 0, 0.22) 0%, transparent 65%),
            radial-gradient(ellipse at 50% 115%, rgba(37, 9, 44, 0.1) 0%, transparent 60%)
          `,
        }}
      />
      <div
        className="absolute -top-[140px] -right-[120px] w-[650px] h-[520px] opacity-30"
        style={{
          background: 'linear-gradient(135deg, #FF5C00 0%, #25092C 100%)',
          clipPath: 'polygon(30% 0%, 100% 0%, 70% 100%, 0% 100%)',
          transform: 'rotate(-16deg)',
        }}
      />
      <div
        className="absolute -bottom-[140px] -left-[120px] w-[650px] h-[480px] opacity-25"
        style={{
          background: 'linear-gradient(135deg, #25092C 0%, #FF5C00 100%)',
          clipPath: 'polygon(25% 0%, 100% 0%, 75% 100%, 0% 100%)',
          transform: 'rotate(-14deg)',
        }}
      />
      <div
        className="absolute top-0 right-1/3 w-[8px] h-[160%] opacity-40 shadow-[0_0_15px_#FF5C00]"
        style={{
          background: 'linear-gradient(180deg, transparent, #FF5C00 25%, #FF5C00 75%, transparent)',
          transform: 'rotate(24deg)',
        }}
      />
      <div
        className="absolute top-0 right-[35%] w-[2px] h-[160%] opacity-30"
        style={{
          background: 'linear-gradient(180deg, transparent, #25092C 30%, #25092C 70%, transparent)',
          transform: 'rotate(24deg)',
        }}
      />
      <div
        className="absolute top-0 left-1/4 w-[5px] h-[160%] opacity-30 shadow-[0_0_10px_#FF5C00]"
        style={{
          background: 'linear-gradient(180deg, transparent, #FF5C00 40%, #25092C 80%, transparent)',
          transform: 'rotate(24deg)',
        }}
      />
      <div
        className="absolute inset-0 opacity-65"
        style={{
          backgroundImage: `
            repeating-linear-gradient(115deg, transparent, transparent 38px, rgba(255, 92, 0, 0.05) 38px, rgba(255, 92, 0, 0.05) 41px),
            repeating-linear-gradient(-65deg, transparent, transparent 58px, rgba(37, 9, 44, 0.035) 58px, rgba(37, 9, 44, 0.035) 60px),
            linear-gradient(rgba(0, 0, 0, 0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 0, 0, 0.02) 1px, transparent 1px)
          `,
          backgroundSize: 'auto, auto, 40px 40px, 40px 40px',
        }}
      />
      <div className="absolute top-6 left-8 text-[11px] font-mono tracking-[4px] text-[#25092C]/40 uppercase select-none font-bold">
        // FIRST STAND • GLOBAL OPEN // ARENA PROTOCOL
      </div>
      <div className="absolute bottom-6 right-8 text-[11px] font-mono tracking-[4px] text-[#FF5C00]/50 uppercase select-none font-bold">
        STAGE 01 // RIOT ESPORTS
      </div>
    </div>
  );
}

function MsiBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#07090E]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 0%, rgba(230, 25, 43, 0.35) 0%, transparent 60%),
            radial-gradient(circle at 10% 90%, rgba(255, 234, 0, 0.12) 0%, transparent 50%),
            radial-gradient(circle at 90% 90%, rgba(230, 25, 43, 0.2) 0%, transparent 50%)
          `,
        }}
      />
      <div
        className="absolute -top-[120px] left-1/2 -translate-x-1/2 w-[900px] h-[350px] opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(ellipse, #E6192B 0%, #FFEA00 45%, transparent 75%)',
        }}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[750px] rounded-full border border-[#E6192B]/15 opacity-50" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border-2 border-dashed border-[#FFEA00]/20 opacity-40 animate-[spin_60s_linear_infinite]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border border-[#E6192B]/30 opacity-60" />
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 234, 0, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(230, 25, 43, 0.08) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }}
      />
      <div className="absolute top-6 left-8 text-[11px] font-mono tracking-[4px] text-[#FFEA00]/50 uppercase select-none font-bold">
        // MID-SEASON INVITATIONAL // INTERNATIONAL PROTOCOL
      </div>
      <div className="absolute bottom-6 right-8 text-[11px] font-mono tracking-[4px] text-[#E6192B]/70 uppercase select-none font-bold">
        DEFY // RIOT ESPORTS
      </div>
    </div>
  );
}

function EwcBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0A0907]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 25%, rgba(212, 175, 55, 0.25) 0%, transparent 60%),
            radial-gradient(circle at 50% 120%, rgba(254, 240, 138, 0.12) 0%, transparent 55%)
          `,
        }}
      />
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[320px] opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(ellipse, rgba(212, 175, 55, 0.6) 0%, rgba(254, 240, 138, 0.2) 40%, transparent 70%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(circle, #D4AF37 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage: 'linear-gradient(135deg, transparent 40%, rgba(212, 175, 55, 0.15) 50%, transparent 60%)',
          backgroundSize: '200% 200%',
          animation: 'su-sweep 8s ease-in-out infinite alternate',
        }}
      />
      <div className="absolute top-6 left-8 text-[11px] font-mono tracking-[4px] text-[#D4AF37]/60 uppercase select-none font-bold">
        // ESPORTS WORLD CUP // ELITE PROTOCOL
      </div>
      <div className="absolute bottom-6 right-8 text-[11px] font-mono tracking-[4px] text-[#FEF08A]/60 uppercase select-none font-bold">
        RIYADH 2026 // CLUB CHAMPIONSHIP
      </div>
    </div>
  );
}

function WorldsBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#040814]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.3) 0%, transparent 60%),
            radial-gradient(circle at 20% 100%, rgba(29, 99, 255, 0.25) 0%, transparent 55%),
            radial-gradient(circle at 80% 100%, rgba(14, 165, 233, 0.2) 0%, transparent 55%)
          `,
        }}
      />
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[380px] opacity-45 blur-3xl"
        style={{
          background: 'radial-gradient(ellipse, rgba(56, 189, 248, 0.6) 0%, rgba(29, 99, 255, 0.3) 45%, transparent 75%)',
        }}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border border-[#38BDF8]/15 opacity-40" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-[#1D63FF]/25 opacity-50" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-dashed border-[#7DD3FC]/25 opacity-60 animate-[spin_80s_linear_infinite]" />
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(circle, #38BDF8 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <div className="absolute top-6 left-8 text-[11px] font-mono tracking-[4px] text-[#38BDF8]/60 uppercase select-none font-bold">
        // LEAGUE OF LEGENDS WORLD CHAMPIONSHIP // SUMMONER'S CALL
      </div>
      <div className="absolute bottom-6 right-8 text-[11px] font-mono tracking-[4px] text-[#7DD3FC]/70 uppercase select-none font-bold">
        THE ONE AND ONLY // WORLD FINALS
      </div>
    </div>
  );
}

export default function TournamentArenaBackground({ type }) {
  if (type === 'msi') return <MsiBackground />;
  if (type === 'ewc') return <EwcBackground />;
  if (type === 'worlds') return <WorldsBackground />;
  return <FirstStandBackground />;
}
