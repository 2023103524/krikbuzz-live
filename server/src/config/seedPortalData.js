import { NewsArticle } from '../models/NewsArticle.js';
import { VideoItem } from '../models/VideoItem.js';
import { RankingEntry } from '../models/RankingEntry.js';

const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;

function buildSeedArticles(now) {
  return [
    {
      articleId: 'news-hero-ind-aus-live',
      title: 'India vs Australia Live Centre: Powerplay fireworks set up a blockbuster chase',
      summary:
        'Follow ball-by-ball updates, live fan predictions, and AI-grounded match insights from Chennai as India and Australia clash in the always-live showcase.',
      content:
        'Chennai has served up a true white-ball surface under lights, with seamers finding early movement before batters cashed in across the powerplay.\n\nWith Krikbuzz Live tracking every single delivery on a 3-second cycle, fans can switch seamlessly between T20, ODI, and Test rules to test how pacing and target equations evolve in real time.\n\nJump into the Live Centre to lock in next-ball predictions, climb the live leaderboard, and ask the grounded Match AI about recent overs and boundaries.',
      category: 'International',
      topicTag: 'IND VS AUS · LIVE SHOWCASE',
      relatedMatchId: 'demo',
      publishedAt: new Date(now - 25 * MIN_MS),
      isFeatured: true,
    },
    {
      articleId: 'news-csk-mi-report',
      title: 'CSK pull off five-wicket heist at Wankhede in final-over thriller',
      summary:
        'Chasing 179 under heavy dew, Chennai Super Kings held their nerve in the death overs to seal a classic five-wicket win.',
      content:
        'Mumbai Indians posted a competitive 178/7 after surging in the final four overs, but Chennai Super Kings paced the chase with clinical precision.\n\nKey boundaries in the 19th over broke the back of the required rate, leaving CSK to wrap up 182/5 with four balls to spare in front of a roaring Wankhede crowd.',
      category: 'IPL',
      topicTag: 'MI VS CSK · MATCH REPORT',
      relatedMatchId: 'completed-t20-1',
      publishedAt: new Date(now - 2 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-ind-eng-odi-report',
      title: 'India seal 3rd ODI by 42 runs after clinical 314-run total in Ahmedabad',
      summary:
        'Top-order fluency and disciplined middle-overs bowling propelled India to an emphatic 42-run triumph over England.',
      content:
        'Batting first on a true surface in Ahmedabad, India piled up 314/6 across 50 overs before skittling England for 272 in 47.4 overs.\n\nEngland threatened briefly during the middle overs, but timely breakthroughs kept the asking rate climbing past reach.',
      category: 'Match Report',
      topicTag: 'ENGLAND TOUR OF INDIA',
      relatedMatchId: 'completed-odi-1',
      publishedAt: new Date(now - 5 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-ind-aus-mcg-test',
      title: 'MCG 4th Test: India chase 245 on Day 5 to seal memorable six-wicket victory',
      summary:
        'Composure in the fourth innings saw India knock off 248/4 on a wearing Day 5 Melbourne pitch.',
      content:
        'After four grueling days of fluctuating momentum—AUS 342, IND 389, and AUS 291—India needed 245 on a surface offering sharp turn and variable bounce.\n\nPatient partnerships through the morning and afternoon sessions guided India home at 248/4 in 68.3 overs, securing a famous six-wicket win.',
      category: 'Match Report',
      topicTag: 'BORDER-GAVASKAR TROPHY',
      relatedMatchId: 'completed-test-1',
      publishedAt: new Date(now - 9 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-ind-sa-t20-preview',
      title: 'Bengaluru braces for boundary blitz as India host South Africa in 1st T20I',
      summary:
        'Short boundaries and true bounce at the Chinnaswamy put power-hitters from both camps in the spotlight.',
      content:
        'India and South Africa open their T20I rubber in Bengaluru, a venue notorious for 200-plus totals and dramatic chases.\n\nBoth sides are expected to stack batting depth through No. 8 while relying on variations at the death.',
      category: 'International',
      topicTag: 'SOUTH AFRICA TOUR OF INDIA',
      relatedMatchId: 'upcoming-t20-1',
      publishedAt: new Date(now - 12 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-women-indw-rsaw',
      title: 'Smriti Mandhana leads charge as India Women dominate white-ball preparations',
      summary:
        'Crisp strokeplay and left-arm spin depth have bolstered India Women ahead of a packed international calendar.',
      content:
        'India Women have placed heavy emphasis on strike rotation in the powerplay and sharper fielding standards during their latest camp.\n\nWith emerging all-rounders stepping up, the squad enters the upcoming bilateral leg with strong momentum.',
      category: 'Women',
      topicTag: 'INDW VS RSAW',
      publishedAt: new Date(now - 16 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-editorial-test-tempo',
      title: 'Why 90-over days and fourth-innings chases are defining modern Test cricket',
      summary:
        'Aggressive field settings and positive batting tempos have made Day 5 draws increasingly rare across major Test venues.',
      content:
        'Over the past three seasons, teams have refused to shut up shop even when chasing 250-plus totals on wearing surfaces.\n\nBy keeping slip cordons intact and attacking with spin-pace combinations, captains are turning final days into genuine sprint finishes.',
      category: 'Editorials',
      topicTag: 'KRIKBUZZ SPECIAL',
      publishedAt: new Date(now - 20 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-aus-nz-odi-preview',
      title: 'Trans-Tasman rivals Australia and New Zealand gear up for SCG ODI opener',
      summary:
        'Pace batteries take center stage in Sydney as Australia and New Zealand renew their 50-over rivalry.',
      content:
        'Sydney Cricket Ground hosts the opening ODI between Australia and New Zealand, with both squads testing fresh middle-order combinations.\n\nSpinners could play a decisive role in the second half under lights.',
      category: 'International',
      topicTag: 'NEW ZEALAND TOUR OF AUSTRALIA',
      relatedMatchId: 'upcoming-odi-1',
      publishedAt: new Date(now - 24 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-lords-test-preview',
      title: "Lord's slope awaits as England and India prepare for marquee 1st Test",
      summary:
        'Overcast skies and Dukes movement promise a classic tactical battle between bat and ball.',
      content:
        "Few venues test technique like Lord's. Both camps have spent extended net sessions adjusting to the slope and late swing.\n\nExpect disciplined leaving outside off-stump during the opening morning session.",
      category: 'Editorials',
      topicTag: 'INDIA TOUR OF ENGLAND',
      relatedMatchId: 'upcoming-test-1',
      publishedAt: new Date(now - 28 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-rcb-kkr-eden',
      title: 'Eden Gardens readies for high-voltage RCB vs KKR night showdown',
      summary:
        'Spin vs pace matchups in the middle overs could decide the outcome on a fast Kolkata outfield.',
      content:
        'Kolkata plays host to one of T20 cricket’s fiercest rivalries as Royal Challengers Bengaluru visit Kolkata Knight Riders.\n\nWith dew likely in the second innings, captains may look to bowl first at the toss.',
      category: 'IPL',
      topicTag: 'IPL SHOWDOWN',
      relatedMatchId: 'upcoming-t20-2',
      publishedAt: new Date(now - 34 * HOUR_MS),
      isFeatured: false,
    },
  ];
}

function buildSeedVideos(now) {
  const raw = [
    {
      videoId: 'vid-live-match-centre',
      title: 'Absolute Carnage! | England v Sri Lanka ODI & T20 2026 Highlights',
      channelName: 'England Cricket',
      duration: '06:24',
      youtubeId: 'YbIO8LO_Flk',
      category: 'Highlights',
      summary:
        'Big hitting and momentum swings from England vs Sri Lanka white-ball ODI & T20 highlights.',
      publishedAt: new Date(now - 15 * MIN_MS),
    },
    {
      videoId: 'vid-csk-mi-highlights',
      title: "LIVE | Vitality Blast Women's League 2 Semi-Final | Gloucestershire Vs Kent",
      channelName: 'England Cricket',
      duration: 'LIVE',
      youtubeId: '_wOzNdWG_8k',
      category: 'Highlights',
      summary:
        "Vitality Blast Women's League 2 Semi-Final coverage between Gloucestershire and Kent.",
      publishedAt: new Date(now - 3 * HOUR_MS),
    },
    {
      videoId: 'vid-mcg-test-review',
      title: "We're not crying, you are.",
      channelName: 'England Cricket',
      duration: '02:45',
      youtubeId: '0P1qv26GbLY',
      category: 'Post Match',
      summary:
        'Emotional dressing room and post-match cricket moments captured by England Cricket.',
      publishedAt: new Date(now - 8 * HOUR_MS),
    },
    {
      videoId: 'vid-ahmedabad-presser',
      title: 'VILLAGE CRICKETER VS BOWLING MACHINE | Can I get to 90 MPH/145kmh - with behind the scenes',
      channelName: 'Cricket Casuals',
      duration: '08:12',
      youtubeId: 'zSK7dn9ZZ4Q',
      category: 'Highlights',
      summary:
        'Facing an escalating-pace bowling machine up toward 90 MPH / 145 km/h with behind-the-scenes reactions.',
      publishedAt: new Date(now - 14 * HOUR_MS),
    },
    {
      videoId: 'vid-bengaluru-nets',
      title: "Cricket Helmets & Protective Equipment - Tips & Advice For Buyers | Lord's Buyers Guide",
      channelName: "Lord's Cricket Ground",
      duration: '04:30',
      youtubeId: 'toatMEx1vFk',
      category: 'Press Conference',
      summary:
        "Expert buying tips and protective cricket gear walkthrough from Lord's Cricket Ground.",
      publishedAt: new Date(now - 22 * HOUR_MS),
    },
  ];

  return raw.map((v) => ({
    ...v,
    youtubeUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`,
  }));
}

function buildSeedRankings() {
  const menTeams = {
    TEST: [
      ['IND', 'India', 124, 34, 'same', 0],
      ['AUS', 'Australia', 121, 32, 'same', 0],
      ['ENG', 'England', 109, 39, 'up', 1],
      ['SA', 'South Africa', 104, 28, 'down', 1],
      ['NZ', 'New Zealand', 99, 27, 'same', 0],
      ['SL', 'Sri Lanka', 89, 26, 'up', 1],
      ['PAK', 'Pakistan', 83, 25, 'down', 1],
      ['WI', 'West Indies', 77, 24, 'same', 0],
      ['BAN', 'Bangladesh', 65, 22, 'up', 1],
      ['IRE', 'Ireland', 44, 10, 'same', 0],
      ['AFG', 'Afghanistan', 39, 9, 'same', 0],
      ['ZIM', 'Zimbabwe', 28, 12, 'down', 1],
    ],
    ODI: [
      ['IND', 'India', 122, 42, 'same', 0],
      ['AUS', 'Australia', 115, 38, 'same', 0],
      ['SA', 'South Africa', 110, 35, 'up', 1],
      ['NZ', 'New Zealand', 105, 36, 'down', 1],
      ['ENG', 'England', 101, 34, 'same', 0],
      ['PAK', 'Pakistan', 97, 33, 'up', 1],
      ['SL', 'Sri Lanka', 92, 37, 'same', 0],
      ['AFG', 'Afghanistan', 86, 30, 'up', 1],
      ['BAN', 'Bangladesh', 81, 34, 'down', 1],
      ['WI', 'West Indies', 73, 31, 'same', 0],
      ['IRE', 'Ireland', 54, 25, 'same', 0],
      ['ZIM', 'Zimbabwe', 49, 24, 'down', 1],
    ],
    T20: [
      ['IND', 'India', 268, 52, 'same', 0],
      ['AUS', 'Australia', 259, 46, 'up', 1],
      ['ENG', 'England', 254, 48, 'down', 1],
      ['SA', 'South Africa', 249, 44, 'same', 0],
      ['WI', 'West Indies', 245, 45, 'up', 1],
      ['NZ', 'New Zealand', 241, 47, 'down', 1],
      ['PAK', 'Pakistan', 235, 49, 'same', 0],
      ['SL', 'Sri Lanka', 228, 42, 'up', 1],
      ['BAN', 'Bangladesh', 221, 43, 'same', 0],
      ['AFG', 'Afghanistan', 216, 39, 'up', 1],
      ['IRE', 'Ireland', 194, 38, 'same', 0],
      ['ZIM', 'Zimbabwe', 188, 36, 'down', 1],
    ],
  };

  const womenTeams = {
    TEST: [
      ['AUSW', 'Australia Women', 132, 8, 'same', 0],
      ['ENGW', 'England Women', 121, 9, 'same', 0],
      ['INDW', 'India Women', 114, 7, 'up', 1],
      ['SAW', 'South Africa Women', 101, 6, 'same', 0],
      ['NZW', 'New Zealand Women', 94, 5, 'down', 1],
      ['WIW', 'West Indies Women', 86, 5, 'same', 0],
      ['SLW', 'Sri Lanka Women', 79, 4, 'up', 1],
      ['BANW', 'Bangladesh Women', 71, 4, 'same', 0],
      ['PAKW', 'Pakistan Women', 65, 4, 'down', 1],
      ['IREW', 'Ireland Women', 58, 4, 'same', 0],
    ],
    ODI: [
      ['AUSW', 'Australia Women', 165, 31, 'same', 0],
      ['INDW', 'India Women', 132, 33, 'up', 1],
      ['ENGW', 'England Women', 129, 32, 'down', 1],
      ['SAW', 'South Africa Women', 121, 29, 'same', 0],
      ['NZW', 'New Zealand Women', 112, 28, 'same', 0],
      ['SLW', 'Sri Lanka Women', 96, 27, 'up', 1],
      ['WIW', 'West Indies Women', 89, 26, 'down', 1],
      ['BANW', 'Bangladesh Women', 81, 25, 'same', 0],
      ['PAKW', 'Pakistan Women', 74, 26, 'same', 0],
      ['IREW', 'Ireland Women', 62, 22, 'up', 1],
    ],
    T20: [
      ['AUSW', 'Australia Women', 298, 42, 'same', 0],
      ['ENGW', 'England Women', 279, 44, 'same', 0],
      ['INDW', 'India Women', 272, 46, 'up', 1],
      ['NZW', 'New Zealand Women', 258, 39, 'down', 1],
      ['SAW', 'South Africa Women', 251, 38, 'same', 0],
      ['WIW', 'West Indies Women', 240, 37, 'up', 1],
      ['SLW', 'Sri Lanka Women', 231, 36, 'down', 1],
      ['PAKW', 'Pakistan Women', 219, 35, 'same', 0],
      ['BANW', 'Bangladesh Women', 206, 34, 'up', 1],
      ['IREW', 'Ireland Women', 192, 31, 'same', 0],
    ],
  };

  const menPlayers = {
    TEST: {
      Batters: [
        ['J. Root', 'ENG', 895, 'same', 0],
        ['K. Williamson', 'NZ', 867, 'up', 1],
        ['Y. Jaiswal', 'IND', 847, 'up', 2],
        ['S. Smith', 'AUS', 832, 'down', 1],
        ['H. Brook', 'ENG', 824, 'up', 1],
        ['V. Kohli', 'IND', 810, 'down', 1],
        ['K. Mendis', 'SL', 796, 'up', 2],
        ['R. Pant', 'IND', 784, 'same', 0],
        ['D. Mitchell', 'NZ', 769, 'down', 1],
        ['T. Head', 'AUS', 754, 'up', 1],
      ],
      Bowlers: [
        ['J. Bumrah', 'IND', 904, 'same', 0],
        ['K. Rabada', 'SA', 856, 'same', 0],
        ['P. Cummins', 'AUS', 841, 'up', 1],
        ['J. Hazlewood', 'AUS', 830, 'down', 1],
        ['R. Jadeja', 'IND', 812, 'same', 0],
        ['N. Lyon', 'AUS', 798, 'up', 1],
        ['M. Starc', 'AUS', 781, 'same', 0],
        ['P. Jayasuriya', 'SL', 766, 'up', 2],
        ['M. Siraj', 'IND', 749, 'down', 1],
        ['C. Woakes', 'ENG', 735, 'same', 0],
      ],
      'All-rounders': [
        ['R. Jadeja', 'IND', 428, 'same', 0],
        ['M. Jansen', 'SA', 352, 'up', 1],
        ['B. Stokes', 'ENG', 332, 'down', 1],
        ['P. Cummins', 'AUS', 310, 'same', 0],
        ['M. Hasan Miraz', 'BAN', 298, 'up', 2],
        ['A. Patel', 'IND', 284, 'same', 0],
        ['C. Woakes', 'ENG', 271, 'down', 1],
        ['J. Holder', 'WI', 259, 'same', 0],
        ['M. Santner', 'NZ', 246, 'up', 1],
        ['K. Mendis', 'SL', 234, 'up', 1],
      ],
    },
    ODI: {
      Batters: [
        ['S. Gill', 'IND', 836, 'same', 0],
        ['R. Sharma', 'IND', 812, 'up', 1],
        ['V. Kohli', 'IND', 795, 'down', 1],
        ['T. Head', 'AUS', 778, 'up', 1],
        ['D. Mitchell', 'NZ', 762, 'same', 0],
        ['B. Azam', 'PAK', 751, 'down', 2],
        ['S. Iyer', 'IND', 738, 'up', 1],
        ['C. Asalanka', 'SL', 722, 'same', 0],
        ['H. Klaasen', 'SA', 711, 'up', 1],
        ['R. Gurbaz', 'AFG', 698, 'same', 0],
      ],
      Bowlers: [
        ['K. Yadav', 'IND', 735, 'same', 0],
        ['J. Hazlewood', 'AUS', 722, 'same', 0],
        ['M. Siraj', 'IND', 708, 'up', 1],
        ['A. Zampa', 'AUS', 694, 'down', 1],
        ['R. Khan', 'AFG', 686, 'up', 2],
        ['M. Theekshana', 'SL', 674, 'same', 0],
        ['S. Afridi', 'PAK', 661, 'down', 1],
        ['K. Maharaj', 'SA', 649, 'up', 1],
        ['M. Henry', 'NZ', 636, 'same', 0],
        ['J. Bumrah', 'IND', 625, 'up', 1],
      ],
      'All-rounders': [
        ['M. Nabi', 'AFG', 318, 'same', 0],
        ['R. Jadeja', 'IND', 294, 'same', 0],
        ['G. Maxwell', 'AUS', 281, 'up', 1],
        ['H. Pandya', 'IND', 274, 'down', 1],
        ['M. Santner', 'NZ', 262, 'same', 0],
        ['S. Raza', 'ZIM', 254, 'up', 2],
        ['A. Omarzai', 'AFG', 246, 'up', 1],
        ['M. Hasan Miraz', 'BAN', 238, 'down', 1],
        ['W. Hasaranga', 'SL', 229, 'same', 0],
        ['R. Ravindra', 'NZ', 218, 'up', 1],
      ],
    },
    T20: {
      Batters: [
        ['S. Yadav', 'IND', 862, 'same', 0],
        ['T. Head', 'AUS', 851, 'same', 0],
        ['P. Salt', 'ENG', 824, 'up', 1],
        ['A. Sharma', 'IND', 808, 'up', 2],
        ['Y. Jaiswal', 'IND', 792, 'down', 1],
        ['J. Buttler', 'ENG', 771, 'down', 1],
        ['T. Varma', 'IND', 756, 'up', 2],
        ['P. Nissanka', 'SL', 739, 'same', 0],
        ['N. Pooran', 'WI', 724, 'up', 1],
        ['R. Gurbaz', 'AFG', 709, 'down', 1],
      ],
      Bowlers: [
        ['A. Rashid', 'ENG', 728, 'same', 0],
        ['A. Singh', 'IND', 715, 'up', 1],
        ['J. Bumrah', 'IND', 704, 'down', 1],
        ['A. Zampa', 'AUS', 691, 'same', 0],
        ['V. Chakaravarthy', 'IND', 684, 'up', 2],
        ['R. Bishnoi', 'IND', 678, 'down', 1],
        ['R. Khan', 'AFG', 667, 'same', 0],
        ['W. Hasaranga', 'SL', 654, 'up', 1],
        ['A. Hosein', 'WI', 641, 'same', 0],
        ['J. Archer', 'ENG', 628, 'up', 1],
      ],
      'All-rounders': [
        ['H. Pandya', 'IND', 264, 'same', 0],
        ['M. Stoinis', 'AUS', 248, 'up', 1],
        ['L. Livingstone', 'ENG', 239, 'down', 1],
        ['A. Patel', 'IND', 231, 'up', 2],
        ['A. Markram', 'SA', 226, 'down', 1],
        ['W. Hasaranga', 'SL', 219, 'same', 0],
        ['M. Santner', 'NZ', 214, 'same', 0],
        ['S. Raza', 'ZIM', 206, 'up', 1],
        ['M. Nabi', 'AFG', 198, 'down', 1],
        ['S. Dube', 'IND', 191, 'up', 1],
      ],
    },
  };

  const womenPlayers = {
    TEST: {
      Batters: [
        ['S. Mandhana', 'INDW', 784, 'same', 0],
        ['E. Perry', 'AUSW', 772, 'same', 0],
        ['N. Sciver-Brunt', 'ENGW', 759, 'up', 1],
        ['L. Wolvaardt', 'SAW', 742, 'down', 1],
        ['B. Mooney', 'AUSW', 728, 'same', 0],
        ['T. Beaumont', 'ENGW', 715, 'up', 1],
        ['H. Kaur', 'INDW', 704, 'same', 0],
        ['S. Verma', 'INDW', 691, 'up', 1],
        ['M. Kapp', 'SAW', 676, 'down', 1],
        ['A. Healy', 'AUSW', 662, 'same', 0],
      ],
      Bowlers: [
        ['S. Ecclestone', 'ENGW', 812, 'same', 0],
        ['D. Sharma', 'INDW', 768, 'up', 1],
        ['A. Gardner', 'AUSW', 754, 'down', 1],
        ['M. Kapp', 'SAW', 739, 'same', 0],
        ['R. Singh', 'INDW', 721, 'up', 2],
        ['K. Cross', 'ENGW', 706, 'same', 0],
        ['M. Schutt', 'AUSW', 692, 'down', 1],
        ['P. Vastrakar', 'INDW', 679, 'up', 1],
        ['A. Khaka', 'SAW', 664, 'same', 0],
        ['N. de Klerk', 'SAW', 648, 'same', 0],
      ],
      'All-rounders': [
        ['E. Perry', 'AUSW', 415, 'same', 0],
        ['A. Gardner', 'AUSW', 392, 'same', 0],
        ['D. Sharma', 'INDW', 376, 'up', 1],
        ['M. Kapp', 'SAW', 358, 'down', 1],
        ['N. Sciver-Brunt', 'ENGW', 344, 'same', 0],
        ['A. Kerr', 'NZW', 329, 'up', 1],
        ['H. Matthews', 'WIW', 316, 'same', 0],
        ['C. Tryon', 'SAW', 302, 'down', 1],
        ['P. Vastrakar', 'INDW', 289, 'up', 1],
        ['T. McGrath', 'AUSW', 274, 'same', 0],
      ],
    },
    ODI: {
      Batters: [
        ['S. Mandhana', 'INDW', 792, 'up', 1],
        ['L. Wolvaardt', 'SAW', 781, 'down', 1],
        ['N. Sciver-Brunt', 'ENGW', 766, 'same', 0],
        ['B. Mooney', 'AUSW', 751, 'same', 0],
        ['C. Athapaththu', 'SLW', 738, 'up', 2],
        ['E. Perry', 'AUSW', 724, 'down', 1],
        ['H. Kaur', 'INDW', 711, 'same', 0],
        ['A. Kerr', 'NZW', 697, 'up', 1],
        ['H. Matthews', 'WIW', 684, 'same', 0],
        ['S. Devine', 'NZW', 669, 'down', 1],
      ],
      Bowlers: [
        ['S. Ecclestone', 'ENGW', 789, 'same', 0],
        ['M. Schutt', 'AUSW', 744, 'up', 1],
        ['D. Sharma', 'INDW', 728, 'down', 1],
        ['A. Kerr', 'NZW', 715, 'same', 0],
        ['A. Gardner', 'AUSW', 704, 'up', 1],
        ['K. Garth', 'AUSW', 689, 'same', 0],
        ['M. Kapp', 'SAW', 676, 'down', 1],
        ['N. Mlaba', 'SAW', 662, 'up', 2],
        ['R. Singh', 'INDW', 649, 'same', 0],
        ['N. Dar', 'PAKW', 634, 'down', 1],
      ],
      'All-rounders': [
        ['A. Gardner', 'AUSW', 424, 'same', 0],
        ['M. Kapp', 'SAW', 396, 'same', 0],
        ['N. Sciver-Brunt', 'ENGW', 385, 'up', 1],
        ['D. Sharma', 'INDW', 368, 'down', 1],
        ['A. Kerr', 'NZW', 354, 'same', 0],
        ['H. Matthews', 'WIW', 342, 'up', 1],
        ['E. Perry', 'AUSW', 328, 'same', 0],
        ['C. Athapaththu', 'SLW', 312, 'up', 1],
        ['S. Devine', 'NZW', 298, 'down', 1],
        ['N. de Klerk', 'SAW', 284, 'same', 0],
      ],
    },
    T20: {
      Batters: [
        ['B. Mooney', 'AUSW', 769, 'same', 0],
        ['T. McGrath', 'AUSW', 752, 'same', 0],
        ['S. Mandhana', 'INDW', 748, 'up', 1],
        ['L. Wolvaardt', 'SAW', 735, 'up', 1],
        ['S. Verma', 'INDW', 724, 'down', 1],
        ['H. Matthews', 'WIW', 712, 'same', 0],
        ['D. Wyatt-Hodge', 'ENGW', 698, 'up', 1],
        ['C. Athapaththu', 'SLW', 685, 'down', 1],
        ['S. Bates', 'NZW', 672, 'same', 0],
        ['H. Kaur', 'INDW', 661, 'up', 1],
      ],
      Bowlers: [
        ['S. Ecclestone', 'ENGW', 776, 'same', 0],
        ['D. Sharma', 'INDW', 749, 'up', 1],
        ['S. Glenn', 'ENGW', 735, 'up', 1],
        ['R. Thakur', 'INDW', 722, 'down', 2],
        ['A. Gardner', 'AUSW', 714, 'same', 0],
        ['N. Mlaba', 'SAW', 701, 'up', 1],
        ['S. Ismail', 'SAW', 688, 'down', 1],
        ['M. Schutt', 'AUSW', 675, 'same', 0],
        ['A. Kerr', 'NZW', 662, 'same', 0],
        ['S. Iqbal', 'PAKW', 649, 'up', 1],
      ],
      'All-rounders': [
        ['H. Matthews', 'WIW', 442, 'same', 0],
        ['A. Kerr', 'NZW', 418, 'up', 1],
        ['A. Gardner', 'AUSW', 401, 'down', 1],
        ['D. Sharma', 'INDW', 389, 'same', 0],
        ['N. Sciver-Brunt', 'ENGW', 371, 'same', 0],
        ['C. Athapaththu', 'SLW', 356, 'up', 2],
        ['M. Kapp', 'SAW', 342, 'down', 1],
        ['S. Devine', 'NZW', 328, 'same', 0],
        ['P. Vastrakar', 'INDW', 311, 'up', 1],
        ['N. Dar', 'PAKW', 296, 'same', 0],
      ],
    },
  };

  const rows = [];

  for (const [gender, teamMap, playerMap] of [
    ['Men', menTeams, menPlayers],
    ['Women', womenTeams, womenPlayers],
  ]) {
    for (const format of ['TEST', 'ODI', 'T20']) {
      teamMap[format].forEach(([team, name, rating, matches = 24, trend = 'same', trendDelta = 0], idx) => {
        rows.push({
          format,
          category: 'Teams',
          gender,
          rank: idx + 1,
          name,
          team,
          rating,
          matches,
          points: Math.round(rating * matches),
          trend,
          trendDelta,
        });
      });

      for (const category of ['Batters', 'Bowlers', 'All-rounders']) {
        playerMap[format][category].forEach(([name, team, rating, trend = 'same', trendDelta = 0], idx) => {
          rows.push({
            format,
            category,
            gender,
            rank: idx + 1,
            name,
            team,
            rating,
            matches: 0,
            points: 0,
            trend,
            trendDelta,
          });
        });
      }
    }
  }

  return rows;
}

export async function ensurePortalData() {
  const now = Date.now();
  const articles = buildSeedArticles(now);
  const videos = buildSeedVideos(now);
  const rankings = buildSeedRankings();

  await Promise.all([
    ...articles.map((article) => {
      const { articleId, topicTag, ...rest } = article;
      return NewsArticle.findOneAndUpdate(
        { articleId },
        {
          $set: { topicTag },
          $setOnInsert: { articleId, ...rest },
        },
        { upsert: true }
      );
    }),
    NewsArticle.deleteMany({ articleId: /^demo-report-/ }),
    ...videos.map((video) => {
      const { videoId, ...rest } = video;
      return VideoItem.findOneAndUpdate(
        { videoId },
        {
          $set: rest,
          $setOnInsert: { videoId },
        },
        { upsert: true }
      );
    }),
    VideoItem.deleteOne({ videoId: 'vid-women-power-play' }),
    ...rankings.map((entry) =>
      RankingEntry.findOneAndUpdate(
        {
          format: entry.format,
          category: entry.category,
          gender: entry.gender,
          rank: entry.rank,
        },
        { $set: entry },
        { upsert: true }
      )
    ),
  ]);
}
