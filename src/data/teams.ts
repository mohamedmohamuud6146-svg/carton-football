import type { PlayingStyle, PlayerProfile, Position, Rarity, TeamKit } from '../types/game';

export type LeagueGroup =
  | 'LA_LIGA'
  | 'PREMIER_LEAGUE'
  | 'SERIE_A'
  | 'BUNDESLIGA'
  | 'LIGUE_1'
  | 'ARAB_AFRICA'
  | 'SAUDI_PRO'
  | 'AMERICAS'
  | 'EUROPE_REST'
  | 'NATIONAL';

export interface RealTeam {
  id: string;
  name: string;
  nameAr: string;
  shortName: string;
  league: LeagueGroup;
  country: string;
  ovr: number;
  primary: string;
  secondary: string;
  shorts: string;
  socks: string;
  gkPrimary: string;
  gkSecondary: string;
  accent: string;
  stars: string[];
}

export const LEAGUE_LABELS: Record<LeagueGroup, { en: string; ar: string }> = {
  LA_LIGA: { en: 'La Liga', ar: 'الدوري الإسباني' },
  PREMIER_LEAGUE: { en: 'Premier League', ar: 'الدوري الإنجليزي' },
  SERIE_A: { en: 'Serie A', ar: 'الدوري الإيطالي' },
  BUNDESLIGA: { en: 'Bundesliga', ar: 'الدوري الألماني' },
  LIGUE_1: { en: 'Ligue 1', ar: 'الدوري الفرنسي' },
  ARAB_AFRICA: { en: 'Egypt & Africa', ar: 'الأندية المصرية والعربية' },
  SAUDI_PRO: { en: 'Saudi Pro League', ar: 'دوري روشن السعودي' },
  AMERICAS: { en: 'Americas', ar: 'الأمريكتين' },
  EUROPE_REST: { en: 'Europe Clubs', ar: 'أندية أوروبا' },
  NATIONAL: { en: 'National Teams', ar: 'المنتخبات الوطنية' },
};

