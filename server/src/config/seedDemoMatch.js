import { Match } from '../models/Match.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const TEAM_SQUADS = {
  IND: [
    { name: 'R. Sharma', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'S. Gill', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'V. Kohli', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'S. Yadav', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'R. Pant', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'H. Pandya', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'R. Jadeja', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'A. Patel', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'K. Yadav', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'J. Bumrah', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'A. Singh', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  AUS: [
    { name: 'T. Head', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'M. Marsh', role: 'All-rounder', isCaptain: true, isKeeper: false },
    { name: 'S. Smith', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'G. Maxwell', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'J. Inglis', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'M. Stoinis', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'T. David', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'P. Cummins', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'M. Starc', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'A. Zampa', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'J. Hazlewood', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  MI: [
    { name: 'R. Sharma', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'I. Kishan', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'S. Yadav', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'T. Varma', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'H. Pandya', role: 'All-rounder', isCaptain: true, isKeeper: false },
    { name: 'T. David', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'J. Bumrah', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'G. Coetzee', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'P. Chawla', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'A. Madhwal', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'N. Dhir', role: 'All-rounder', isCaptain: false, isKeeper: false },
  ],
  CSK: [
    { name: 'R. Gaikwad', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'R. Ravindra', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'A. Rahane', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'S. Dube', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'D. Mitchell', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'R. Jadeja', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'MS Dhoni', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'S. Thakur', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'D. Chahar', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'M. Pathirana', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'T. Deshpande', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  ENG: [
    { name: 'P. Salt', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'B. Duckett', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'J. Root', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'H. Brook', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'J. Buttler', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'L. Livingstone', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'B. Stokes', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'A. Rashid', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'J. Archer', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'M. Wood', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'G. Atkinson', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  SA: [
    { name: 'Q. de Kock', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'R. Hendricks', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'A. Markram', role: 'All-rounder', isCaptain: true, isKeeper: false },
    { name: 'H. Klaasen', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'D. Miller', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'M. Jansen', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'K. Maharaj', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'K. Rabada', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'A. Nortje', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'T. Shamsi', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'G. Coetzee', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  NZ: [
    { name: 'D. Conway', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'R. Ravindra', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'K. Williamson', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'D. Mitchell', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'G. Phillips', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'M. Santner', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'T. Southee', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'T. Boult', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'M. Henry', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'L. Ferguson', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'I. Sodhi', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  RCB: [
    { name: 'V. Kohli', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'F. du Plessis', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'R. Patidar', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'G. Maxwell', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'C. Green', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'J. Sharma', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'M. Siraj', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'Y. Dayal', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'L. Ferguson', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'K. Sharma', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'S. Sharma', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  KKR: [
    { name: 'S. Narine', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'P. Salt', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'A. Raghuvanshi', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'S. Iyer', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'V. Iyer', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'R. Singh', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'A. Russell', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'M. Starc', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'H. Rana', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'V. Chakravarthy', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'V. Arora', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  INDW: [
    { name: 'S. Mandhana', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'S. Verma', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'J. Rodrigues', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'H. Kaur', role: 'All-rounder', isCaptain: true, isKeeper: false },
    { name: 'R. Ghosh', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'D. Sharma', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'P. Vastrakar', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'R. Yadav', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'R. Singh Thakur', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'S. Rana', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'A. Reddy', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  SAW: [
    { name: 'L. Wolvaardt', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'T. Brits', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'M. Kapp', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'S. Luus', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'C. Tryon', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'N. de Klerk', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'S. Jafta', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'M. Klaas', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'A. Khaka', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'N. Mlaba', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'T. Sekhukhune', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
};

function buildSeedMatches(now) {
  return [
    {
      matchId: 'demo',
      title: 'IND vs AUS — Live Demo',
      series: 'IND vs AUS Live Showcase, 2026',
      category: 'International',
      teams: { home: 'IND', away: 'AUS' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'live',
      innings: 1,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'IND',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      toss: { winner: 'India', decision: 'Batting' },
      preview:
        'A blockbuster live clash under lights in Chennai! Both sides arrive with explosive top orders and wrist-spin options ready to test the middle overs.\n\nSwitch formats (T20, ODI, or Test) anytime from the Live scoreboard to watch pacing, target equations, and innings rules adapt in real time.',
      captainQuotes: [
        {
          captain: 'R. Sharma',
          team: 'IND',
          quote:
            'The pitch looks true with good bounce. We want to set a positive tempo in the powerplay and put runs on the board.',
        },
        {
          captain: 'M. Marsh',
          team: 'AUS',
          quote:
            'We are happy bowling first with the new ball. Taking early wickets is the key on this surface.',
        },
      ],
      playerOfTheMatch: { name: '', summary: '', avatarUrl: '' },
      viewCount: 18420,
      startTime: new Date(now),
      venue: 'M. A. Chidambaram Stadium, Chennai',
      inningsScores: [],
      squads: { home: TEAM_SQUADS.IND, away: TEAM_SQUADS.AUS },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'completed-t20-1',
      title: 'MI vs CSK — T20 Classic',
      series: 'Indian T20 League Classics, 2026',
      category: 'League',
      teams: { home: 'MI', away: 'CSK' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'CSK',
      score: { runs: 182, wickets: 5, overs: 19, balls: 2 },
      target: 179,
      resultSummary: 'CSK won by 5 wickets',
      toss: { winner: 'CSK', decision: 'Bowling' },
      preview:
        'Wankhede hosted a classic IPL showdown under heavy evening dew. Mumbai Indians surged late to post 178/7, before Shivam Dube powered Chennai Super Kings home with four balls to spare.\n\nImpact Player Substitutions: MI introduced N. Dhir in place of A. Madhwal for the chase, while CSK brought in S. Dube as Impact Player for T. Deshpande.',
      captainQuotes: [
        {
          captain: 'R. Gaikwad',
          team: 'CSK',
          quote:
            'Chasing at Wankhede is always about staying calm in the middle overs. Dube took the pressure right off us.',
        },
        {
          captain: 'H. Pandya',
          team: 'MI',
          quote:
            'We felt 178 was competitive, though the dew made gripping the ball tough in the final five overs.',
        },
      ],
      playerOfTheMatch: { name: 'S. Dube', summary: '66* (35)', avatarUrl: '' },
      impactPlayers: {
        home: {
          in: { name: 'N. Dhir', role: 'All-rounder' },
          out: { name: 'A. Madhwal', role: 'Bowler' },
          innings: 1,
          over: '18.0',
          applied: true,
        },
        away: {
          in: { name: 'S. Dube', role: 'All-rounder' },
          out: { name: 'T. Deshpande', role: 'Bowler' },
          innings: 2,
          over: '4.3',
          applied: true,
        },
      },
      viewCount: 12640,
      startTime: new Date(now - 6 * HOUR_MS),
      venue: 'Wankhede Stadium, Mumbai',
      inningsScores: [
        { innings: 1, team: 'MI', runs: 178, wickets: 7, overs: 20, balls: 0, declared: false },
        { innings: 2, team: 'CSK', runs: 182, wickets: 5, overs: 19, balls: 2, declared: false },
      ],
      squads: {
        home: TEAM_SQUADS.MI.map((p) =>
          p.name === 'N. Dhir'
            ? { ...p, isImpactPlayer: true }
            : p.name === 'A. Madhwal'
            ? { ...p, isSubbedOut: true }
            : p
        ),
        away: TEAM_SQUADS.CSK.map((p) =>
          p.name === 'S. Dube'
            ? { ...p, isImpactPlayer: true }
            : p.name === 'T. Deshpande'
            ? { ...p, isSubbedOut: true }
            : p
        ),
      },
      scorecard: [
        {
          innings: 1,
          team: 'MI',
          batting: [
            { name: 'R. Sharma', dismissal: 'c Dhoni b Chahar', runs: 44, balls: 29, fours: 5, sixes: 2, sr: 151.7 },
            { name: 'I. Kishan', dismissal: 'b Pathirana', runs: 28, balls: 20, fours: 4, sixes: 1, sr: 140.0 },
            { name: 'S. Yadav', dismissal: 'c Jadeja b Thakur', runs: 52, balls: 31, fours: 6, sixes: 2, sr: 167.7 },
            { name: 'T. Varma', dismissal: 'c Gaikwad b Jadeja', runs: 21, balls: 18, fours: 2, sixes: 0, sr: 116.7 },
            { name: 'H. Pandya', dismissal: 'not out', runs: 19, balls: 12, fours: 1, sixes: 1, sr: 158.3 },
            { name: 'T. David', dismissal: 'b Pathirana', runs: 6, balls: 7, fours: 0, sixes: 0, sr: 85.7 },
            { name: 'N. Dhir', dismissal: 'not out', runs: 0, balls: 3, fours: 0, sixes: 0, sr: 0, isImpactPlayer: true },
          ],
          bowling: [
            { name: 'D. Chahar', overs: '4.0', maidens: 0, runs: 34, wickets: 1, econ: 8.5 },
            { name: 'T. Deshpande', overs: '4.0', maidens: 0, runs: 41, wickets: 1, econ: 10.25, isSubbedOut: true },
            { name: 'R. Jadeja', overs: '4.0', maidens: 0, runs: 29, wickets: 1, econ: 7.25 },
            { name: 'M. Pathirana', overs: '4.0', maidens: 0, runs: 32, wickets: 3, econ: 8.0 },
            { name: 'S. Thakur', overs: '4.0', maidens: 0, runs: 39, wickets: 1, econ: 9.75 },
          ],
          extras: { total: 8, detail: '(b 0, lb 3, w 4, nb 1)' },
          fallOfWickets: [
            { wicket: 1, score: 58, over: '6.2', batter: 'I. Kishan' },
            { wicket: 2, score: 94, over: '10.4', batter: 'R. Sharma' },
            { wicket: 3, score: 138, over: '15.1', batter: 'T. Varma' },
            { wicket: 4, score: 156, over: '17.3', batter: 'S. Yadav' },
          ],
          yetToBat: ['J. Bumrah', 'G. Coetzee', 'P. Chawla'],
        },
        {
          innings: 2,
          team: 'CSK',
          batting: [
            { name: 'R. Gaikwad', dismissal: 'c Kishan b Bumrah', runs: 36, balls: 24, fours: 5, sixes: 1, sr: 150.0 },
            { name: 'R. Ravindra', dismissal: 'lbw b Coetzee', runs: 22, balls: 17, fours: 3, sixes: 0, sr: 129.4 },
            { name: 'S. Dube', dismissal: 'not out', runs: 66, balls: 35, fours: 4, sixes: 5, sr: 188.6, isImpactPlayer: true },
            { name: 'D. Mitchell', dismissal: 'b Chawla', runs: 18, balls: 15, fours: 2, sixes: 0, sr: 120.0 },
            { name: 'R. Jadeja', dismissal: 'c Pandya b Bumrah', runs: 15, balls: 14, fours: 1, sixes: 0, sr: 107.1 },
            { name: 'MS Dhoni', dismissal: 'not out', runs: 16, balls: 7, fours: 1, sixes: 1, sr: 228.6 },
          ],
          bowling: [
            { name: 'J. Bumrah', overs: '4.0', maidens: 0, runs: 24, wickets: 2, econ: 6.0 },
            { name: 'G. Coetzee', overs: '4.0', maidens: 0, runs: 42, wickets: 1, econ: 10.5 },
            { name: 'P. Chawla', overs: '4.0', maidens: 0, runs: 35, wickets: 1, econ: 8.75 },
            { name: 'H. Pandya', overs: '4.0', maidens: 0, runs: 43, wickets: 1, econ: 10.75 },
            { name: 'A. Madhwal', overs: '3.2', maidens: 0, runs: 35, wickets: 0, econ: 10.5, isSubbedOut: true },
          ],
          extras: { total: 9, detail: '(b 1, lb 2, w 6, nb 0)' },
          fallOfWickets: [
            { wicket: 1, score: 42, over: '4.5', batter: 'R. Ravindra' },
            { wicket: 2, score: 78, over: '8.3', batter: 'R. Gaikwad' },
            { wicket: 3, score: 118, over: '13.1', batter: 'D. Mitchell' },
            { wicket: 4, score: 152, over: '16.5', batter: 'R. Jadeja' },
          ],
          yetToBat: ['A. Rahane', 'S. Thakur', 'D. Chahar', 'M. Pathirana'],
        },
      ],
      lastSeq: 0,
      lastSixBalls: ['1', '4', '0', '2', '6', '1'],
    },
    {
      matchId: 'completed-women-1',
      title: 'INDW vs SAW — 2nd T20I',
      series: 'South Africa Women Tour of India, 2026',
      category: 'Women',
      teams: { home: 'INDW', away: 'SAW' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'INDW',
      score: { runs: 161, wickets: 3, overs: 18, balls: 1 },
      target: 158,
      resultSummary: 'INDW won by 7 wickets',
      toss: { winner: 'INDW', decision: 'Bowling' },
      playerOfTheMatch: { name: 'S. Mandhana', summary: '74* (49)', avatarUrl: '' },
      viewCount: 8450,
      startTime: new Date(now - 12 * HOUR_MS),
      venue: 'M. A. Chidambaram Stadium, Chennai',
      inningsScores: [
        { innings: 1, team: 'SAW', runs: 157, wickets: 6, overs: 20, balls: 0, declared: false },
        { innings: 2, team: 'INDW', runs: 161, wickets: 3, overs: 18, balls: 1, declared: false },
      ],
      squads: { home: TEAM_SQUADS.INDW, away: TEAM_SQUADS.SAW },
      scorecard: [
        {
          innings: 1,
          team: 'SAW',
          batting: [
            { name: 'L. Wolvaardt', dismissal: 'c Kaur b Sharma', runs: 54, balls: 42, fours: 7, sixes: 1, sr: 128.6 },
            { name: 'T. Brits', dismissal: 'b Thakur', runs: 31, balls: 26, fours: 4, sixes: 0, sr: 119.2 },
            { name: 'M. Kapp', dismissal: 'not out', runs: 39, balls: 27, fours: 4, sixes: 1, sr: 144.4 },
            { name: 'C. Tryon', dismissal: 'not out', runs: 22, balls: 15, fours: 2, sixes: 1, sr: 146.7 },
          ],
          bowling: [
            { name: 'D. Sharma', overs: '4.0', maidens: 0, runs: 26, wickets: 2, econ: 6.5 },
            { name: 'R. Singh Thakur', overs: '4.0', maidens: 0, runs: 31, wickets: 2, econ: 7.75 },
          ],
          extras: { total: 11, detail: '(b 1, lb 2, w 7, nb 1)' },
          fallOfWickets: [{ wicket: 1, score: 56, over: '6.4', batter: 'T. Brits' }],
          yetToBat: ['S. Luus', 'N. de Klerk', 'S. Jafta'],
        },
        {
          innings: 2,
          team: 'INDW',
          batting: [
            { name: 'S. Mandhana', dismissal: 'not out', runs: 74, balls: 49, fours: 9, sixes: 2, sr: 151.0 },
            { name: 'S. Verma', dismissal: 'b Kapp', runs: 29, balls: 19, fours: 4, sixes: 1, sr: 152.6 },
            { name: 'J. Rodrigues', dismissal: 'c Brits b Mlaba', runs: 26, balls: 21, fours: 3, sixes: 0, sr: 123.8 },
            { name: 'H. Kaur', dismissal: 'not out', runs: 24, balls: 20, fours: 2, sixes: 1, sr: 120.0 },
          ],
          bowling: [
            { name: 'M. Kapp', overs: '4.0', maidens: 0, runs: 28, wickets: 1, econ: 7.0 },
            { name: 'N. Mlaba', overs: '4.0', maidens: 0, runs: 33, wickets: 1, econ: 8.25 },
          ],
          extras: { total: 8, detail: '(b 0, lb 2, w 6, nb 0)' },
          fallOfWickets: [{ wicket: 1, score: 48, over: '5.1', batter: 'S. Verma' }],
          yetToBat: ['R. Ghosh', 'D. Sharma', 'P. Vastrakar'],
        },
      ],
      lastSeq: 0,
      lastSixBalls: ['1', '4', '1', '0', '6', '4'],
    },
    {
      matchId: 'completed-odi-1',
      title: 'IND vs ENG — 3rd ODI',
      series: 'England Tour of India, 2026',
      category: 'International',
      teams: { home: 'IND', away: 'ENG' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'ENG',
      score: { runs: 272, wickets: 10, overs: 47, balls: 4 },
      target: 315,
      resultSummary: 'IND won by 42 runs',
      playerOfTheMatch: { name: 'S. Gill', summary: '112 (101)', avatarUrl: '' },
      viewCount: 9840,
      startTime: new Date(now - DAY_MS),
      venue: 'Narendra Modi Stadium, Ahmedabad',
      inningsScores: [
        { innings: 1, team: 'IND', runs: 314, wickets: 6, overs: 50, balls: 0, declared: false },
        { innings: 2, team: 'ENG', runs: 272, wickets: 10, overs: 47, balls: 4, declared: false },
      ],
      squads: { home: TEAM_SQUADS.IND, away: TEAM_SQUADS.ENG },
      scorecard: [
        {
          innings: 1,
          team: 'IND',
          batting: [
            { name: 'R. Sharma', dismissal: 'c Salt b Archer', runs: 46, balls: 41, fours: 6, sixes: 2, sr: 112.2 },
            { name: 'S. Gill', dismissal: 'c Root b Rashid', runs: 112, balls: 101, fours: 12, sixes: 2, sr: 110.9 },
            { name: 'V. Kohli', dismissal: 'b Wood', runs: 64, balls: 70, fours: 5, sixes: 1, sr: 91.4 },
            { name: 'R. Pant', dismissal: 'c Buttler b Rashid', runs: 41, balls: 34, fours: 4, sixes: 1, sr: 120.6 },
            { name: 'H. Pandya', dismissal: 'not out', runs: 33, balls: 24, fours: 2, sixes: 2, sr: 137.5 },
          ],
          bowling: [
            { name: 'J. Archer', overs: '10.0', maidens: 1, runs: 58, wickets: 2, econ: 5.8 },
            { name: 'M. Wood', overs: '10.0', maidens: 0, runs: 67, wickets: 1, econ: 6.7 },
            { name: 'A. Rashid', overs: '10.0', maidens: 0, runs: 54, wickets: 2, econ: 5.4 },
            { name: 'G. Atkinson', overs: '10.0', maidens: 0, runs: 64, wickets: 1, econ: 6.4 },
          ],
          extras: { total: 18, detail: '(b 2, lb 5, w 10, nb 1)' },
          fallOfWickets: [
            { wicket: 1, score: 78, over: '12.4', batter: 'R. Sharma' },
            { wicket: 2, score: 192, over: '32.1', batter: 'V. Kohli' },
            { wicket: 3, score: 246, over: '41.3', batter: 'S. Gill' },
          ],
        },
        {
          innings: 2,
          team: 'ENG',
          batting: [
            { name: 'P. Salt', dismissal: 'b Bumrah', runs: 38, balls: 29, fours: 5, sixes: 1, sr: 131.0 },
            { name: 'B. Duckett', dismissal: 'c Pant b Bumrah', runs: 24, balls: 28, fours: 3, sixes: 0, sr: 85.7 },
            { name: 'J. Root', dismissal: 'lbw b Yadav', runs: 78, balls: 89, fours: 7, sixes: 0, sr: 87.6 },
            { name: 'H. Brook', dismissal: 'c Kohli b Patel', runs: 49, balls: 46, fours: 4, sixes: 2, sr: 106.5 },
            { name: 'J. Buttler', dismissal: 'b Yadav', runs: 36, balls: 34, fours: 3, sixes: 1, sr: 105.9 },
          ],
          bowling: [
            { name: 'J. Bumrah', overs: '9.4', maidens: 1, runs: 41, wickets: 3, econ: 4.24 },
            { name: 'A. Singh', overs: '9.0', maidens: 0, runs: 59, wickets: 2, econ: 6.56 },
            { name: 'K. Yadav', overs: '10.0', maidens: 0, runs: 52, wickets: 3, econ: 5.2 },
            { name: 'A. Patel', overs: '10.0', maidens: 0, runs: 48, wickets: 2, econ: 4.8 },
          ],
          extras: { total: 14, detail: '(b 0, lb 4, w 9, nb 1)' },
          fallOfWickets: [
            { wicket: 1, score: 54, over: '8.2', batter: 'P. Salt' },
            { wicket: 2, score: 71, over: '11.5', batter: 'B. Duckett' },
            { wicket: 3, score: 164, over: '27.4', batter: 'H. Brook' },
          ],
        },
      ],
      lastSeq: 0,
      lastSixBalls: ['0', '1', 'W', '4', '0', 'W'],
    },
    {
      matchId: 'completed-test-1',
      title: 'IND vs AUS — 4th Test',
      series: 'Border-Gavaskar Trophy, 2026',
      teams: { home: 'IND', away: 'AUS' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'completed',
      innings: 4,
      currentDay: 5,
      currentSession: 'Afternoon',
      battingTeam: 'IND',
      score: { runs: 248, wickets: 4, overs: 68, balls: 3 },
      target: 245,
      resultSummary: 'IND won by 6 wickets',
      playerOfTheMatch: { name: 'J. Bumrah', summary: '8/104 Match Figures', avatarUrl: '' },
      viewCount: 15210,
      startTime: new Date(now - 3 * DAY_MS),
      venue: 'Melbourne Cricket Ground, Melbourne',
      inningsScores: [
        { innings: 1, team: 'AUS', runs: 342, wickets: 10, overs: 104, balls: 2, declared: false },
        { innings: 2, team: 'IND', runs: 389, wickets: 10, overs: 118, balls: 5, declared: false },
        { innings: 3, team: 'AUS', runs: 291, wickets: 10, overs: 88, balls: 1, declared: false },
        { innings: 4, team: 'IND', runs: 248, wickets: 4, overs: 68, balls: 3, declared: false },
      ],
      squads: { home: TEAM_SQUADS.IND, away: TEAM_SQUADS.AUS },
      scorecard: [
        {
          innings: 1,
          team: 'AUS',
          batting: [
            { name: 'T. Head', dismissal: 'b Bumrah', runs: 88, balls: 112, fours: 11, sixes: 1, sr: 78.6 },
            { name: 'S. Smith', dismissal: 'c Pant b Jadeja', runs: 104, balls: 185, fours: 12, sixes: 0, sr: 56.2 },
            { name: 'M. Marsh', dismissal: 'lbw b Bumrah', runs: 47, balls: 74, fours: 6, sixes: 1, sr: 63.5 },
          ],
          bowling: [
            { name: 'J. Bumrah', overs: '26.2', maidens: 6, runs: 62, wickets: 5, econ: 2.35 },
            { name: 'R. Jadeja', overs: '28.0', maidens: 5, runs: 79, wickets: 3, econ: 2.82 },
          ],
          extras: { total: 14, detail: '(b 4, lb 6, w 2, nb 2)' },
          fallOfWickets: [{ wicket: 1, score: 132, over: '34.2', batter: 'T. Head' }],
        },
        {
          innings: 2,
          team: 'IND',
          batting: [
            { name: 'S. Gill', dismissal: 'c Inglis b Cummins', runs: 92, balls: 158, fours: 10, sixes: 0, sr: 58.2 },
            { name: 'V. Kohli', dismissal: 'b Starc', runs: 118, balls: 204, fours: 13, sixes: 0, sr: 57.8 },
            { name: 'R. Pant', dismissal: 'c Smith b Zampa', runs: 64, balls: 71, fours: 7, sixes: 2, sr: 90.1 },
          ],
          bowling: [
            { name: 'P. Cummins', overs: '29.0', maidens: 7, runs: 84, wickets: 4, econ: 2.9 },
            { name: 'M. Starc', overs: '27.5', maidens: 4, runs: 96, wickets: 3, econ: 3.45 },
          ],
          extras: { total: 19, detail: '(b 6, lb 8, w 1, nb 4)' },
          fallOfWickets: [{ wicket: 1, score: 156, over: '46.1', batter: 'S. Gill' }],
        },
        {
          innings: 3,
          team: 'AUS',
          batting: [
            { name: 'T. Head', dismissal: 'c Gill b Bumrah', runs: 76, balls: 94, fours: 9, sixes: 1, sr: 80.9 },
            { name: 'S. Smith', dismissal: 'b Jadeja', runs: 58, balls: 116, fours: 6, sixes: 0, sr: 50.0 },
          ],
          bowling: [
            { name: 'J. Bumrah', overs: '21.1', maidens: 5, runs: 42, wickets: 3, econ: 1.98 },
            { name: 'R. Jadeja', overs: '24.0', maidens: 4, runs: 68, wickets: 4, econ: 2.83 },
          ],
          extras: { total: 11, detail: '(b 2, lb 5, w 1, nb 3)' },
          fallOfWickets: [{ wicket: 1, score: 108, over: '28.4', batter: 'T. Head' }],
        },
        {
          innings: 4,
          team: 'IND',
          batting: [
            { name: 'R. Sharma', dismissal: 'c Smith b Cummins', runs: 48, balls: 82, fours: 6, sixes: 0, sr: 58.5 },
            { name: 'S. Gill', dismissal: 'not out', runs: 84, balls: 141, fours: 9, sixes: 0, sr: 59.6 },
            { name: 'R. Pant', dismissal: 'not out', runs: 56, balls: 58, fours: 6, sixes: 2, sr: 96.6 },
          ],
          bowling: [
            { name: 'P. Cummins', overs: '19.0', maidens: 3, runs: 62, wickets: 2, econ: 3.26 },
            { name: 'M. Starc', overs: '16.3', maidens: 2, runs: 69, wickets: 2, econ: 4.18 },
          ],
          extras: { total: 12, detail: '(b 3, lb 6, w 1, nb 2)' },
          fallOfWickets: [{ wicket: 1, score: 94, over: '26.2', batter: 'R. Sharma' }],
        },
      ],
      lastSeq: 0,
      lastSixBalls: ['0', '0', '1', '0', '4', '4'],
    },
    {
      matchId: 'upcoming-t20-1',
      title: 'IND vs SA — 1st T20I',
      series: 'South Africa Tour of India, 2026',
      teams: { home: 'IND', away: 'SA' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'IND',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 5410,
      startTime: new Date(now + 2 * HOUR_MS),
      venue: 'M. Chinnaswamy Stadium, Bengaluru',
      inningsScores: [],
      squads: { home: TEAM_SQUADS.IND, away: TEAM_SQUADS.SA },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-odi-1',
      title: 'AUS vs NZ — 1st ODI',
      series: 'New Zealand Tour of Australia, 2026',
      teams: { home: 'AUS', away: 'NZ' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'AUS',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 3820,
      startTime: new Date(now + DAY_MS),
      venue: 'Sydney Cricket Ground, Sydney',
      inningsScores: [],
      squads: { home: TEAM_SQUADS.AUS, away: TEAM_SQUADS.NZ },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-test-1',
      title: 'ENG vs IND — 1st Test',
      series: 'India Tour of England, 2026',
      teams: { home: 'ENG', away: 'IND' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'upcoming',
      innings: 1,
      currentDay: 1,
      currentSession: 'Morning',
      battingTeam: 'ENG',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 7190,
      startTime: new Date(now + 3 * DAY_MS),
      venue: "Lord's Cricket Ground, London",
      inningsScores: [],
      squads: { home: TEAM_SQUADS.ENG, away: TEAM_SQUADS.IND },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-t20-2',
      title: 'RCB vs KKR — T20 Showdown',
      series: 'Indian T20 League Classics, 2026',
      category: 'League',
      teams: { home: 'RCB', away: 'KKR' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      currentDay: 1,
      currentSession: '',
      battingTeam: 'RCB',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 6430,
      startTime: new Date(now + 5 * DAY_MS),
      venue: 'Eden Gardens, Kolkata',
      inningsScores: [],
      squads: { home: TEAM_SQUADS.RCB, away: TEAM_SQUADS.KKR },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'completed-domestic-1',
      title: 'MUM vs DEL — Ranji Trophy Quarter-Final',
      series: 'Ranji Trophy Elite, 2026',
      category: 'Domestic',
      teams: { home: 'MUM', away: 'DEL' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'completed',
      innings: 4,
      currentDay: 4,
      currentSession: 'Afternoon',
      battingTeam: 'MUM',
      score: { runs: 194, wickets: 3, overs: 52, balls: 4 },
      target: 191,
      resultSummary: 'Mumbai won by 7 wickets',
      toss: { winner: 'DEL', decision: 'Batting' },
      playerOfTheMatch: { name: 'A. Rahane', summary: '98 & 64*', avatarUrl: '' },
      viewCount: 4120,
      startTime: new Date(now - 2 * DAY_MS),
      venue: 'Wankhede Stadium, Mumbai',
      inningsScores: [
        { innings: 1, team: 'DEL', runs: 284, wickets: 10, overs: 82, balls: 3, declared: false },
        { innings: 2, team: 'MUM', runs: 312, wickets: 10, overs: 91, balls: 1, declared: false },
        { innings: 3, team: 'DEL', runs: 218, wickets: 10, overs: 66, balls: 2, declared: false },
        { innings: 4, team: 'MUM', runs: 194, wickets: 3, overs: 52, balls: 4, declared: false },
      ],
      squads: { home: TEAM_SQUADS.MI.slice(0, 11), away: TEAM_SQUADS.CSK.slice(0, 11) },
      scorecard: [
        {
          innings: 1,
          team: 'DEL',
          batting: [
            { name: 'R. Pant', dismissal: 'b Thakur', runs: 68, balls: 82, fours: 9, sixes: 1, sr: 82.9 },
            { name: 'H. Rana', dismissal: 'not out', runs: 41, balls: 55, fours: 5, sixes: 1, sr: 74.5 },
          ],
          bowling: [
            { name: 'S. Thakur', overs: '22.3', maidens: 4, runs: 64, wickets: 4, econ: 2.84 },
            { name: 'T. Deshpande', overs: '19.0', maidens: 3, runs: 58, wickets: 3, econ: 3.05 },
          ],
          extras: { total: 10, detail: '(b 2, lb 4, w 2, nb 2)' },
          fallOfWickets: [{ wicket: 1, score: 112, over: '32.4', batter: 'R. Pant' }],
          yetToBat: [],
        },
        {
          innings: 2,
          team: 'MUM',
          batting: [
            { name: 'A. Rahane', dismissal: 'c Pant b Rana', runs: 98, balls: 146, fours: 12, sixes: 1, sr: 67.1, isCaptain: true },
            { name: 'S. Dube', dismissal: 'not out', runs: 64, balls: 78, fours: 7, sixes: 2, sr: 82.1 },
          ],
          bowling: [
            { name: 'H. Rana', overs: '24.1', maidens: 4, runs: 72, wickets: 4, econ: 2.98 },
          ],
          extras: { total: 12, detail: '(b 4, lb 5, w 1, nb 2)' },
          fallOfWickets: [{ wicket: 1, score: 184, over: '52.0', batter: 'A. Rahane' }],
          yetToBat: [],
        },
      ],
      lastSeq: 0,
      lastSixBalls: ['0', '1', '4', '0', '1', '4'],
    },
  ];
}

export async function ensureDemoMatch() {
  const now = Date.now();
  const seeds = buildSeedMatches(now);

  await Promise.all(
    seeds.map((doc) =>
      Match.findOneAndUpdate(
        { matchId: doc.matchId },
        { $setOnInsert: doc },
        { upsert: true, returnDocument: 'after' }
      )
    )
  );

  // Backfill rich detail fields if matches existed from an earlier step
  for (const seed of seeds) {
    const existing = await Match.findOne({ matchId: seed.matchId });
    if (!existing) continue;

    let dirty = false;
    if (!existing.series) {
      existing.series = seed.series;
      dirty = true;
    }
    if (!existing.category && seed.category) {
      existing.category = seed.category;
      dirty = true;
    } else if (seed.category === 'League' && existing.category !== 'League') {
      existing.category = 'League';
      dirty = true;
    }
    if (!existing.toss?.winner && seed.toss?.winner) {
      existing.toss = seed.toss;
      dirty = true;
    }
    if (!existing.preview && seed.preview) {
      existing.preview = seed.preview;
      dirty = true;
    }
    if (!existing.captainQuotes?.length && seed.captainQuotes?.length) {
      existing.captainQuotes = seed.captainQuotes;
      dirty = true;
    }
    if (!existing.viewCount && seed.viewCount) {
      existing.viewCount = seed.viewCount;
      dirty = true;
    }
    if (!existing.squads?.home?.length) {
      existing.squads = seed.squads;
      dirty = true;
    }
    if (seed.impactPlayers && !existing.impactPlayers?.home?.applied) {
      existing.impactPlayers = seed.impactPlayers;
      existing.squads = seed.squads;
      existing.scorecard = seed.scorecard;
      existing.preview = seed.preview || existing.preview;
      dirty = true;
    }
    if (seed.status === 'completed' && !existing.scorecard?.length) {
      existing.scorecard = seed.scorecard;
      existing.playerOfTheMatch = seed.playerOfTheMatch;
      dirty = true;
    }
    if (seed.matchId === 'demo' && (!existing.format || existing.oversLimit === undefined)) {
      existing.format = 'T20';
      existing.oversLimit = 20;
      existing.totalInnings = 2;
      dirty = true;
    }
    if (seed.status === 'upcoming') {
      const currentStart = existing.startTime ? new Date(existing.startTime).getTime() : 0;
      if (!currentStart || currentStart <= now) {
        existing.startTime = seed.startTime;
        dirty = true;
      }
    }
    if (dirty) {
      await existing.save();
    }
  }

  return Match.findOne({ matchId: 'demo' });
}
