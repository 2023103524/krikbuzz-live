import { Match } from '../models/Match.js';
import { hasAllowedStartMinute, makeRealisticMatchTime } from '../utils/matchTime.js';
import {
  buildConsistentInnings,
  makeInningsScore,
  validateCompletedMatchIntegrity,
} from '../utils/scorecardBuilder.js';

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
  MUM: [
    { name: 'P. Shaw', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'Y. Jaiswal', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'A. Rahane', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'S. Iyer', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'S. Yadav', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'S. Dube', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'H. Tamore', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'S. Thakur', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'T. Kotian', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'S. Mulani', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'T. Deshpande', role: 'Bowler', isCaptain: false, isKeeper: false },
  ],
  DEL: [
    { name: 'P. Arya', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'Y. Dhull', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'A. Badoni', role: 'Batter', isCaptain: true, isKeeper: false },
    { name: 'R. Pant', role: 'Wicketkeeper', isCaptain: false, isKeeper: true },
    { name: 'S. Rawat', role: 'Batter', isCaptain: false, isKeeper: false },
    { name: 'L. Yadav', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'H. Shokeen', role: 'All-rounder', isCaptain: false, isKeeper: false },
    { name: 'H. Rana', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'N. Saini', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'I. Sharma', role: 'Bowler', isCaptain: false, isKeeper: false },
    { name: 'S. Sharma', role: 'Bowler', isCaptain: false, isKeeper: false },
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

export function buildSeedMatches(now = Date.now()) {
  const miImpactSquad = TEAM_SQUADS.MI.map((p) =>
    p.name === 'N. Dhir'
      ? { ...p, isImpactPlayer: true }
      : p.name === 'A. Madhwal'
      ? { ...p, isSubbedOut: true }
      : p
  );
  const cskImpactSquad = TEAM_SQUADS.CSK.map((p) =>
    p.name === 'S. Dube'
      ? { ...p, isImpactPlayer: true }
      : p.name === 'T. Deshpande'
      ? { ...p, isSubbedOut: true }
      : p
  );

  const miCskInn1 = buildConsistentInnings({
    innings: 1,
    teamCode: 'MI',
    format: 'T20',
    totalRuns: 178,
    wicketsFallen: 7,
    oversStr: '20.0',
    battingSquad: miImpactSquad,
    bowlingSquad: cskImpactSquad,
    standoutBatters: [
      { name: 'R. Sharma', runs: 44, balls: 29 },
      { name: 'I. Kishan', runs: 28, balls: 20 },
      { name: 'S. Yadav', runs: 52, balls: 31 },
      { name: 'T. Varma', runs: 21, balls: 18 },
      { name: 'H. Pandya', runs: 19, balls: 12, notOut: true },
      { name: 'T. David', runs: 5, balls: 6 },
      { name: 'N. Dhir', runs: 0, balls: 3, notOut: true, isImpactPlayer: true },
    ],
    standoutBowlers: [
      { name: 'D. Chahar', overs: '4.0', runs: 34, wickets: 1 },
      { name: 'T. Deshpande', overs: '4.0', runs: 41, wickets: 1, isSubbedOut: true },
      { name: 'R. Jadeja', overs: '4.0', runs: 29, wickets: 1 },
      { name: 'M. Pathirana', overs: '4.0', runs: 32, wickets: 3 },
      { name: 'S. Thakur', overs: '4.0', runs: 39, wickets: 1 },
    ],
    extrasPreset: { b: 0, lb: 3, w: 4, nb: 1 },
  });
  const miCskInn2 = buildConsistentInnings({
    innings: 2,
    teamCode: 'CSK',
    format: 'T20',
    totalRuns: 182,
    wicketsFallen: 5,
    oversStr: '19.2',
    battingSquad: cskImpactSquad,
    bowlingSquad: miImpactSquad,
    standoutBatters: [
      { name: 'R. Gaikwad', runs: 36, balls: 24 },
      { name: 'R. Ravindra', runs: 22, balls: 17 },
      { name: 'S. Dube', runs: 66, balls: 35, notOut: true, isImpactPlayer: true },
      { name: 'D. Mitchell', runs: 18, balls: 15 },
      { name: 'R. Jadeja', runs: 14, balls: 13 },
      { name: 'MS Dhoni', runs: 16, balls: 7, notOut: true },
    ],
    standoutBowlers: [
      { name: 'J. Bumrah', overs: '4.0', runs: 24, wickets: 2 },
      { name: 'G. Coetzee', overs: '4.0', runs: 42, wickets: 1 },
      { name: 'P. Chawla', overs: '4.0', runs: 35, wickets: 1 },
      { name: 'H. Pandya', overs: '4.0', runs: 43, wickets: 1 },
      { name: 'A. Madhwal', overs: '3.2', runs: 35, wickets: 0, isSubbedOut: true },
    ],
    extrasPreset: { b: 1, lb: 2, w: 6, nb: 0 },
  });

  const indwSawInn1 = buildConsistentInnings({
    innings: 1,
    teamCode: 'SAW',
    format: 'T20',
    totalRuns: 157,
    wicketsFallen: 6,
    oversStr: '20.0',
    battingSquad: TEAM_SQUADS.SAW,
    bowlingSquad: TEAM_SQUADS.INDW,
    standoutBatters: [
      { name: 'L. Wolvaardt', runs: 54, balls: 42 },
      { name: 'T. Brits', runs: 31, balls: 26 },
      { name: 'M. Kapp', runs: 39, balls: 27, notOut: true },
      { name: 'C. Tryon', runs: 18, balls: 12, notOut: true },
    ],
    standoutBowlers: [
      { name: 'D. Sharma', overs: '4.0', runs: 26, wickets: 2 },
      { name: 'R. Singh Thakur', overs: '4.0', runs: 31, wickets: 2 },
    ],
    extrasPreset: { b: 1, lb: 2, w: 7, nb: 1 },
  });
  const indwSawInn2 = buildConsistentInnings({
    innings: 2,
    teamCode: 'INDW',
    format: 'T20',
    totalRuns: 161,
    wicketsFallen: 3,
    oversStr: '18.1',
    battingSquad: TEAM_SQUADS.INDW,
    bowlingSquad: TEAM_SQUADS.SAW,
    standoutBatters: [
      { name: 'S. Mandhana', runs: 74, balls: 49, notOut: true },
      { name: 'S. Verma', runs: 29, balls: 19 },
      { name: 'J. Rodrigues', runs: 26, balls: 21 },
      { name: 'H. Kaur', runs: 18, balls: 15, notOut: true },
    ],
    standoutBowlers: [
      { name: 'M. Kapp', overs: '4.0', runs: 28, wickets: 1 },
      { name: 'N. Mlaba', overs: '4.0', runs: 33, wickets: 1 },
    ],
    extrasPreset: { b: 0, lb: 2, w: 6, nb: 0 },
  });

  const indEngInn1 = buildConsistentInnings({
    innings: 1,
    teamCode: 'IND',
    format: 'ODI',
    totalRuns: 314,
    wicketsFallen: 6,
    oversStr: '50.0',
    battingSquad: TEAM_SQUADS.IND,
    bowlingSquad: TEAM_SQUADS.ENG,
    standoutBatters: [
      { name: 'R. Sharma', runs: 46, balls: 41 },
      { name: 'S. Gill', runs: 112, balls: 101 },
      { name: 'V. Kohli', runs: 64, balls: 70 },
      { name: 'R. Pant', runs: 41, balls: 34 },
      { name: 'H. Pandya', runs: 28, balls: 20, notOut: true },
    ],
    standoutBowlers: [
      { name: 'J. Archer', overs: '10.0', runs: 58, wickets: 2 },
      { name: 'M. Wood', overs: '10.0', runs: 67, wickets: 1 },
      { name: 'A. Rashid', overs: '10.0', runs: 54, wickets: 2 },
      { name: 'G. Atkinson', overs: '10.0', runs: 64, wickets: 1 },
    ],
    extrasPreset: { b: 2, lb: 5, w: 10, nb: 1 },
  });
  const indEngInn2 = buildConsistentInnings({
    innings: 2,
    teamCode: 'ENG',
    format: 'ODI',
    totalRuns: 272,
    wicketsFallen: 10,
    oversStr: '47.4',
    battingSquad: TEAM_SQUADS.ENG,
    bowlingSquad: TEAM_SQUADS.IND,
    standoutBatters: [
      { name: 'P. Salt', runs: 38, balls: 29 },
      { name: 'B. Duckett', runs: 24, balls: 28 },
      { name: 'J. Root', runs: 78, balls: 89 },
      { name: 'H. Brook', runs: 49, balls: 46 },
      { name: 'J. Buttler', runs: 36, balls: 34 },
    ],
    standoutBowlers: [
      { name: 'J. Bumrah', overs: '9.4', runs: 41, wickets: 3 },
      { name: 'A. Singh', overs: '9.0', runs: 59, wickets: 2 },
      { name: 'K. Yadav', overs: '10.0', runs: 52, wickets: 3 },
      { name: 'A. Patel', overs: '10.0', runs: 48, wickets: 2 },
    ],
    extrasPreset: { b: 0, lb: 4, w: 9, nb: 1 },
  });

  const bgtInn1 = buildConsistentInnings({
    innings: 1,
    teamCode: 'AUS',
    format: 'TEST',
    totalRuns: 342,
    wicketsFallen: 10,
    oversStr: '104.2',
    battingSquad: TEAM_SQUADS.AUS,
    bowlingSquad: TEAM_SQUADS.IND,
    standoutBatters: [
      { name: 'T. Head', runs: 88, balls: 112 },
      { name: 'S. Smith', runs: 104, balls: 185 },
      { name: 'M. Marsh', runs: 47, balls: 74 },
    ],
    standoutBowlers: [
      { name: 'J. Bumrah', overs: '26.2', runs: 62, wickets: 5 },
      { name: 'R. Jadeja', overs: '28.0', runs: 79, wickets: 3 },
    ],
    extrasPreset: { b: 4, lb: 6, w: 2, nb: 2 },
  });
  const bgtInn2 = buildConsistentInnings({
    innings: 2,
    teamCode: 'IND',
    format: 'TEST',
    totalRuns: 389,
    wicketsFallen: 10,
    oversStr: '118.5',
    battingSquad: TEAM_SQUADS.IND,
    bowlingSquad: TEAM_SQUADS.AUS,
    standoutBatters: [
      { name: 'S. Gill', runs: 92, balls: 158 },
      { name: 'V. Kohli', runs: 118, balls: 204 },
      { name: 'R. Pant', runs: 64, balls: 71 },
    ],
    standoutBowlers: [
      { name: 'P. Cummins', overs: '29.0', runs: 84, wickets: 4 },
      { name: 'M. Starc', overs: '27.5', runs: 96, wickets: 3 },
    ],
    extrasPreset: { b: 6, lb: 8, w: 1, nb: 4 },
  });
  const bgtInn3 = buildConsistentInnings({
    innings: 3,
    teamCode: 'AUS',
    format: 'TEST',
    totalRuns: 291,
    wicketsFallen: 10,
    oversStr: '88.1',
    battingSquad: TEAM_SQUADS.AUS,
    bowlingSquad: TEAM_SQUADS.IND,
    standoutBatters: [
      { name: 'T. Head', runs: 76, balls: 94 },
      { name: 'S. Smith', runs: 58, balls: 116 },
    ],
    standoutBowlers: [
      { name: 'J. Bumrah', overs: '21.1', runs: 42, wickets: 3 },
      { name: 'R. Jadeja', overs: '24.0', runs: 68, wickets: 4 },
    ],
    extrasPreset: { b: 2, lb: 5, w: 1, nb: 3 },
  });
  const bgtInn4 = buildConsistentInnings({
    innings: 4,
    teamCode: 'IND',
    format: 'TEST',
    totalRuns: 248,
    wicketsFallen: 4,
    oversStr: '68.3',
    battingSquad: TEAM_SQUADS.IND,
    bowlingSquad: TEAM_SQUADS.AUS,
    standoutBatters: [
      { name: 'R. Sharma', runs: 48, balls: 82 },
      { name: 'S. Gill', runs: 84, balls: 141, notOut: true },
      { name: 'R. Pant', runs: 56, balls: 58, notOut: true },
    ],
    standoutBowlers: [
      { name: 'P. Cummins', overs: '19.0', runs: 62, wickets: 2 },
      { name: 'M. Starc', overs: '16.3', runs: 69, wickets: 2 },
    ],
    extrasPreset: { b: 3, lb: 6, w: 1, nb: 2 },
  });

  const ranjiInn1 = buildConsistentInnings({
    innings: 1,
    teamCode: 'DEL',
    format: 'TEST',
    totalRuns: 284,
    wicketsFallen: 10,
    oversStr: '82.3',
    battingSquad: TEAM_SQUADS.DEL,
    bowlingSquad: TEAM_SQUADS.MUM,
    standoutBatters: [
      { name: 'R. Pant', runs: 68, balls: 82 },
      { name: 'H. Rana', runs: 41, balls: 55, notOut: true },
    ],
    standoutBowlers: [
      { name: 'S. Thakur', overs: '22.3', runs: 64, wickets: 4 },
      { name: 'T. Deshpande', overs: '19.0', runs: 58, wickets: 3 },
    ],
    extrasPreset: { b: 2, lb: 4, w: 2, nb: 2 },
  });
  const ranjiInn2 = buildConsistentInnings({
    innings: 2,
    teamCode: 'MUM',
    format: 'TEST',
    totalRuns: 312,
    wicketsFallen: 10,
    oversStr: '91.1',
    battingSquad: TEAM_SQUADS.MUM,
    bowlingSquad: TEAM_SQUADS.DEL,
    standoutBatters: [
      { name: 'A. Rahane', runs: 98, balls: 146 },
      { name: 'S. Dube', runs: 64, balls: 78, notOut: true },
    ],
    standoutBowlers: [
      { name: 'H. Rana', overs: '24.1', runs: 72, wickets: 4 },
    ],
    extrasPreset: { b: 4, lb: 5, w: 1, nb: 2 },
  });
  const ranjiInn3 = buildConsistentInnings({
    innings: 3,
    teamCode: 'DEL',
    format: 'TEST',
    totalRuns: 218,
    wicketsFallen: 10,
    oversStr: '66.2',
    battingSquad: TEAM_SQUADS.DEL,
    bowlingSquad: TEAM_SQUADS.MUM,
    standoutBatters: [
      { name: 'R. Pant', runs: 54, balls: 67 },
      { name: 'A. Badoni', runs: 46, balls: 79 },
    ],
    standoutBowlers: [
      { name: 'S. Thakur', overs: '18.2', runs: 52, wickets: 4 },
      { name: 'S. Mulani', overs: '20.0', runs: 58, wickets: 3 },
    ],
    extrasPreset: { b: 2, lb: 3, w: 1, nb: 2 },
  });
  const ranjiInn4 = buildConsistentInnings({
    innings: 4,
    teamCode: 'MUM',
    format: 'TEST',
    totalRuns: 194,
    wicketsFallen: 3,
    oversStr: '52.4',
    battingSquad: TEAM_SQUADS.MUM,
    bowlingSquad: TEAM_SQUADS.DEL,
    standoutBatters: [
      { name: 'Y. Jaiswal', runs: 52, balls: 68 },
      { name: 'A. Rahane', runs: 64, balls: 92, notOut: true },
      { name: 'S. Iyer', runs: 41, balls: 58, notOut: true },
    ],
    standoutBowlers: [
      { name: 'H. Rana', overs: '14.4', runs: 51, wickets: 2 },
    ],
    extrasPreset: { b: 1, lb: 4, w: 1, nb: 1 },
  });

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
      startTime: makeRealisticMatchTime({ dayOffset: 0, istHour: 19, istMinute: 30, baseMs: now }),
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
      startTime: makeRealisticMatchTime({ dayOffset: -1, istHour: 19, istMinute: 30, baseMs: now }),
      venue: 'Wankhede Stadium, Mumbai',
      inningsScores: [makeInningsScore(miCskInn1), makeInningsScore(miCskInn2)],
      squads: {
        home: miImpactSquad,
        away: cskImpactSquad,
      },
      scorecard: [miCskInn1, miCskInn2],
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
      startTime: makeRealisticMatchTime({ dayOffset: -1, istHour: 19, istMinute: 0, baseMs: now }),
      venue: 'M. A. Chidambaram Stadium, Chennai',
      inningsScores: [makeInningsScore(indwSawInn1), makeInningsScore(indwSawInn2)],
      squads: { home: TEAM_SQUADS.INDW, away: TEAM_SQUADS.SAW },
      scorecard: [indwSawInn1, indwSawInn2],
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
      startTime: makeRealisticMatchTime({ dayOffset: -44, istHour: 13, istMinute: 30, baseMs: now }),
      venue: 'Narendra Modi Stadium, Ahmedabad',
      inningsScores: [makeInningsScore(indEngInn1), makeInningsScore(indEngInn2)],
      squads: { home: TEAM_SQUADS.IND, away: TEAM_SQUADS.ENG },
      scorecard: [indEngInn1, indEngInn2],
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
      startTime: makeRealisticMatchTime({ dayOffset: -23, istHour: 5, istMinute: 0, baseMs: now }),
      venue: 'Melbourne Cricket Ground, Melbourne',
      inningsScores: [
        makeInningsScore(bgtInn1),
        makeInningsScore(bgtInn2),
        makeInningsScore(bgtInn3),
        makeInningsScore(bgtInn4),
      ],
      squads: { home: TEAM_SQUADS.IND, away: TEAM_SQUADS.AUS },
      scorecard: [bgtInn1, bgtInn2, bgtInn3, bgtInn4],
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
      startTime: makeRealisticMatchTime({
        dayOffset: 9,
        istHour: 19,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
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
      series: 'New Zealand Tour of Australia, 2027',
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
      startTime: makeRealisticMatchTime({
        dayOffset: 3,
        istHour: 9,
        istMinute: 0,
        baseMs: now,
        ensureFuture: true,
      }),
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
      startTime: makeRealisticMatchTime({
        dayOffset: 16,
        istHour: 15,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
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
      startTime: makeRealisticMatchTime({
        dayOffset: 5,
        istHour: 19,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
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
      startTime: makeRealisticMatchTime({ dayOffset: -8, istHour: 9, istMinute: 30, baseMs: now }),
      venue: 'Wankhede Stadium, Mumbai',
      inningsScores: [
        makeInningsScore(ranjiInn1),
        makeInningsScore(ranjiInn2),
        makeInningsScore(ranjiInn3),
        makeInningsScore(ranjiInn4),
      ],
      squads: { home: TEAM_SQUADS.MUM, away: TEAM_SQUADS.DEL },
      scorecard: [ranjiInn1, ranjiInn2, ranjiInn3, ranjiInn4],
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
    if (seed.status === 'completed') {
      const check = validateCompletedMatchIntegrity([existing.toObject()]);
      if (!check.ok || !existing.scorecard?.length) {
        existing.squads = seed.squads;
        existing.inningsScores = seed.inningsScores;
        existing.scorecard = seed.scorecard;
        existing.score = seed.score;
        existing.target = seed.target;
        existing.resultSummary = seed.resultSummary;
        existing.playerOfTheMatch = seed.playerOfTheMatch;
        dirty = true;
      }
    }
    if (seed.matchId === 'demo' && (!existing.format || existing.oversLimit === undefined)) {
      existing.format = 'T20';
      existing.oversLimit = 20;
      existing.totalInnings = 2;
      dirty = true;
    }
    if (!hasAllowedStartMinute(existing.startTime)) {
      existing.startTime = seed.startTime;
      dirty = true;
    }
    if (existing.series !== seed.series) {
      existing.series = seed.series;
      dirty = true;
    }
    if (seed.matchId !== 'demo') {
      const existingTime = existing.startTime ? new Date(existing.startTime).getTime() : 0;
      if (Math.abs(existingTime - seed.startTime.getTime()) > 12 * HOUR_MS) {
        existing.startTime = seed.startTime;
        dirty = true;
      }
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