/** 112 authentic real-world clubs & national teams with real kit palettes & star players */
export const REAL_TEAMS: RealTeam[] = [
  // 1. La Liga (12)
  { id: 'team_real_madrid', name: 'Real Madrid', nameAr: 'ريال مدريد', shortName: 'RMA', league: 'LA_LIGA', country: 'ESP', ovr: 90, primary: '#f1f5f9', secondary: '#d4af37', shorts: '#e2e8f0', socks: '#f8fafc', gkPrimary: '#065f46', gkSecondary: '#a7f3d0', accent: '#f59e0b', stars: ['Mbappé', 'Vinícius Jr', 'Bellingham', 'Valverde'] },
  { id: 'team_barcelona', name: 'FC Barcelona', nameAr: 'برشلونة', shortName: 'BAR', league: 'LA_LIGA', country: 'ESP', ovr: 88, primary: '#1e3a8a', secondary: '#a50044', shorts: '#1e3a8a', socks: '#a50044', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#facc15', stars: ['Lamine Yamal', 'Pedri', 'Lewandowski', 'Raphinha'] },
  { id: 'team_atletico', name: 'Atlético Madrid', nameAr: 'أتلتيكو مدريد', shortName: 'ATM', league: 'LA_LIGA', country: 'ESP', ovr: 85, primary: '#b91c1c', secondary: '#f8fafc', shorts: '#1e3a8a', socks: '#b91c1c', gkPrimary: '#d97706', gkSecondary: '#fef3c7', accent: '#ef4444', stars: ['Griezmann', 'Julián Álvarez', 'Oblak', 'De Paul'] },
  { id: 'team_sevilla', name: 'Sevilla FC', nameAr: 'إشبيلية', shortName: 'SEV', league: 'LA_LIGA', country: 'ESP', ovr: 79, primary: '#f8fafc', secondary: '#dc2626', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#0284c7', gkSecondary: '#bae6fd', accent: '#ef4444', stars: ['Lukebakio', 'Saúl', 'Suso'] },
  { id: 'team_real_sociedad', name: 'Real Sociedad', nameAr: 'ريال سوسيداد', shortName: 'RSO', league: 'LA_LIGA', country: 'ESP', ovr: 81, primary: '#0284c7', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#0284c7', gkPrimary: '#f59e0b', gkSecondary: '#fef3c7', accent: '#38bdf8', stars: ['Kubo', 'Oyarzabal', 'Zubimendi'] },
  { id: 'team_athletic', name: 'Athletic Club', nameAr: 'أتلتيك بيلباو', shortName: 'ATH', league: 'LA_LIGA', country: 'ESP', ovr: 82, primary: '#dc2626', secondary: '#f8fafc', shorts: '#111827', socks: '#111827', gkPrimary: '#0f766e', gkSecondary: '#99f6e4', accent: '#ef4444', stars: ['Nico Williams', 'Iñaki Williams', 'Sancet'] },
  { id: 'team_villarreal', name: 'Villarreal CF', nameAr: 'فياريال', shortName: 'VIL', league: 'LA_LIGA', country: 'ESP', ovr: 80, primary: '#eab308', secondary: '#1e3a8a', shorts: '#eab308', socks: '#eab308', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#facc15', stars: ['Baena', 'Gerard Moreno', 'Parejo'] },
  { id: 'team_betis', name: 'Real Betis', nameAr: 'ريال بيتيس', shortName: 'BET', league: 'LA_LIGA', country: 'ESP', ovr: 80, primary: '#16a34a', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#16a34a', gkPrimary: '#0f172a', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Isco', 'Lo Celso', 'Fornals'] },
  { id: 'team_valencia', name: 'Valencia CF', nameAr: 'فالنسيا', shortName: 'VAL', league: 'LA_LIGA', country: 'ESP', ovr: 78, primary: '#f8fafc', secondary: '#111827', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#7c3aed', gkSecondary: '#ddd6fe', accent: '#f97316', stars: ['Mamardashvili', 'Gayà', 'Hugo Duro'] },
  { id: 'team_girona', name: 'Girona FC', nameAr: 'جيرونا', shortName: 'GIR', league: 'LA_LIGA', country: 'ESP', ovr: 80, primary: '#e11d48', secondary: '#f8fafc', shorts: '#1e3a8a', socks: '#1e3a8a', gkPrimary: '#0ea5e9', gkSecondary: '#e0f2fe', accent: '#fb7185', stars: ['Tsygankov', 'Miguel', 'Stuani'] },
  { id: 'team_celta', name: 'Celta Vigo', nameAr: 'سيلتا فيغو', shortName: 'CEL', league: 'LA_LIGA', country: 'ESP', ovr: 77, primary: '#38bdf8', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#38bdf8', gkPrimary: '#111827', gkSecondary: '#4ade80', accent: '#0ea5e9', stars: ['Iago Aspas', 'Mingueza', 'Swedberg'] },
  { id: 'team_osasuna', name: 'CA Osasuna', nameAr: 'أوساسونا', shortName: 'OSA', league: 'LA_LIGA', country: 'ESP', ovr: 77, primary: '#991b1b', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#111827', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#dc2626', stars: ['Budimir', 'Aimar Oroz', 'Moncayola'] },

  // 2. Premier League (14)
  { id: 'team_man_city', name: 'Manchester City', nameAr: 'مانشستر سيتي', shortName: 'MCI', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 90, primary: '#38bdf8', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#38bdf8', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#0284c7', stars: ['Haaland', 'De Bruyne', 'Rodri', 'Foden'] },
  { id: 'team_liverpool', name: 'Liverpool FC', nameAr: 'ليفربول', shortName: 'LIV', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 89, primary: '#b91c1c', secondary: '#facc15', shorts: '#b91c1c', socks: '#b91c1c', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#ef4444', stars: ['Mohamed Salah', 'Van Dijk', 'Mac Allister', 'Alisson'] },
  { id: 'team_arsenal', name: 'Arsenal FC', nameAr: 'آرسنال', shortName: 'ARS', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 88, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#ef4444', stars: ['Saka', 'Ødegaard', 'Rice', 'Saliba'] },
  { id: 'team_chelsea', name: 'Chelsea FC', nameAr: 'تشيلسي', shortName: 'CHE', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 84, primary: '#1d4ed8', secondary: '#f8fafc', shorts: '#1d4ed8', socks: '#f8fafc', gkPrimary: '#f59e0b', gkSecondary: '#111827', accent: '#3b82f6', stars: ['Cole Palmer', 'Enzo', 'Caicedo', 'Jackson'] },
  { id: 'team_man_utd', name: 'Manchester United', nameAr: 'مانشستر يونايتد', shortName: 'MUN', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 83, primary: '#991b1b', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#16a34a', gkSecondary: '#fef08a', accent: '#ef4444', stars: ['Bruno Fernandes', 'Rashford', 'Mainoo', 'Onana'] },
  { id: 'team_tottenham', name: 'Tottenham Hotspur', nameAr: 'توتنهام', shortName: 'TOT', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 83, primary: '#f8fafc', secondary: '#0f172a', shorts: '#0f172a', socks: '#f8fafc', gkPrimary: '#0891b2', gkSecondary: '#cffafe', accent: '#38bdf8', stars: ['Son Heung-min', 'Maddison', 'Romero'] },
  { id: 'team_aston_villa', name: 'Aston Villa', nameAr: 'أستون فيلا', shortName: 'AVL', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 82, primary: '#701a37', secondary: '#67e8f9', shorts: '#f8fafc', socks: '#67e8f9', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#38bdf8', stars: ['Watkins', 'Dibu Martínez', 'Rogers'] },
  { id: 'team_newcastle', name: 'Newcastle United', nameAr: 'نيوكاسل يونايتد', shortName: 'NEW', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 82, primary: '#111827', secondary: '#f8fafc', shorts: '#111827', socks: '#111827', gkPrimary: '#10b981', gkSecondary: '#064e3b', accent: '#94a3b8', stars: ['Isak', 'Bruno Guimarães', 'Gordon'] },
  { id: 'team_west_ham', name: 'West Ham United', nameAr: 'وست هام', shortName: 'WHU', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 79, primary: '#7f1d1d', secondary: '#38bdf8', shorts: '#f8fafc', socks: '#7f1d1d', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#38bdf8', stars: ['Bowen', 'Paquetá', 'Kudus'] },
  { id: 'team_brighton', name: 'Brighton', nameAr: 'برايتون', shortName: 'BHA', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 79, primary: '#2563eb', secondary: '#f8fafc', shorts: '#2563eb', socks: '#f8fafc', gkPrimary: '#dc2626', gkSecondary: '#fecaca', accent: '#60a5fa', stars: ['Mitoma', 'João Pedro', 'Dunk'] },
  { id: 'team_wolves', name: 'Wolves', nameAr: 'وولفرهامبتون', shortName: 'WOL', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 77, primary: '#d97706', secondary: '#111827', shorts: '#111827', socks: '#d97706', gkPrimary: '#0f766e', gkSecondary: '#99f6e4', accent: '#f59e0b', stars: ['Cunha', 'Lemina', 'Aït-Nouri'] },
  { id: 'team_everton', name: 'Everton', nameAr: 'إيفرتون', shortName: 'EVE', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 77, primary: '#1e40af', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#3b82f6', stars: ['Pickford', 'Branthwaite', 'Calvert-Lewin'] },
  { id: 'team_nottingham', name: 'Nottingham Forest', nameAr: 'نوتنغهام فورست', shortName: 'NFO', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 78, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#ef4444', stars: ['Gibbs-White', 'Wood', 'Elanga'] },
  { id: 'team_leicester', name: 'Leicester City', nameAr: 'ليستر سيتي', shortName: 'LEI', league: 'PREMIER_LEAGUE', country: 'ENG', ovr: 76, primary: '#1d4ed8', secondary: '#facc15', shorts: '#f8fafc', socks: '#1d4ed8', gkPrimary: '#111827', gkSecondary: '#f43f5e', accent: '#eab308', stars: ['Vardy', 'Ndidi', 'Winks'] },

  // 3. Serie A (12)
  { id: 'team_inter', name: 'Inter Milan', nameAr: 'إنتر ميلان', shortName: 'INT', league: 'SERIE_A', country: 'ITA', ovr: 88, primary: '#1d4ed8', secondary: '#0f172a', shorts: '#0f172a', socks: '#0f172a', gkPrimary: '#f59e0b', gkSecondary: '#111827', accent: '#3b82f6', stars: ['Lautaro', 'Barella', 'Thuram', 'Çalhanoğlu'] },
  { id: 'team_ac_milan', name: 'AC Milan', nameAr: 'إي سي ميلان', shortName: 'ACM', league: 'SERIE_A', country: 'ITA', ovr: 85, primary: '#dc2626', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#ef4444', stars: ['Rafael Leão', 'Theo Hernández', 'Pulisic'] },
  { id: 'team_juventus', name: 'Juventus', nameAr: 'يوفنتوس', shortName: 'JUV', league: 'SERIE_A', country: 'ITA', ovr: 85, primary: '#f8fafc', secondary: '#111827', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#0891b2', gkSecondary: '#cffafe', accent: '#94a3b8', stars: ['Vlahović', 'Yıldız', 'Bremer', 'Koopmeiners'] },
  { id: 'team_napoli', name: 'SSC Napoli', nameAr: 'نابولي', shortName: 'NAP', league: 'SERIE_A', country: 'ITA', ovr: 84, primary: '#0ea5e9', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#0ea5e9', gkPrimary: '#dc2626', gkSecondary: '#fecaca', accent: '#38bdf8', stars: ['Kvaratskhelia', 'Lukaku', 'McTominay'] },
  { id: 'team_roma', name: 'AS Roma', nameAr: 'روما', shortName: 'ROM', league: 'SERIE_A', country: 'ITA', ovr: 82, primary: '#881337', secondary: '#f59e0b', shorts: '#881337', socks: '#881337', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#fbbf24', stars: ['Dybala', 'Dovbyk', 'Pellegrini'] },
  { id: 'team_lazio', name: 'SS Lazio', nameAr: 'لاتسيو', shortName: 'LAZ', league: 'SERIE_A', country: 'ITA', ovr: 81, primary: '#7dd3fc', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#7dd3fc', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#38bdf8', stars: ['Zaccagni', 'Guendouzi', 'Castellanos'] },
  { id: 'team_atalanta', name: 'Atalanta BC', nameAr: 'أتالانتا', shortName: 'ATA', league: 'SERIE_A', country: 'ITA', ovr: 83, primary: '#1e3a8a', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#3b82f6', stars: ['Lookman', 'Retegui', 'De Ketelaere'] },
  { id: 'team_fiorentina', name: 'Fiorentina', nameAr: 'فيورنتينا', shortName: 'FIO', league: 'SERIE_A', country: 'ITA', ovr: 80, primary: '#6d28d9', secondary: '#f8fafc', shorts: '#6d28d9', socks: '#6d28d9', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#a78bfa', stars: ['De Gea', 'Moise Kean', 'Guðmundsson'] },
  { id: 'team_bologna', name: 'Bologna FC', nameAr: 'بولونيا', shortName: 'BOL', league: 'SERIE_A', country: 'ITA', ovr: 79, primary: '#1e3a8a', secondary: '#991b1b', shorts: '#f8fafc', socks: '#1e3a8a', gkPrimary: '#16a34a', gkSecondary: '#fef08a', accent: '#dc2626', stars: ['Orsolini', 'Ferguson', 'Castro'] },
  { id: 'team_torino', name: 'Torino FC', nameAr: 'تورينو', shortName: 'TOR', league: 'SERIE_A', country: 'ITA', ovr: 78, primary: '#7f1d1d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#0891b2', gkSecondary: '#e0f2fe', accent: '#b91c1c', stars: ['Zapata', 'Ricci', 'Vlašić'] },
  { id: 'team_como', name: 'Como 1907', nameAr: 'كومو', shortName: 'COM', league: 'SERIE_A', country: 'ITA', ovr: 75, primary: '#1d4ed8', secondary: '#f8fafc', shorts: '#1d4ed8', socks: '#1d4ed8', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#60a5fa', stars: ['Nico Paz', 'Cutrone', 'Sergi Roberto'] },
  { id: 'team_udinese', name: 'Udinese', nameAr: 'أودينيزي', shortName: 'UDI', league: 'SERIE_A', country: 'ITA', ovr: 76, primary: '#f8fafc', secondary: '#111827', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#64748b', stars: ['Thauvin', 'Lucca', 'Bijol'] },

  // 4. Bundesliga (10)
  { id: 'team_bayern', name: 'Bayern Munich', nameAr: 'بايرن ميونخ', shortName: 'BAY', league: 'BUNDESLIGA', country: 'GER', ovr: 89, primary: '#dc2626', secondary: '#f8fafc', shorts: '#dc2626', socks: '#dc2626', gkPrimary: '#0f172a', gkSecondary: '#38bdf8', accent: '#ef4444', stars: ['Harry Kane', 'Musiala', 'Davies', 'Neuer'] },
  { id: 'team_leverkusen', name: 'Bayer Leverkusen', nameAr: 'باير ليفركوزن', shortName: 'LEV', league: 'BUNDESLIGA', country: 'GER', ovr: 87, primary: '#111827', secondary: '#dc2626', shorts: '#111827', socks: '#111827', gkPrimary: '#0284c7', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Wirtz', 'Grimaldo', 'Xhaka', 'Frimpong'] },
  { id: 'team_dortmund', name: 'Borussia Dortmund', nameAr: 'بوروسيا دورتموند', shortName: 'BVB', league: 'BUNDESLIGA', country: 'GER', ovr: 84, primary: '#facc15', secondary: '#111827', shorts: '#111827', socks: '#facc15', gkPrimary: '#0ea5e9', gkSecondary: '#111827', accent: '#eab308', stars: ['Guirassy', 'Brandt', 'Adeyemi', 'Kobel'] },
  { id: 'team_leipzig', name: 'RB Leipzig', nameAr: 'لايبزيغ', shortName: 'RBL', league: 'BUNDESLIGA', country: 'GER', ovr: 83, primary: '#f8fafc', secondary: '#dc2626', shorts: '#dc2626', socks: '#f8fafc', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#ef4444', stars: ['Xavi Simons', 'Openda', 'Šeško'] },
  { id: 'team_frankfurt', name: 'Eintracht Frankfurt', nameAr: 'آينتراخت فرانكفورت', shortName: 'SGE', league: 'BUNDESLIGA', country: 'GER', ovr: 81, primary: '#111827', secondary: '#dc2626', shorts: '#111827', socks: '#111827', gkPrimary: '#0ea5e9', gkSecondary: '#bae6fd', accent: '#ef4444', stars: ['Omar Marmoush', 'Ekitiké', 'Trapp'] },
  { id: 'team_stuttgart', name: 'VfB Stuttgart', nameAr: 'شتوتغارت', shortName: 'VFB', league: 'BUNDESLIGA', country: 'GER', ovr: 81, primary: '#f8fafc', secondary: '#dc2626', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#ef4444', stars: ['Undav', 'Stiller', 'Millot'] },
  { id: 'team_wolfsburg', name: 'VfL Wolfsburg', nameAr: 'فولفسبورغ', shortName: 'WOB', league: 'BUNDESLIGA', country: 'GER', ovr: 78, primary: '#16a34a', secondary: '#f8fafc', shorts: '#16a34a', socks: '#16a34a', gkPrimary: '#0f172a', gkSecondary: '#facc15', accent: '#4ade80', stars: ['Wind', 'Arnold', 'Amoura'] },
  { id: 'team_gladbach', name: 'B. Mönchengladbach', nameAr: 'مونشنغلادباخ', shortName: 'BMG', league: 'BUNDESLIGA', country: 'GER', ovr: 77, primary: '#f8fafc', secondary: '#111827', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#2563eb', gkSecondary: '#dbeafe', accent: '#22c55e', stars: ['Kleindienst', 'Stöger', 'Itakura'] },
  { id: 'team_werder', name: 'Werder Bremen', nameAr: 'فيردر بريمن', shortName: 'SVW', league: 'BUNDESLIGA', country: 'GER', ovr: 77, primary: '#15803d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#f59e0b', gkSecondary: '#111827', accent: '#22c55e', stars: ['Ducksch', 'Weiser', 'Schmid'] },
  { id: 'team_freiburg', name: 'SC Freiburg', nameAr: 'فرايبورغ', shortName: 'SCF', league: 'BUNDESLIGA', country: 'GER', ovr: 78, primary: '#dc2626', secondary: '#111827', shorts: '#111827', socks: '#dc2626', gkPrimary: '#0284c7', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Grifo', 'Doan', 'Ginter'] },

  // 5. Ligue 1 (8)
  { id: 'team_psg', name: 'Paris Saint-Germain', nameAr: 'باريس سان جيرمان', shortName: 'PSG', league: 'LIGUE_1', country: 'FRA', ovr: 87, primary: '#0f1d45', secondary: '#dc2626', shorts: '#0f1d45', socks: '#0f1d45', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#ef4444', stars: ['Dembélé', 'Hakimi', 'Vitinha', 'Barcola'] },
  { id: 'team_monaco', name: 'AS Monaco', nameAr: 'موناكو', shortName: 'ASM', league: 'LIGUE_1', country: 'FRA', ovr: 82, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#ef4444', stars: ['Golovin', 'Zakaria', 'Ben Seghir'] },
  { id: 'team_marseille', name: 'Olympique Marseille', nameAr: 'أولمبيك مارسيليا', shortName: 'OM', league: 'LIGUE_1', country: 'FRA', ovr: 81, primary: '#f8fafc', secondary: '#0ea5e9', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#38bdf8', stars: ['Greenwood', 'Rabiot', 'Højbjerg'] },
  { id: 'team_lyon', name: 'Olympique Lyonnais', nameAr: 'ليون', shortName: 'OL', league: 'LIGUE_1', country: 'FRA', ovr: 80, primary: '#f8fafc', secondary: '#1d4ed8', shorts: '#f8fafc', socks: '#1d4ed8', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#dc2626', stars: ['Lacazette', 'Cherki', 'Tolisso'] },
  { id: 'team_lille', name: 'LOSC Lille', nameAr: 'ليل', shortName: 'LOS', league: 'LIGUE_1', country: 'FRA', ovr: 80, primary: '#b91c1c', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#b91c1c', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#ef4444', stars: ['Jonathan David', 'Zhegrova', 'Chevalier'] },
  { id: 'team_nice', name: 'OGC Nice', nameAr: 'نيس', shortName: 'NIC', league: 'LIGUE_1', country: 'FRA', ovr: 78, primary: '#dc2626', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#0891b2', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Mohamed Abdelmonem', 'Guessand', 'Bulka'] },
  { id: 'team_lens', name: 'RC Lens', nameAr: 'لانس', shortName: 'RCL', league: 'LIGUE_1', country: 'FRA', ovr: 78, primary: '#facc15', secondary: '#dc2626', shorts: '#111827', socks: '#dc2626', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#eab308', stars: ['Samba', 'Danso', 'Frankowski'] },
  { id: 'team_rennes', name: 'Stade Rennais', nameAr: 'رين', shortName: 'REN', league: 'LIGUE_1', country: 'FRA', ovr: 77, primary: '#b91c1c', secondary: '#111827', shorts: '#111827', socks: '#b91c1c', gkPrimary: '#0284c7', gkSecondary: '#bae6fd', accent: '#ef4444', stars: ['Gouiri', 'Kalimuendo', 'Blas'] },

  // 6. Egypt, Arab & African Giants (14)
  { id: 'team_al_ahly', name: 'Al Ahly SC', nameAr: 'الأهلي المصري', shortName: 'AHL', league: 'ARAB_AFRICA', country: 'EGY', ovr: 84, primary: '#dc2626', secondary: '#d4af37', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#facc15', stars: ['El-Shenawy', 'Emam Ashour', 'Wessam Abou Ali', 'Afsha'] },
  { id: 'team_zamalek', name: 'Zamalek SC', nameAr: 'الزمالك', shortName: 'ZAM', league: 'ARAB_AFRICA', country: 'EGY', ovr: 81, primary: '#f8fafc', secondary: '#dc2626', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#0f172a', gkSecondary: '#22c55e', accent: '#ef4444', stars: ['Zizo', 'Shikabala', 'Abdallah El-Said'] },
  { id: 'team_pyramids', name: 'Pyramids FC', nameAr: 'بيراميدز', shortName: 'PYR', league: 'ARAB_AFRICA', country: 'EGY', ovr: 80, primary: '#1e3a8a', secondary: '#38bdf8', shorts: '#1e3a8a', socks: '#1e3a8a', gkPrimary: '#f59e0b', gkSecondary: '#111827', accent: '#38bdf8', stars: ['Ramadan Sobhi', 'Mayele', 'Ibrahim Adel'] },
  { id: 'team_al_masry', name: 'Al Masry SC', nameAr: 'المصري البورسعيدي', shortName: 'MAS', league: 'ARAB_AFRICA', country: 'EGY', ovr: 76, primary: '#15803d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Salah Mohsen', 'Mido Gaber'] },
  { id: 'team_wydad', name: 'Wydad AC', nameAr: 'الوداد البيضاوي', shortName: 'WAC', league: 'ARAB_AFRICA', country: 'MAR', ovr: 78, primary: '#b91c1c', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#b91c1c', gkPrimary: '#111827', gkSecondary: '#4ade80', accent: '#ef4444', stars: ['Jabrane', 'El Moutaraji'] },
  { id: 'team_raja', name: 'Raja CA', nameAr: 'الرجاء البيضاوي', shortName: 'RCA', league: 'ARAB_AFRICA', country: 'MAR', ovr: 78, primary: '#15803d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#22c55e', stars: ['Zniti', 'Boulacsout', 'Ennafati'] },
  { id: 'team_esperance', name: 'Espérance Tunis', nameAr: 'الترجي التونسي', shortName: 'EST', league: 'ARAB_AFRICA', country: 'TUN', ovr: 78, primary: '#facc15', secondary: '#dc2626', shorts: '#111827', socks: '#dc2626', gkPrimary: '#0ea5e9', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Ben Hmida', 'Belaïli', 'Meriah'] },
  { id: 'team_sundowns', name: 'Mamelodi Sundowns', nameAr: 'صن داونز', shortName: 'MSD', league: 'ARAB_AFRICA', country: 'RSA', ovr: 79, primary: '#facc15', secondary: '#15803d', shorts: '#1d4ed8', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Ronwen Williams', 'Zwane', 'Ribeiro'] },
  { id: 'team_cr_belouizdad', name: 'CR Belouizdad', nameAr: 'شباب بلوزداد', shortName: 'CRB', league: 'ARAB_AFRICA', country: 'ALG', ovr: 75, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#0284c7', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Meziane', 'Keddad'] },
  { id: 'team_mca', name: 'MC Alger', nameAr: 'مولودية الجزائر', shortName: 'MCA', league: 'ARAB_AFRICA', country: 'ALG', ovr: 75, primary: '#16a34a', secondary: '#dc2626', shorts: '#f8fafc', socks: '#16a34a', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Delort', 'Bouras'] },
  { id: 'team_al_ain', name: 'Al Ain FC', nameAr: 'العين الإماراتي', shortName: 'AIN', league: 'ARAB_AFRICA', country: 'UAE', ovr: 80, primary: '#6d28d9', secondary: '#d4af37', shorts: '#f8fafc', socks: '#6d28d9', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#a78bfa', stars: ['Soufiane Rahimi', 'Kaku', 'Laba'] },
  { id: 'team_al_sadd', name: 'Al Sadd SC', nameAr: 'السد القطري', shortName: 'SAD', league: 'ARAB_AFRICA', country: 'QAT', ovr: 79, primary: '#f8fafc', secondary: '#111827', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#94a3b8', stars: ['Akram Afif', 'Al-Haydos', 'Barsham'] },
  { id: 'team_shabab_ahli', name: 'Shabab Al Ahli', nameAr: 'شباب الأهلي', shortName: 'SHA', league: 'ARAB_AFRICA', country: 'UAE', ovr: 77, primary: '#b91c1c', secondary: '#15803d', shorts: '#f8fafc', socks: '#b91c1c', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#ef4444', stars: ['Azmoun', 'Cartabia'] },
  { id: 'team_al_duhail', name: 'Al Duhail SC', nameAr: 'الدحيل القطري', shortName: 'DUH', league: 'ARAB_AFRICA', country: 'QAT', ovr: 78, primary: '#991b1b', secondary: '#64748b', shorts: '#991b1b', socks: '#111827', gkPrimary: '#0ea5e9', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Olunga', 'Luis Alberto', 'Edmílson'] },

  // 7. Saudi Pro League (8)
  { id: 'team_al_hilal', name: 'Al Hilal SFC', nameAr: 'الهلال السعودي', shortName: 'HIL', league: 'SAUDI_PRO', country: 'KSA', ovr: 86, primary: '#1d4ed8', secondary: '#f8fafc', shorts: '#1d4ed8', socks: '#1d4ed8', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#38bdf8', stars: ['Neymar', 'Salem Al-Dawsari', 'Mitrović', 'Bono'] },
  { id: 'team_al_nassr', name: 'Al Nassr FC', nameAr: 'النصر السعودي', shortName: 'NSR', league: 'SAUDI_PRO', country: 'KSA', ovr: 85, primary: '#facc15', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#facc15', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#eab308', stars: ['Cristiano Ronaldo', 'Mané', 'Brozović', 'Laporte'] },
  { id: 'team_al_ittihad', name: 'Al Ittihad', nameAr: 'الاتحاد السعودي', shortName: 'ITT', league: 'SAUDI_PRO', country: 'KSA', ovr: 84, primary: '#facc15', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#0284c7', gkSecondary: '#e0f2fe', accent: '#f59e0b', stars: ['Benzema', 'Kanté', 'Diaby', 'Fabinho'] },
  { id: 'team_al_ahli_ksa', name: 'Al Ahli Saudi', nameAr: 'الأهلي السعودي', shortName: 'AHK', league: 'SAUDI_PRO', country: 'KSA', ovr: 83, primary: '#15803d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Mahrez', 'Firmino', 'Ivan Toney', 'Kessié'] },
  { id: 'team_al_qadsiah', name: 'Al Qadsiah', nameAr: 'القادسية السعودي', shortName: 'QAD', league: 'SAUDI_PRO', country: 'KSA', ovr: 79, primary: '#dc2626', secondary: '#facc15', shorts: '#dc2626', socks: '#facc15', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#ef4444', stars: ['Aubameyang', 'Nacho', 'Casteels'] },
  { id: 'team_al_shabab', name: 'Al Shabab FC', nameAr: 'الشباب السعودي', shortName: 'SHB', league: 'SAUDI_PRO', country: 'KSA', ovr: 78, primary: '#f8fafc', secondary: '#111827', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#94a3b8', stars: ['Carrasco', 'Hamdallah', 'Bonaventura'] },
  { id: 'team_al_ettifaq', name: 'Al Ettifaq', nameAr: 'الاتفاق السعودي', shortName: 'ETT', league: 'SAUDI_PRO', country: 'KSA', ovr: 76, primary: '#15803d', secondary: '#dc2626', shorts: '#15803d', socks: '#111827', gkPrimary: '#0284c7', gkSecondary: '#bae6fd', accent: '#22c55e', stars: ['Wijnaldum', 'Dembélé', 'Fofana'] },
  { id: 'team_al_taawoun', name: 'Al Taawoun', nameAr: 'التعاون السعودي', shortName: 'TAA', league: 'SAUDI_PRO', country: 'KSA', ovr: 75, primary: '#eab308', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#eab308', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#facc15', stars: ['João Pedro', 'Barrow', 'Mailson'] },

  // 8. Americas (10)
  { id: 'team_inter_miami', name: 'Inter Miami CF', nameAr: 'إنتر ميامي', shortName: 'MIA', league: 'AMERICAS', country: 'USA', ovr: 82, primary: '#f472b6', secondary: '#111827', shorts: '#111827', socks: '#f472b6', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#ec4899', stars: ['Lionel Messi', 'Suárez', 'Busquets', 'Jordi Alba'] },
  { id: 'team_flamengo', name: 'CR Flamengo', nameAr: 'فلامنغو', shortName: 'FLA', league: 'AMERICAS', country: 'BRA', ovr: 82, primary: '#dc2626', secondary: '#111827', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#0284c7', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Pedro', 'Gerson', 'De Arrascaeta'] },
  { id: 'team_palmeiras', name: 'SE Palmeiras', nameAr: 'بالميراس', shortName: 'PAL', league: 'AMERICAS', country: 'BRA', ovr: 82, primary: '#15803d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Estêvão', 'Raphael Veiga', 'Weverton'] },
  { id: 'team_corinthians', name: 'Corinthians', nameAr: 'كورينثيانز', shortName: 'COR', league: 'AMERICAS', country: 'BRA', ovr: 79, primary: '#f8fafc', secondary: '#111827', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#64748b', stars: ['Memphis Depay', 'Yuri Alberto', 'Garro'] },
  { id: 'team_sao_paulo', name: 'São Paulo FC', nameAr: 'ساو باولو', shortName: 'SAO', league: 'AMERICAS', country: 'BRA', ovr: 79, primary: '#f8fafc', secondary: '#dc2626', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#ef4444', accent: '#ef4444', stars: ['Lucas Moura', 'Calleri', 'Luciano'] },
  { id: 'team_botafogo', name: 'Botafogo', nameAr: 'بوتافوغو', shortName: 'BOT', league: 'AMERICAS', country: 'BRA', ovr: 80, primary: '#111827', secondary: '#f8fafc', shorts: '#111827', socks: '#111827', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#94a3b8', stars: ['Luiz Henrique', 'Igor Jesus', 'Almada'] },
  { id: 'team_river', name: 'River Plate', nameAr: 'ريفر بليت', shortName: 'RIV', league: 'AMERICAS', country: 'ARG', ovr: 81, primary: '#f8fafc', secondary: '#dc2626', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#ef4444', stars: ['Armani', 'Acuña', 'Borja', 'Echeverri'] },
  { id: 'team_boca', name: 'Boca Juniors', nameAr: 'بوكا جونيورز', shortName: 'BOC', league: 'AMERICAS', country: 'ARG', ovr: 80, primary: '#1e3a8a', secondary: '#facc15', shorts: '#1e3a8a', socks: '#facc15', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#eab308', stars: ['Cavani', 'Merentiel', 'Advíncula'] },
  { id: 'team_lafc', name: 'Los Angeles FC', nameAr: 'لوس أنجلوس', shortName: 'LAF', league: 'AMERICAS', country: 'USA', ovr: 78, primary: '#111827', secondary: '#d4af37', shorts: '#111827', socks: '#111827', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#eab308', stars: ['Lloris', 'Giroud', 'Bouanga'] },
  { id: 'team_club_america', name: 'Club América', nameAr: 'كلوب أمريكا', shortName: 'AME', league: 'AMERICAS', country: 'MEX', ovr: 79, primary: '#facc15', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#facc15', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#eab308', stars: ['Henry Martín', 'Zendejas', 'Valdés'] },

  // 9. Rest of Europe (14)
  { id: 'team_benfica', name: 'SL Benfica', nameAr: 'بنفيكا', shortName: 'BEN', league: 'EUROPE_REST', country: 'POR', ovr: 83, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#111827', gkSecondary: '#4ade80', accent: '#ef4444', stars: ['Di María', 'Otamendi', 'Kökçü'] },
  { id: 'team_porto', name: 'FC Porto', nameAr: 'بورتو', shortName: 'POR', league: 'EUROPE_REST', country: 'POR', ovr: 82, primary: '#1d4ed8', secondary: '#f8fafc', shorts: '#1d4ed8', socks: '#f8fafc', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#3b82f6', stars: ['Diogo Costa', 'Galeno', 'Samu'] },
  { id: 'team_sporting', name: 'Sporting CP', nameAr: 'سبورتنغ لشبونة', shortName: 'SCP', league: 'EUROPE_REST', country: 'POR', ovr: 84, primary: '#15803d', secondary: '#f8fafc', shorts: '#111827', socks: '#15803d', gkPrimary: '#0f172a', gkSecondary: '#38bdf8', accent: '#22c55e', stars: ['Gyökeres', 'Hjulmand', 'Trincão'] },
  { id: 'team_ajax', name: 'AFC Ajax', nameAr: 'أياكس أمستردام', shortName: 'AJX', league: 'EUROPE_REST', country: 'NED', ovr: 80, primary: '#f8fafc', secondary: '#dc2626', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#ef4444', stars: ['Henderson', 'Brobbey', 'Berghuis'] },
  { id: 'team_psv', name: 'PSV Eindhoven', nameAr: 'آيندهوفن', shortName: 'PSV', league: 'EUROPE_REST', country: 'NED', ovr: 81, primary: '#dc2626', secondary: '#f8fafc', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#ef4444', stars: ['Luuk de Jong', 'Bakayoko', 'Veerman'] },
  { id: 'team_feyenoord', name: 'Feyenoord', nameAr: 'فينورد', shortName: 'FEY', league: 'EUROPE_REST', country: 'NED', ovr: 79, primary: '#dc2626', secondary: '#f8fafc', shorts: '#111827', socks: '#111827', gkPrimary: '#0284c7', gkSecondary: '#bae6fd', accent: '#ef4444', stars: ['Giménez', 'Hancko', 'Timber'] },
  { id: 'team_galatasaray', name: 'Galatasaray', nameAr: 'غلطة سراي', shortName: 'GAL', league: 'EUROPE_REST', country: 'TUR', ovr: 82, primary: '#b91c1c', secondary: '#facc15', shorts: '#f8fafc', socks: '#b91c1c', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#eab308', stars: ['Osimhen', 'Icardi', 'Mertens', 'Torreira'] },
  { id: 'team_fenerbahce', name: 'Fenerbahçe', nameAr: 'فنربخشة', shortName: 'FEN', league: 'EUROPE_REST', country: 'TUR', ovr: 81, primary: '#1e3a8a', secondary: '#facc15', shorts: '#f8fafc', socks: '#facc15', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#eab308', stars: ['En-Nesyri', 'Džeko', 'Tadić', 'Fred'] },
  { id: 'team_besiktas', name: 'Beşiktaş JK', nameAr: 'بشكتاش', shortName: 'BJK', league: 'EUROPE_REST', country: 'TUR', ovr: 79, primary: '#f8fafc', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#dc2626', gkSecondary: '#fecaca', accent: '#94a3b8', stars: ['Immobile', 'Rafa Silva', 'Gedson'] },
  { id: 'team_celtic', name: 'Celtic FC', nameAr: 'سيلتك', shortName: 'CEL', league: 'EUROPE_REST', country: 'SCO', ovr: 78, primary: '#15803d', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Furuhashi', 'McGregor', 'Maeda'] },
  { id: 'team_rangers', name: 'Rangers FC', nameAr: 'رينجرز', shortName: 'RAN', league: 'EUROPE_REST', country: 'SCO', ovr: 77, primary: '#1d4ed8', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#dc2626', gkSecondary: '#fecaca', accent: '#3b82f6', stars: ['Tavernier', 'Dessers', 'Butland'] },
  { id: 'team_club_brugge', name: 'Club Brugge', nameAr: 'كلوب بروج', shortName: 'BRU', league: 'EUROPE_REST', country: 'BEL', ovr: 78, primary: '#1d4ed8', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#3b82f6', stars: ['Vanaken', 'Mignolet', 'Tzolis'] },
  { id: 'team_salzburg', name: 'RB Salzburg', nameAr: 'ريد بول سالزبورغ', shortName: 'SAL', league: 'EUROPE_REST', country: 'AUT', ovr: 78, primary: '#f8fafc', secondary: '#dc2626', shorts: '#dc2626', socks: '#f8fafc', gkPrimary: '#0891b2', gkSecondary: '#e0f2fe', accent: '#ef4444', stars: ['Gloukh', 'Konaté', 'Schlager'] },
  { id: 'team_shakhtar', name: 'Shakhtar Donetsk', nameAr: 'شاختار دونيتسك', shortName: 'SHK', league: 'EUROPE_REST', country: 'UKR', ovr: 78, primary: '#ea580c', secondary: '#111827', shorts: '#111827', socks: '#ea580c', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#f97316', stars: ['Sudakov', 'Matviyenko', 'Zubkov'] },

  // 10. National Teams (20)
  { id: 'nat_argentina', name: 'Argentina', nameAr: 'الأرجنتين', shortName: 'ARG', league: 'NATIONAL', country: 'ARG', ovr: 90, primary: '#7dd3fc', secondary: '#f8fafc', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#38bdf8', stars: ['Messi', 'Lautaro', 'Mac Allister', 'Dibu'] },
  { id: 'nat_france', name: 'France', nameAr: 'فرنسا', shortName: 'FRA', league: 'NATIONAL', country: 'FRA', ovr: 89, primary: '#1e3a8a', secondary: '#dc2626', shorts: '#f8fafc', socks: '#dc2626', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#3b82f6', stars: ['Mbappé', 'Tchouaméni', 'Saliba', 'Maignan'] },
  { id: 'nat_spain', name: 'Spain', nameAr: 'إسبانيا', shortName: 'ESP', league: 'NATIONAL', country: 'ESP', ovr: 89, primary: '#dc2626', secondary: '#facc15', shorts: '#1e3a8a', socks: '#dc2626', gkPrimary: '#0891b2', gkSecondary: '#cffafe', accent: '#facc15', stars: ['Lamine Yamal', 'Rodri', 'Pedri', 'Nico Williams'] },
  { id: 'nat_brazil', name: 'Brazil', nameAr: 'البرازيل', shortName: 'BRA', league: 'NATIONAL', country: 'BRA', ovr: 88, primary: '#facc15', secondary: '#15803d', shorts: '#1d4ed8', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#22c55e', stars: ['Vinícius Jr', 'Rodrygo', 'Raphinha', 'Alisson'] },
  { id: 'nat_england', name: 'England', nameAr: 'إنجلترا', shortName: 'ENG', league: 'NATIONAL', country: 'ENG', ovr: 87, primary: '#f8fafc', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#f8fafc', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#ef4444', stars: ['Bellingham', 'Saka', 'Kane', 'Foden'] },
  { id: 'nat_germany', name: 'Germany', nameAr: 'ألمانيا', shortName: 'GER', league: 'NATIONAL', country: 'GER', ovr: 87, primary: '#f8fafc', secondary: '#111827', shorts: '#111827', socks: '#f8fafc', gkPrimary: '#0ea5e9', gkSecondary: '#e0f2fe', accent: '#facc15', stars: ['Musiala', 'Wirtz', 'Kimmich', 'Rüdiger'] },
  { id: 'nat_portugal', name: 'Portugal', nameAr: 'البرتغال', shortName: 'POR', league: 'NATIONAL', country: 'POR', ovr: 87, primary: '#991b1b', secondary: '#15803d', shorts: '#15803d', socks: '#991b1b', gkPrimary: '#0284c7', gkSecondary: '#bae6fd', accent: '#facc15', stars: ['Cristiano Ronaldo', 'Bruno', 'Leão', 'Dias'] },
  { id: 'nat_netherlands', name: 'Netherlands', nameAr: 'هولندا', shortName: 'NED', league: 'NATIONAL', country: 'NED', ovr: 85, primary: '#ea580c', secondary: '#111827', shorts: '#ea580c', socks: '#ea580c', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#f97316', stars: ['Van Dijk', 'De Jong', 'Gakpo', 'Xavi Simons'] },
  { id: 'nat_italy', name: 'Italy', nameAr: 'إيطاليا', shortName: 'ITA', league: 'NATIONAL', country: 'ITA', ovr: 84, primary: '#1d4ed8', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#1d4ed8', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#3b82f6', stars: ['Barella', 'Donnarumma', 'Chiesa', 'Bastoni'] },
  { id: 'nat_belgium', name: 'Belgium', nameAr: 'بلجيكا', shortName: 'BEL', league: 'NATIONAL', country: 'BEL', ovr: 83, primary: '#991b1b', secondary: '#facc15', shorts: '#111827', socks: '#991b1b', gkPrimary: '#0891b2', gkSecondary: '#e0f2fe', accent: '#eab308', stars: ['De Bruyne', 'Lukaku', 'Doku', 'Courtois'] },
  { id: 'nat_egypt', name: 'Egypt', nameAr: 'منتخب مصر', shortName: 'EGY', league: 'NATIONAL', country: 'EGY', ovr: 83, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#111827', gkPrimary: '#15803d', gkSecondary: '#bbf7d0', accent: '#facc15', stars: ['Mohamed Salah', 'Omar Marmoush', 'El-Shenawy', 'Trezeguet'] },
  { id: 'nat_morocco', name: 'Morocco', nameAr: 'منتخب المغرب', shortName: 'MAR', league: 'NATIONAL', country: 'MAR', ovr: 84, primary: '#b91c1c', secondary: '#15803d', shorts: '#15803d', socks: '#b91c1c', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Hakimi', 'Bono', 'Brahim Díaz', 'Amrabat'] },
  { id: 'nat_saudi', name: 'Saudi Arabia', nameAr: 'منتخب السعودية', shortName: 'KSA', league: 'NATIONAL', country: 'KSA', ovr: 79, primary: '#15803d', secondary: '#f8fafc', shorts: '#15803d', socks: '#15803d', gkPrimary: '#111827', gkSecondary: '#38bdf8', accent: '#22c55e', stars: ['Salem Al-Dawsari', 'Firas', 'Al-Owais'] },
  { id: 'nat_algeria', name: 'Algeria', nameAr: 'منتخب الجزائر', shortName: 'ALG', league: 'NATIONAL', country: 'ALG', ovr: 80, primary: '#f8fafc', secondary: '#15803d', shorts: '#f8fafc', socks: '#15803d', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#22c55e', stars: ['Mahrez', 'Bennacer', 'Aït-Nouri'] },
  { id: 'nat_tunisia', name: 'Tunisia', nameAr: 'منتخب تونس', shortName: 'TUN', league: 'NATIONAL', country: 'TUN', ovr: 77, primary: '#dc2626', secondary: '#f8fafc', shorts: '#dc2626', socks: '#f8fafc', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#ef4444', stars: ['Msakni', 'Skhiri', 'Laïdouni'] },
  { id: 'nat_senegal', name: 'Senegal', nameAr: 'منتخب السنغال', shortName: 'SEN', league: 'NATIONAL', country: 'SEN', ovr: 82, primary: '#f8fafc', secondary: '#15803d', shorts: '#f8fafc', socks: '#f8fafc', gkPrimary: '#eab308', gkSecondary: '#111827', accent: '#facc15', stars: ['Mané', 'Koulibaly', 'Mendy', 'Sarr'] },
  { id: 'nat_nigeria', name: 'Nigeria', nameAr: 'منتخب نيجيريا', shortName: 'NGA', league: 'NATIONAL', country: 'NGA', ovr: 82, primary: '#16a34a', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#16a34a', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#4ade80', stars: ['Osimhen', 'Lookman', 'Boniface', 'Ndidi'] },
  { id: 'nat_uruguay', name: 'Uruguay', nameAr: 'أوروغواي', shortName: 'URU', league: 'NATIONAL', country: 'URU', ovr: 84, primary: '#38bdf8', secondary: '#111827', shorts: '#111827', socks: '#111827', gkPrimary: '#16a34a', gkSecondary: '#bbf7d0', accent: '#0ea5e9', stars: ['Valverde', 'Araújo', 'Darwin Núñez'] },
  { id: 'nat_colombia', name: 'Colombia', nameAr: 'كولومبيا', shortName: 'COL', league: 'NATIONAL', country: 'COL', ovr: 83, primary: '#facc15', secondary: '#1e3a8a', shorts: '#1e3a8a', socks: '#dc2626', gkPrimary: '#111827', gkSecondary: '#22c55e', accent: '#eab308', stars: ['James Rodríguez', 'Luis Díaz', 'Richard Ríos'] },
  { id: 'nat_croatia', name: 'Croatia', nameAr: 'كرواتيا', shortName: 'CRO', league: 'NATIONAL', country: 'CRO', ovr: 83, primary: '#dc2626', secondary: '#f8fafc', shorts: '#f8fafc', socks: '#1d4ed8', gkPrimary: '#111827', gkSecondary: '#facc15', accent: '#ef4444', stars: ['Modrić', 'Gvardiol', 'Kovačić'] },
];

export function getTeamById(id?: string): RealTeam {
  return REAL_TEAMS.find((t) => t.id === id) ?? REAL_TEAMS[0];
}

export function teamToKit(team: RealTeam): TeamKit {
  return {
    name: team.name,
    nameAr: team.nameAr,
    shortName: team.shortName,
    primary: team.primary,
    secondary: team.secondary,
    shorts: team.shorts,
    socks: team.socks,
    gkPrimary: team.gkPrimary,
    gkSecondary: team.gkSecondary,
    accent: team.accent,
  };
}

const SKIN_PALETTE = ['#e6bc98', '#d4a373', '#c68642', '#9c6239', '#6f4024', '#f1cbb0'];
const HAIR_PALETTE = ['#151210', '#2b1e16', '#3d2817', '#5a4024', '#0f0d0c'];
const HAIR_STYLES: Array<PlayerProfile['hairStyle']> = ['fade', 'short', 'curly', 'swept', 'buzz'];
const BOOT_PALETTE = ['#0ea5e9', '#ef4444', '#facc15', '#22c55e', '#f8fafc', '#f97316'];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return Math.abs(h);
}

/** Generate an authentic squad of PlayerProfiles for any of the 122 real clubs/national teams */
export function buildClubRoster(team: RealTeam, roles: Position[]): PlayerProfile[] {
  const baseSeed = hashSeed(team.id);
  const stars = team.stars.length > 0 ? team.stars : [team.name];
  const squadRarity: Rarity =
    team.ovr >= 88 ? 'LEGEND' : team.ovr >= 84 ? 'EPIC' : team.ovr >= 80 ? 'ELITE' : 'STANDARD';

  return roles.map((role, idx) => {
    const s = hashSeed(`${team.id}_${idx}_${role}`);
    const isGK = role === 'GK';
    const isDef = role === 'CB' || role === 'LB' || role === 'RB';
    const isAtt = role === 'ST' || role === 'LW' || role === 'RW';
    const starName =
      idx === roles.length - 1
        ? stars[0]
        : idx === roles.length - 2 && stars[1]
        ? stars[1]
        : idx === roles.length - 3 && stars[2]
        ? stars[2]
        : idx === 0 && stars[3]
        ? stars[3]
        : `${team.shortName} #${isGK ? 1 : idx + 2}`;

    const short = starName.split(' ').slice(-1)[0].slice(0, 10).toUpperCase();
    const ovr = Math.max(70, Math.min(95, team.ovr + ((s % 5) - 2) + (isAtt ? 1 : 0)));
    const boost = (delta: number) => Math.max(55, Math.min(99, ovr + delta));

    const style: PlayingStyle = isGK
      ? 'OFFENSIVE_GK'
      : isDef
      ? role === 'CB'
        ? 'BUILD_UP'
        : 'OFFENSIVE_FB'
      : isAtt
      ? role === 'ST'
        ? 'GOAL_POACHER'
        : 'PROLIFIC_WINGER'
      : role === 'CDM'
      ? 'ANCHOR_MAN'
      : 'BOX_TO_BOX';

    return {
      id: `${team.id}_p_${idx}`,
      name: starName,
      nameAr: starName,
      shirtName: short,
      number: isGK ? 1 : [4, 2, 5, 3, 6, 8, 10, 7, 9, 11, 14][idx % 11],
      position: role,
      ovr,
      rarity: idx >= roles.length - 2 ? squadRarity : ovr >= 84 ? 'ELITE' : 'STANDARD',
      style,
      preferredFoot: (baseSeed + idx) % 4 === 0 ? 'L' : 'R',
      heightCm: isGK ? 191 + (s % 6) : role === 'CB' ? 185 + (s % 7) : 173 + (s % 12),
      skinTone: SKIN_PALETTE[s % SKIN_PALETTE.length],
      hairColor: HAIR_PALETTE[(s >> 2) % HAIR_PALETTE.length],
      hairStyle: HAIR_STYLES[(s >> 3) % HAIR_STYLES.length],
      bootColor: BOOT_PALETTE[(s >> 4) % BOOT_PALETTE.length],
      club: team.name,
      attrs: {
        pac: boost(isAtt ? 5 : isDef ? -2 : 1),
        acc: boost(isAtt ? 5 : isDef ? -3 : 2),
        sho: boost(isAtt ? 5 : isGK ? -24 : -8),
        pas: boost(isAtt ? 0 : isDef ? -3 : 4),
        dri: boost(isAtt ? 5 : isDef ? -6 : 3),
        def: boost(isDef ? 6 : isAtt ? -22 : -4),
        phy: boost(isDef ? 5 : isGK ? 2 : 0),
        sta: boost(2),
        cur: boost(isAtt ? 4 : -4),
        pos: boost(isGK ? 6 : 2),
      },
      skills: isGK
        ? ['GK_REFLEXES', 'GK_1V1_SAVER']
        : isAtt
        ? ['DOUBLE_TOUCH', 'MARSEILLE_TURN', 'STEP_OVER', 'LONG_RANGE_SHOT']
        : ['ONE_TOUCH_PASS', 'THROUGH_PASSING', 'INTERCEPTION'],
      level: 1,
    };
  });
}
