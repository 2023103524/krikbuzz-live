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
      category: 'Latest News',
      author: 'Krikbuzz Match Desk',
      imageUrl: '/images/news/ind-aus-live-powerplay.jpg',
      topicTag: 'IND VS AUS · LIVE SHOWCASE',
      relatedMatchId: 'demo',
      publishedAt: new Date(now - 20 * MIN_MS),
      isFeatured: true,
    },
    {
      articleId: 'news-csk-mi-report',
      title: 'CSK pull off five-wicket heist at Wankhede in final-over thriller',
      summary:
        'Chasing 179 under heavy dew, Chennai Super Kings held their nerve in the death overs to seal a classic five-wicket win.',
      content:
        'Mumbai Indians posted a competitive 178/7 after surging in the final four overs, but Chennai Super Kings paced the chase with clinical precision.\n\nKey boundaries in the 19th over broke the back of the required rate, leaving CSK to wrap up 182/5 with four balls to spare in front of a roaring Wankhede crowd.',
      category: 'Latest News',
      author: 'Krikbuzz Match Desk',
      imageUrl: '/images/news/wankhede-night-thriller.jpg',
      topicTag: 'MI VS CSK · MATCH REPORT',
      relatedMatchId: 'completed-t20-1',
      publishedAt: new Date(now - 2 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-premium-test-tempo',
      title: 'Why 90-over days and fourth-innings chases are defining modern Test cricket',
      summary:
        'Aggressive field settings and positive batting tempos have made Day 5 draws increasingly rare across major Test venues.',
      content:
        'Over the past three seasons, teams have refused to shut up shop even when chasing 250-plus totals on wearing surfaces.\n\nBy keeping slip cordons intact and attacking with spin-pace combinations, captains are turning final days into genuine sprint finishes.',
      category: 'Premium Editorials',
      author: 'Bharat Sundaresan',
      imageUrl: '/images/news/test-fourth-innings-chase.jpg',
      topicTag: 'PREMIUM EDITORIAL',
      publishedAt: new Date(now - 3 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-premium-pace-workload',
      title: "Inside modern fast-bowling rotations: Why 4-Test series demand deeper pace reserves",
      summary:
        'Managing high-speed spells across back-to-back Test weeks has become the quiet separator in marquee tours.',
      content:
        'Teams arriving with three interchangeable quicks are no longer merely rotating for freshness—they are tailoring release heights and seam angles to pitch wear.\n\nFrom Adelaide to Centurion, depth at first-change has decided sessions late on Day 4.',
      category: 'Premium Editorials',
      author: 'Siddhartha Vaidyanathan',
      imageUrl: '/images/news/fast-bowler-delivery-stride.jpg',
      topicTag: 'PREMIUM EDITORIAL',
      publishedAt: new Date(now - 4 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-topics-bgt-rotation',
      title: 'New Zealand tour of Australia 2026-27: How Adelaide Oval seamers cracked open the series',
      summary:
        'Tracking the key tactical themes across Trans-Tasman Test pitches and pace breakthroughs.',
      content:
        'Adelaide under lights and bright afternoon skies rewarded disciplined full lengths outside off stump.\n\nWith New Zealand striking at key intervals, the third Test at the MCG sets up a riveting tactical sequel.',
      category: 'Topics',
      author: 'Krikbuzz Features Desk',
      imageUrl: '/images/news/adelaide-oval-pink-red-seamers.jpg',
      topicTag: 'NEW ZEALAND TOUR OF AUSTRALIA',
      relatedMatchId: 'upcoming-men-aus-nz-3rd-test',
      publishedAt: new Date(now - 5 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-topics-womens-odi-surge',
      title: 'Women’s Championship surge: India Women and Australia Women raise 300-plus scoring bar',
      summary:
        'Higher powerplay strike rates and attacking middle-overs batting have reshaped recent women’s ODIs.',
      content:
        'Across Bloemfontein and Colombo, top orders have consistently targeted six-an-over starts without losing shape in the middle phase.\n\nDeep bowling lineups featuring leg-spin and left-arm orthodox options remain crucial to defending big totals.',
      category: 'Topics',
      author: 'Ananya Upendran',
      imageUrl: '/images/news/womens-odi-boundary-drive.jpg',
      topicTag: 'WOMEN CRICKET TOPICS',
      publishedAt: new Date(now - 6 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-spotlight-axar-patel',
      title: 'Spotlight: Axar Patel’s Rajkot four-for shows the power of skiddy stump-to-stump accuracy',
      summary:
        'Varying release speed and darting the arm ball into the pads kept Sri Lanka batters guessing throughout.',
      content:
        'Returning 4/26 in four tight overs on a batting-friendly surface takes supreme control of trajectory.\n\nAxar’s subtle changes of pace through the air proved why finger-spinners attacking the stumps remain gold dust in T20Is.',
      category: 'Spotlight',
      author: 'Gokul Gopal',
      imageUrl: '/images/news/left-arm-spinner-rajkot.jpg',
      topicTag: 'PLAYER SPOTLIGHT',
      relatedMatchId: 'recent-men-ind-sl-1st-t20i',
      publishedAt: new Date(now - 7 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-spotlight-shubman-gill',
      title: 'Spotlight: Shubman Gill’s 172 in Ahmedabad blends silk with surgical gap placement',
      summary:
        'Dissecting how India’s opener paced an unbeaten-tempo ODI knock with just 157 deliveries.',
      content:
        'Opening the shoulders early against the new ball while retaining impeccable balance through extra cover allowed Gill to dominate from over one.\n\nHis ability to pierce deep backward point under pressure kept India comfortably ahead of a 312 chase.',
      category: 'Spotlight',
      author: 'Vijay Tagore',
      imageUrl: '/images/news/ahmedabad-opener-century-celebration.jpg',
      topicTag: 'PLAYER SPOTLIGHT',
      publishedAt: new Date(now - 8 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-opinions-impact-player',
      title: 'Opinions: Does the Impact Player tactical sub skew T20 bowling strategy for good?',
      summary:
        'With batting depth stretched to No. 8, frontline bowlers are leaning harder on cutters and wide yorkers.',
      content:
        'Captains now treat the tactical substitute less as injury cover and more as an extra innings pivot at the halfway mark.\n\nWhile 200-plus chases thrill fans, finding incentives for five-over bowling excellence remains a healthy debate.',
      category: 'Opinions',
      author: 'Prakash Wakankar',
      imageUrl: '/images/news/t20-captain-strategy-huddle.jpg',
      topicTag: 'OPINION COLUMN',
      publishedAt: new Date(now - 9 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-opinions-red-ball-balance',
      title: 'Opinions: Why two new pace-bowling all-rounders unlock away Test series',
      summary:
        'A deep lower order gives Test skippers freedom to sustain hostile four-pronged seam attacks.',
      content:
        'When your No. 7 and No. 8 can bat sessions out, fast bowlers return fresher for third and fourth spells.\n\nThat balance was visible throughout Johannesburg and Adelaide this December.',
      category: 'Opinions',
      author: 'Kaushik Rangarajan',
      imageUrl: '/images/news/test-allrounder-bowling-cordon.jpg',
      topicTag: 'OPINION COLUMN',
      publishedAt: new Date(now - 10 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-specials-lords-slope',
      title: "Specials: Understanding the Lord's slope and why seamers target the Pavilion End",
      summary:
        'A deep dive into geography, overcast drift, and centuries of tactical lore ahead of England vs India.',
      content:
        "Few venues test technique like Lord's. From subtle camber across the square to swinging Dukes deliveries down the hill, every spell demands fast footwork.\n\nBatters who play late under their eyes thrive when clouds roll across St John’s Wood.",
      category: 'Specials',
      author: 'Andrew Miller',
      imageUrl: '/images/news/lords-pavilion-overcast-pitch.jpg',
      topicTag: 'KRIKBUZZ SPECIALS',
      relatedMatchId: 'upcoming-test-1',
      publishedAt: new Date(now - 11 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-specials-associates-rise',
      title: 'Specials: Inside Associate cricket’s thrilling winter surges in Bangkok & Thimphu',
      summary:
        'Competitive T20I tri-series and high-scoring clashes highlight rapid skill growth across emerging teams.',
      content:
        'From Bahrain’s clinical bowling discipline in the Bhutan Tri-Series to Thailand’s 216-run display against Uzbekistan, Associate nations are playing fearless white-ball cricket.\n\nStructured regional tours are giving young batters valuable composure.',
      category: 'Specials',
      author: 'Bertus de Jong',
      imageUrl: '/images/news/associate-t20-mountain-stadium.webp',
      topicTag: 'ASSOCIATE CRICKET',
      publishedAt: new Date(now - 12 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-stats-powerplay-boundaries',
      title: 'Stats & Analysis: Why overs 1–6 boundary percentages predict 78% of T20 chases',
      summary:
        'Ball-by-ball expected-run models reveal how maximizing the two-fielder ring shifts win probability early.',
      content:
        'Analyzing recent international T20s shows chasing sides striking at 9.2+ inside the powerplay win nearly four out of five chases—even when losing two early wickets.\n\nMeanwhile, bowling dot balls outside off in overs 7–10 exerts the sharpest recovery pressure.',
      category: 'Stats & Analysis',
      author: 'Deepu Narayanan',
      imageUrl: '/images/news/cricket-analytics-wagon-wheel.jpg',
      topicTag: 'DATA & ANALYTICS',
      publishedAt: new Date(now - 13 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-stats-test-strike-rates',
      title: 'Stats & Analysis: How Nathan Smith and Anrich Nortje attacked stumps to tilt key Tests',
      summary:
        'Length distribution heatmaps explain why full-to-good lengths outperformed short barrages in Dec 2026 Tests.',
      content:
        'Bowlers hitting the 5.5m–6.5m length band generated nearly twice as many bowled and LBW dismissals as short-of-length spells.\n\nCombined with late reverse swing on Day 4, bowling attacks closed out decisive fourth innings cleanly.',
      category: 'Stats & Analysis',
      author: 'Gaurav Sundararaman',
      imageUrl: '/images/news/red-ball-seamer-stump-cam.jpg',
      topicTag: 'TEST NUMBERS',
      publishedAt: new Date(now - 14 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-interviews-rickelton-ackerman',
      title: 'Interviews: Ryan Rickelton opens up on Marques Ackerman’s grit and Proteas batting depth',
      summary:
        'South Africa’s top order reflects on adapting quickly against high-pace English spells at the Wanderers.',
      content:
        'Speaking candidly after media duties, Rickelton praised Ackerman’s composure during a fiery session at Johannesburg.\n\n"Facing quality swing and bounce on home grass requires trusting your leave early and waiting to score square," he noted.',
      category: 'Interviews',
      author: 'Telford Vice',
      imageUrl: '/images/news/player-postmatch-press-conference.jpg',
      topicTag: 'EXCLUSIVE INTERVIEW',
      publishedAt: new Date(now - 15 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-interviews-mcdonald-camp',
      title: 'Interviews: Andrew McDonald discusses fast-bowling freshness ahead of Melbourne Test',
      summary:
        'Australia’s head coach outlines recovery plans and why bench pace stocks remain confident.',
      content:
        'McDonald emphasized smart training loads and honest communication between bowling coach and physios ahead of crucial fixtures.\n\n"Backing bowlers who hit tough areas repeatedly across four sessions is non-negotiable for us," he shared.',
      category: 'Interviews',
      author: 'Tristan Lavalette',
      imageUrl: '/images/news/coach-training-nets-interview.jpg',
      topicTag: 'COACH INTERVIEW',
      publishedAt: new Date(now - 16 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-liveblogs-ind-aus-chennai',
      title: 'Live Blog: IND vs AUS Chepauk Showcase — Every ball, wicket & fan poll as it unfolds',
      summary:
        'Minute-by-minute live commentary updates, tactical twists, and over-run predictions from our Chennai desk.',
      content:
        '19:30 IST: Toss calls, starting XIs, and dew inspection from M. A. Chidambaram Stadium.\n\n19:45 IST: Openers stride out as seamers test the new ball channel—follow every delivery live in the Match Centre.',
      category: 'Live Blogs',
      author: 'Krikbuzz Live Blog Team',
      imageUrl: '/images/news/chepauk-press-box-live-blog.jpg',
      topicTag: 'LIVE BLOG · CHENNAI',
      relatedMatchId: 'demo',
      publishedAt: new Date(now - 17 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-liveblogs-super-smash-build',
      title: 'Live Blog: Schedule watch, player form alerts & upcoming T20 series trackers',
      summary:
        'Live desk rolling coverage across Cuttack, Centurion, Christchurch, and Ranji Trophy fixtures.',
      content:
        'Stay synced across every upcoming bilateral tour and domestic quarter-final with live reminder notifications.\n\nTeam updates drop directly onto our Team Detail hubs ahead of each toss.',
      category: 'Live Blogs',
      author: 'Krikbuzz Live Blog Team',
      imageUrl: '/images/news/cricket-fixtures-trophies-ground.jpg',
      topicTag: 'LIVE BLOG · FIXTURES',
      publishedAt: new Date(now - 18 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-harsha-clarity-under-lights',
      title: 'Harsha Bhogle: Clarity of thought beats raw power when chasing under floodlights',
      summary:
        'In white-ball cricket today, the smartest batters don’t swing harder—they pick their match-ups three balls early.',
      content:
        'Watching modern T20 chases closely, the difference between chaos and control is rarely muscle alone.\n\nWhen a batter knows precisely which bowler must defend the short boundary and keeps calm through one quiet over, panic switches sides instantly.',
      category: 'Harsha Bhogle',
      author: 'Harsha Bhogle',
      imageUrl: '/images/news/commentator-booth-floodlights-night.jpg',
      topicTag: 'VOICE OF CRICKET · HARSHA BHOGLE',
      publishedAt: new Date(now - 19 * HOUR_MS),
      isFeatured: false,
    },
    {
      articleId: 'news-harsha-test-bowlers-craft',
      title: 'Harsha Bhogle: Why watching great Test bowlers hunt in pairs still gives me goosebumps',
      summary:
        'One end chokes the scoring with relentless patience while the other creates the theatre—that partnership is timeless.',
      content:
        'Even in an era of highlight-reel sixes, nothing rivals two fast bowlers setting a batter up across 24 deliveries.\n\nNotice how pressure doesn’t always come from the wicket ball—it is built two overs earlier when every drive finds mid-off.',
      category: 'Harsha Bhogle',
      author: 'Harsha Bhogle',
      imageUrl: '/images/news/broadcast-mic-classic-test-oval.jpg',
      topicTag: 'VOICE OF CRICKET · HARSHA BHOGLE',
      publishedAt: new Date(now - 21 * HOUR_MS),
      isFeatured: false,
    },
  ];
}

function buildSeedVideos(now) {
  const matchVideos = [
    {
      videoId: 'vid-live-match-centre',
      title: 'Absolute Carnage! | England v Sri Lanka ODI & T20 2026 Highlights',
      channelName: 'England Cricket',
      duration: '06:24',
      youtubeId: 'YbIO8LO_Flk',
      category: 'Highlights',
      section: 'match',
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
      section: 'match',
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
      section: 'match',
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
      section: 'match',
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
      section: 'match',
      summary:
        "Expert buying tips and protective cricket gear walkthrough from Lord's Cricket Ground.",
      publishedAt: new Date(now - 22 * HOUR_MS),
    },
  ].map((v) => ({
    ...v,
    youtubeUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`,
  }));

  const featuredVideos = [
    {
      videoId: 'vid-feat-aus-nz-day5',
      title: 'Australia v New Zealand 2026-27 | Second Test | Day Five Highlights',
      channelName: 'cricket.com.au',
      duration: '08:08',
      youtubeId: '6-6oZTb6zCI',
      category: 'Highlights',
      section: 'featured',
      summary:
        'Full Day Five Test match highlights as New Zealand seal a thrilling victory in Adelaide against Australia.',
      publishedAt: new Date(now - 45 * MIN_MS),
    },
    {
      videoId: 'vid-feat-wi-pak-hani',
      title: 'Umm-e-Hani 4 Wicket Haul | Extended Highlights | West Indies v Pakistan | 3rd ODI',
      channelName: 'Windies Cricket',
      duration: '28:05',
      youtubeId: 'O5R_qoTbz8Y',
      category: 'Highlights',
      section: 'featured',
      summary:
        'Extended highlights from the 3rd ODI between West Indies Women and Pakistan Women featuring Umm-e-Hani’s four-wicket spell.',
      publishedAt: new Date(now - 2 * HOUR_MS),
    },
    {
      videoId: 'vid-feat-wi-pak-matthews',
      title: 'Matthews Takes 4 Wicket Haul | Highlights | West Indies v Pakistan | 3rd ODI',
      channelName: 'Windies Cricket',
      duration: '14:00',
      youtubeId: 'Hijt46qA09w',
      category: 'Highlights',
      section: 'featured',
      summary:
        'Hayley Matthews leads the bowling charge with four wickets in the 3rd ODI clash against Pakistan Women.',
      publishedAt: new Date(now - 4 * HOUR_MS),
    },
    {
      videoId: 'vid-feat-smith-cover-drive',
      title: "Signature skill: Analysing 'flexible' Smith's unique cover drive",
      channelName: 'cricket.com.au',
      duration: '08:44',
      youtubeId: 'hNGj7nJsj3U',
      category: 'Post Match',
      section: 'featured',
      summary:
        "Technical post-match breakdown examining Steve Smith's balance, trigger movement, and cover drive adjustments.",
      publishedAt: new Date(now - 6 * HOUR_MS),
    },
    {
      videoId: 'vid-feat-kiwi-history-podcast',
      title: 'Kiwi history! Unheralded quicks Rae, Fisher seal dramatic win | Unplayable Podcast',
      channelName: 'cricket.com.au',
      duration: '15:35',
      youtubeId: '07MvzN2E3So',
      category: 'Post Match',
      section: 'featured',
      summary:
        "Post-match reaction and podcast analysis on New Zealand's bowling attack closing out a historic Test win in Australia.",
      publishedAt: new Date(now - 10 * HOUR_MS),
    },
    {
      videoId: 'vid-feat-aussies-injury-podcast',
      title: 'Latest on injury-hit Aussies ahead of final-day climax | Unplayable Podcast',
      channelName: 'cricket.com.au',
      duration: '22:24',
      youtubeId: 'OEMAuJo5I5Y',
      category: 'Post Match',
      section: 'featured',
      summary:
        'Discussion on Australia’s bowling workload, squad updates, and Test match momentum heading into the final day.',
      publishedAt: new Date(now - 16 * HOUR_MS),
    },
    {
      videoId: 'vid-feat-mcdonald-injury-update',
      title: "Andrew McDonald provides the latest on Australia's growing injury concerns 👀🎥: Cricket Australia",
      channelName: 'ICC',
      duration: '00:52',
      youtubeId: 'r6yC8a7CwIM',
      category: 'Press Conference',
      section: 'featured',
      summary:
        'Australia head coach Andrew McDonald speaks to the media on player fitness and selection planning.',
      publishedAt: new Date(now - 20 * HOUR_MS),
    },
    {
      videoId: 'vid-feat-rickelton-ackerman',
      title: 'No one knows Marques Ackerman’s quality better than Ryan Rickelton 🗣️ 🎥: Cricket South Africa',
      channelName: 'ICC',
      duration: '00:52',
      youtubeId: 'JBMQBccxdEk',
      category: 'Press Conference',
      section: 'featured',
      summary:
        "Ryan Rickelton shares insights during media duties on Marques Ackerman's batting quality in the South Africa Test camp.",
      publishedAt: new Date(now - 26 * HOUR_MS),
    },
  ].map((v) => ({
    ...v,
    youtubeUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`,
  }));

  return [...matchVideos, ...featuredVideos];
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
      const { articleId, ...rest } = article;
      return NewsArticle.findOneAndUpdate(
        { articleId },
        {
          $set: rest,
          $setOnInsert: { articleId },
        },
        { upsert: true }
      );
    }),
    NewsArticle.deleteMany({
      $and: [
        { articleId: { $nin: articles.map((a) => a.articleId) } },
        { articleId: { $not: /^dec2026-report-/ } },
      ],
    }),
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
    VideoItem.deleteMany({
      videoId: {
        $in: [
          'vid-women-power-play',
          'vid-feat-death-over-thrillers',
          'vid-feat-bumrah-yorkers',
          'vid-feat-mcg-run-chase',
          'vid-feat-rajkot-postmatch',
          'vid-feat-bloemfontein-review',
          'vid-feat-bgt-tactical',
          'vid-feat-skippers-presser',
          'vid-feat-pitch-report',
        ],
      },
    }),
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
