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
      topicTag: 'CRICBUZZ SPECIAL',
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
      ['IND', 'India', 124],
      ['AUS', 'Australia', 121],
      ['ENG', 'England', 109],
      ['SA', 'South Africa', 104],
      ['NZ', 'New Zealand', 99],
      ['SL', 'Sri Lanka', 89],
    ],
    ODI: [
      ['IND', 'India', 122],
      ['AUS', 'Australia', 115],
      ['SA', 'South Africa', 110],
      ['NZ', 'New Zealand', 105],
      ['ENG', 'England', 101],
      ['PAK', 'Pakistan', 97],
    ],
    T20: [
      ['IND', 'India', 268],
      ['AUS', 'Australia', 259],
      ['ENG', 'England', 254],
      ['SA', 'South Africa', 249],
      ['WI', 'West Indies', 245],
      ['NZ', 'New Zealand', 241],
    ],
  };

  const womenTeams = {
    TEST: [
      ['AUSW', 'Australia Women', 132],
      ['ENGW', 'England Women', 121],
      ['INDW', 'India Women', 114],
      ['SAW', 'South Africa Women', 101],
      ['NZW', 'New Zealand Women', 94],
    ],
    ODI: [
      ['AUSW', 'Australia Women', 165],
      ['INDW', 'India Women', 132],
      ['ENGW', 'England Women', 129],
      ['SAW', 'South Africa Women', 121],
      ['NZW', 'New Zealand Women', 112],
    ],
    T20: [
      ['AUSW', 'Australia Women', 298],
      ['ENGW', 'England Women', 279],
      ['INDW', 'India Women', 272],
      ['NZW', 'New Zealand Women', 258],
      ['SAW', 'South Africa Women', 251],
    ],
  };

  const menPlayers = {
    TEST: {
      Batters: [
        ['J. Root', 'ENG', 895],
        ['K. Williamson', 'NZ', 867],
        ['Y. Jaiswal', 'IND', 847],
        ['S. Smith', 'AUS', 832],
        ['V. Kohli', 'IND', 810],
      ],
      Bowlers: [
        ['J. Bumrah', 'IND', 904],
        ['K. Rabada', 'SA', 856],
        ['P. Cummins', 'AUS', 841],
        ['J. Hazlewood', 'AUS', 830],
        ['R. Jadeja', 'IND', 812],
      ],
      'All-rounders': [
        ['R. Jadeja', 'IND', 428],
        ['R. Ashwin', 'IND', 345],
        ['B. Stokes', 'ENG', 332],
        ['P. Cummins', 'AUS', 310],
        ['M. Jansen', 'SA', 295],
      ],
    },
    ODI: {
      Batters: [
        ['S. Gill', 'IND', 836],
        ['R. Sharma', 'IND', 812],
        ['V. Kohli', 'IND', 795],
        ['T. Head', 'AUS', 778],
        ['D. Mitchell', 'NZ', 762],
      ],
      Bowlers: [
        ['K. Yadav', 'IND', 735],
        ['J. Hazlewood', 'AUS', 722],
        ['M. Siraj', 'IND', 708],
        ['A. Zampa', 'AUS', 694],
        ['T. Boult', 'NZ', 682],
      ],
      'All-rounders': [
        ['M. Nabi', 'AFG', 318],
        ['R. Jadeja', 'IND', 294],
        ['G. Maxwell', 'AUS', 281],
        ['H. Pandya', 'IND', 274],
        ['M. Santner', 'NZ', 262],
      ],
    },
    T20: {
      Batters: [
        ['S. Yadav', 'IND', 862],
        ['T. Head', 'AUS', 851],
        ['P. Salt', 'ENG', 824],
        ['Y. Jaiswal', 'IND', 792],
        ['J. Buttler', 'ENG', 771],
      ],
      Bowlers: [
        ['A. Rashid', 'ENG', 728],
        ['A. Singh', 'IND', 715],
        ['J. Bumrah', 'IND', 704],
        ['A. Zampa', 'AUS', 691],
        ['R. Bishnoi', 'IND', 678],
      ],
      'All-rounders': [
        ['H. Pandya', 'IND', 264],
        ['M. Stoinis', 'AUS', 248],
        ['L. Livingstone', 'ENG', 239],
        ['A. Markram', 'SA', 226],
        ['M. Santner', 'NZ', 214],
      ],
    },
  };

  const womenPlayers = {
    TEST: {
      Batters: [
        ['S. Mandhana', 'INDW', 784],
        ['E. Perry', 'AUSW', 772],
        ['N. Sciver-Brunt', 'ENGW', 759],
        ['L. Wolvaardt', 'SAW', 742],
      ],
      Bowlers: [
        ['S. Ecclestone', 'ENGW', 812],
        ['D. Sharma', 'INDW', 768],
        ['A. Gardner', 'AUSW', 754],
        ['M. Kapp', 'SAW', 739],
      ],
      'All-rounders': [
        ['E. Perry', 'AUSW', 415],
        ['A. Gardner', 'AUSW', 392],
        ['D. Sharma', 'INDW', 376],
        ['M. Kapp', 'SAW', 358],
      ],
    },
    ODI: {
      Batters: [
        ['S. Mandhana', 'INDW', 792],
        ['L. Wolvaardt', 'SAW', 781],
        ['N. Sciver-Brunt', 'ENGW', 766],
        ['B. Mooney', 'AUSW', 751],
      ],
      Bowlers: [
        ['S. Ecclestone', 'ENGW', 789],
        ['M. Schutt', 'AUSW', 744],
        ['D. Sharma', 'INDW', 728],
        ['A. Kerr', 'NZW', 715],
      ],
      'All-rounders': [
        ['A. Gardner', 'AUSW', 424],
        ['M. Kapp', 'SAW', 396],
        ['N. Sciver-Brunt', 'ENGW', 385],
        ['D. Sharma', 'INDW', 368],
      ],
    },
    T20: {
      Batters: [
        ['B. Mooney', 'AUSW', 769],
        ['T. McGrath', 'AUSW', 752],
        ['S. Mandhana', 'INDW', 748],
        ['S. Verma', 'INDW', 724],
      ],
      Bowlers: [
        ['S. Ecclestone', 'ENGW', 776],
        ['D. Sharma', 'INDW', 749],
        ['R. Thakur', 'INDW', 722],
        ['A. Gardner', 'AUSW', 714],
      ],
      'All-rounders': [
        ['H. Matthews', 'WIW', 442],
        ['A. Kerr', 'NZW', 418],
        ['A. Gardner', 'AUSW', 401],
        ['D. Sharma', 'INDW', 389],
      ],
    },
  };

  const rows = [];

  for (const [gender, teamMap, playerMap] of [
    ['Men', menTeams, menPlayers],
    ['Women', womenTeams, womenPlayers],
  ]) {
    for (const format of ['TEST', 'ODI', 'T20']) {
      teamMap[format].forEach(([team, name, rating], idx) => {
        rows.push({
          format,
          category: 'Teams',
          gender,
          rank: idx + 1,
          name,
          team,
          rating,
        });
      });

      for (const category of ['Batters', 'Bowlers', 'All-rounders']) {
        playerMap[format][category].forEach(([name, team, rating], idx) => {
          rows.push({
            format,
            category,
            gender,
            rank: idx + 1,
            name,
            team,
            rating,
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
    ...articles.map((article) =>
      NewsArticle.findOneAndUpdate(
        { articleId: article.articleId },
        { $setOnInsert: article },
        { upsert: true }
      )
    ),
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
        { $setOnInsert: entry },
        { upsert: true }
      )
    ),
  ]);
}
