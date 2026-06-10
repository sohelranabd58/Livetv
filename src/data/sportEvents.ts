export interface SportEvent {
  id: string;
  sport: 'football' | 'cricket' | 'tennis' | 'other';
  league: string;
  teamA: string;
  teamALogo: string;
  teamB: string;
  teamBLogo: string;
  status: 'live' | 'upcoming' | 'finished';
  statusLabelEn: string;
  statusLabelBn: string;
  timeEn: string;
  timeBn: string;
  scoreA?: string;
  scoreB?: string;
  targetChannels: string[]; // Keywords to search in channels, e.g. ['t sports', 'gtv', 'gazi tv']
  descriptionEn: string;
  descriptionBn: string;
}

export const LIVE_SPORTS_EVENTS: SportEvent[] = [
  {
    id: 'match-1',
    sport: 'cricket',
    league: 'ICC Mens T20 World Cup',
    teamA: 'Bangladesh',
    teamALogo: '🇧🇩',
    teamB: 'India',
    teamBLogo: '🇮🇳',
    status: 'live',
    statusLabelEn: 'Live - 14.2 Overs',
    statusLabelBn: 'লাইভ - ১৪.২ ওভার',
    timeEn: 'Ongoing',
    timeBn: 'চলমান',
    scoreA: '124/4',
    scoreB: '186/5',
    targetChannels: ['t sports', 'gazi tv', 'gtv', 'starsports', 'star sports', 'tsports'],
    descriptionEn: 'Super 8 Clash - BAN vs IND. Heavy tension in the final overs!',
    descriptionBn: 'সুপার ৮ হাইভোল্টেজ ম্যাচ - বাংলাদেশ বনাম ভারত। শেষ ওভারে চরম উত্তেজনা!'
  },
  {
    id: 'match-2',
    sport: 'football',
    league: 'Copa America Cup',
    teamA: 'Argentina',
    teamALogo: '🇦🇷',
    teamB: 'Brazil',
    teamBLogo: '🇧🇷',
    status: 'live',
    statusLabelEn: 'CRITICAL LIVE - 78\'',
    statusLabelBn: 'গুরুত্বপূর্ণ লাইভ - ৭৮ মি.',
    timeEn: 'Second Half',
    timeBn: 'দ্বিতীয়ার্ধ',
    scoreA: '2',
    scoreB: '1',
    targetChannels: ['sony', 'sports', 't sports', 'sport', 't-sports', 'tsports'],
    descriptionEn: 'El Clasico of South America. Messi scores a stunning free-kick!',
    descriptionBn: 'দক্ষিণ আমেরিকার এল ক্লাসিকো মহালড়াই। মেসির অসাধারণ ফ্রি-কিক গোল!'
  },
  {
    id: 'match-3',
    sport: 'football',
    league: 'UEFA Euro Championship',
    teamA: 'Spain',
    teamALogo: '🇪🇸',
    teamB: 'Germany',
    teamBLogo: '🇩🇪',
    status: 'upcoming',
    statusLabelEn: 'Tonight - 01:00 AM',
    statusLabelBn: 'আজ রাত - ০১:০০ টা',
    timeEn: 'Today at 1:00 AM',
    timeBn: 'আজ রাত ১:০০ টায় শুরু',
    targetChannels: ['sony', 'sports', 'sport', 't sports', 'starsports', 'tsports'],
    descriptionEn: 'Quarter-Final matchup. Winner qualifies for the semi-final stadium fight.',
    descriptionBn: 'কোয়ার্টার-ফাইনাল মহাযুদ্ধ। বিজয়ী দল সেমিফাইনালে প্রবেশ করার যোগ্যতা অর্জন করবে।'
  },
  {
    id: 'match-4',
    sport: 'cricket',
    league: 'Pakistan vs England T20',
    teamA: 'Pakistan',
    teamALogo: '🇵🇰',
    teamB: 'England',
    teamBLogo: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    status: 'upcoming',
    statusLabelEn: 'Upcoming 7:30 PM',
    statusLabelBn: 'আজ সন্ধ্যা - ০৭:৩০ টা',
    timeEn: 'Today at 7:30 PM',
    timeBn: 'আজ সন্ধ্যা ৭:৩০ টায় শুরু',
    targetChannels: ['starsports', 'sports', 'star sports', 'gtv', 'gazi tv', 't sports', 'tsports'],
    descriptionEn: 'Final T20 Match of the bilateral tournament series.',
    descriptionBn: 'দ্বিপাক্ষিক টি-টোয়েন্টি টুর্নামেন্ট সিরিজের ফাইনাল ম্যাচ।'
  }
];
