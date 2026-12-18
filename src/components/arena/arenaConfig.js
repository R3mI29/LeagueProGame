export function getTournamentArenaConfig(event) {
  const eventId = event?.id?.toLowerCase() || '';
  const eventName = event?.name?.toLowerCase() || '';

  if (eventId === 'worlds' || eventName.includes('world championship') || eventName.includes('worlds')) {
    return {
      type: 'worlds',
      name: event?.name || 'World Championship',
      shortName: 'WORLDS',
      logo: event?.logo || '/logo/tournament/world-championship.webp',
      badgeClass: 'border border-[#38BDF8]/60 bg-[#07132B]/90 text-[#BAE6FD] shadow-[0_0_20px_rgba(56,189,248,0.35)]',
      titleColor: 'text-transparent bg-clip-text bg-gradient-to-b from-[#FFFFFF] via-[#BAE6FD] to-[#38BDF8] drop-shadow-[0_0_25px_rgba(56,189,248,0.5)]',
      accentText: 'text-[#38BDF8] drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]',
      scoreColor: '#FFFFFF',
      scoreGlow: '0 0 25px rgba(56, 189, 248, 0.85), 0 0 60px rgba(29, 99, 255, 0.7)',
      btnPrimaryClass: 'bg-gradient-to-r from-[#1D63FF] via-[#2563EB] to-[#0EA5E9] text-white border border-[#7DD3FC]/50 shadow-[0_0_30px_rgba(29,99,255,0.65)] hover:shadow-[0_0_40px_rgba(56,189,248,0.9)] hover:brightness-110',
      btnWinnerClass: 'bg-gradient-to-r from-[#0EA5E9] via-[#38BDF8] to-[#1D63FF] text-white border border-white/40 shadow-[0_0_35px_rgba(56,189,248,0.75)] hover:brightness-110',
      skipBtnClass: 'border-[#38BDF8] text-[#E0F2FE] hover:bg-[#38BDF8]/15 hover:shadow-[0_0_15px_rgba(56,189,248,0.4)]',
      eventCardClass: 'bg-[#071024]/90 border border-[#38BDF8]/25 shadow-[0_0_20px_rgba(29,99,255,0.2)]',
      isLight: false,
    };
  }

  if (eventId === 'msi' || eventName.includes('msi') || eventName.includes('mid-season')) {
    return {
      type: 'msi',
      name: event?.name || 'Mid-Season Invitational',
      shortName: 'MSI',
      logo: event?.logo || '/logo/tournament/msi.webp',
      badgeClass: 'border border-[#E6192B]/60 bg-[#E6192B]/15 text-[#FFEA00] italic shadow-[3px_3px_0px_#E6192B]',
      titleColor: 'text-white italic tracking-wider',
      accentText: 'text-[#FFEA00]',
      scoreColor: '#FFEA00',
      scoreGlow: '0 0 25px rgba(230, 25, 43, 0.8), 0 0 40px rgba(255, 234, 0, 0.5)',
      btnPrimaryClass: 'bg-[#FFEA00] text-black italic shadow-[4px_4px_0px_#E6192B] hover:bg-[#fff033]',
      btnWinnerClass: 'bg-[#E6192B] text-white italic shadow-[4px_4px_0px_#FFEA00] hover:bg-[#ff1f33]',
      skipBtnClass: 'border-[#E6192B] text-white hover:bg-[#E6192B]/20',
      eventCardClass: 'bg-[#0A0D14]/90 border border-[#E6192B]/30',
      isLight: false,
    };
  }

  if (eventId === 'ewc' || eventName.includes('ewc') || eventName.includes('esports world cup')) {
    return {
      type: 'ewc',
      name: event?.name || 'Esports World Cup',
      shortName: 'EWC',
      logo: event?.logo || '/logo/tournament/ewc-2026-main-event.webp',
      badgeClass: 'border border-[#FDE047]/50 bg-[#0A0907]/95 text-[#FEF08A] shadow-[0_0_25px_rgba(234,179,8,0.3)]',
      titleColor: 'text-transparent bg-clip-text bg-gradient-to-b from-[#FFFFFF] via-[#FEF08A] to-[#D4AF37] drop-shadow-[0_0_20px_rgba(212,175,55,0.4)]',
      accentText: 'text-[#FDE047] drop-shadow-[0_0_10px_rgba(234,179,8,0.4)]',
      scoreColor: '#FEF08A',
      scoreGlow: '0 0 25px rgba(234, 179, 8, 0.7), 0 0 50px rgba(212, 175, 55, 0.35)',
      btnPrimaryClass: 'bg-gradient-to-r from-[#CA8A04] via-[#FDE047] to-[#CA8A04] text-black border border-[#FEF08A] shadow-[0_0_30px_rgba(234,179,8,0.5)] hover:brightness-110',
      btnWinnerClass: 'bg-gradient-to-r from-[#D4AF37] via-[#FEF08A] to-[#D4AF37] text-black border border-white shadow-[0_0_35px_rgba(253,224,71,0.7)] hover:brightness-110',
      skipBtnClass: 'border-[#D4AF37] text-[#FEF08A] hover:bg-[#D4AF37]/15',
      eventCardClass: 'bg-[#0C0B08]/90 border border-[#D4AF37]/35 shadow-[0_0_20px_rgba(212,175,55,0.15)]',
      isLight: false,
    };
  }

  return {
    type: 'first_stand',
    name: event?.name || 'First Stand',
    shortName: 'FS',
    logo: event?.logo || '/logo/tournament/first-stand.webp',
    badgeClass: 'border-2 border-[#FF5C00] bg-[#25092C] text-white shadow-[0_4px_18px_rgba(255,92,0,0.35)]',
    titleColor: 'text-[#25092C]',
    accentText: 'text-[#FF5C00] font-black',
    scoreColor: '#25092C',
    scoreGlow: '0 0 20px rgba(255, 92, 0, 0.45)',
    btnPrimaryClass: 'bg-[#FF5C00] text-white shadow-[0_6px_20px_rgba(255,92,0,0.45)] hover:bg-[#ff6d1a]',
    btnWinnerClass: 'bg-[#25092C] text-white shadow-[0_6px_20px_rgba(37,9,44,0.4)] hover:bg-[#380e42]',
    skipBtnClass: 'border-[#FF5C00] text-[#25092C] hover:bg-[#FF5C00] hover:text-white',
    eventCardClass: 'bg-white/90 shadow-md border border-[#FF5C00]/30',
    isLight: true,
  };
}
