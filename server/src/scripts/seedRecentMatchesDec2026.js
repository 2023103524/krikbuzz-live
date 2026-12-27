import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Match } from '../models/Match.js';
import { NewsArticle } from '../models/NewsArticle.js';
import { makeRealisticMatchTime } from '../utils/matchTime.js';
import {
  ballsToOvers,
  buildConsistentInnings,
  computeBoundaries,
  makeInningsScore,
  oversToBalls,
} from '../utils/scorecardBuilder.js';

function buildSquad(names, captainIdx = 0, keeperIdx = 1) {
  return names.map((name, idx) => ({
    name,
    role:
      idx === keeperIdx
        ? 'Wicketkeeper'
        : idx >= 7
        ? 'Bowler'
        : idx >= 5
        ? 'All-rounder'
        : 'Batter',
    isCaptain: idx === captainIdx,
    isKeeper: idx === keeperIdx,
  }));
}

const SQUADS = {
  THA: buildSquad(
    [
      'Chaloemwong Chatphaisan',
      'Akshaykumar Yadav',
      'Pattarapol Jirapatananukul',
      'Austin Lazarus',
      'Satarut Rungrueang',
      'Sorawat Desungnoen',
      'Nopphon Senamontree',
      'Sarawut Maliwan',
      'Chanchai Pengkumta',
      'Kamron Senamontree',
      'Khanitson Namchaikul',
    ],
    3,
    1
  ),
  UZB: buildSquad(
    [
      'Ali Mumtaz',
      'Ismailjon Mukhammadov',
      'Murodjon Mukhamedov',
      'Shokhrukh Kholmatov',
      'Syed Mansoor Syed',
      'Azizbek Tursunov',
      'Jamshidjon Karimov',
      'Javokhirbek Alimov',
      'Sherzodjon Nazarov',
      'Dilshodbek Akhmadov',
      'Farkhodjon Rakhimov',
    ],
    0,
    1
  ),
  IND: buildSquad(
    [
      'Rohit Sharma',
      'Shubman Gill',
      'Abhishek Sharma',
      'Virat Kohli',
      'Suryakumar Yadav',
      'Hardik Pandya',
      'Axar Patel',
      'Ishan Kishan',
      'Jasprit Bumrah',
      'Mohammed Siraj',
      'Arshdeep Singh',
    ],
    0,
    7
  ),
  SL: buildSquad(
    [
      'Pathum Nissanka',
      'Kusal Mendis',
      'Kamindu Mendis',
      'Charith Asalanka',
      'Sadeera Samarawickrama',
      'Dasun Shanaka',
      'Dunith Wellalage',
      'Wanindu Hasaranga',
      'Tharindu Ratnayake',
      'Maheesh Theekshana',
      'Asitha Fernando',
    ],
    3,
    1
  ),
  AUS: buildSquad(
    [
      'Usman Khawaja',
      'Sam Konstas',
      'Marnus Labuschagne',
      'Steve Smith',
      'Travis Head',
      'Mitchell Marsh',
      'Alex Carey',
      'Pat Cummins',
      'Mitchell Starc',
      'Nathan Lyon',
      'Scott Boland',
    ],
    7,
    6
  ),
  NZ: buildSquad(
    [
      'Tom Latham',
      'Devon Conway',
      'Kane Williamson',
      'Rachin Ravindra',
      'Daryl Mitchell',
      'Tom Blundell',
      'Glenn Phillips',
      'Nathan Smith',
      'Mitchell Santner',
      'Matt Henry',
      'Will O\'Rourke',
    ],
    0,
    5
  ),
  ENG: buildSquad(
    [
      'Zak Crawley',
      'Ben Duckett',
      'Ollie Pope',
      'Joe Root',
      'Harry Brook',
      'Ben Stokes',
      'Jamie Smith',
      'Gus Atkinson',
      'Brydon Carse',
      'Jofra Archer',
      'Shoaib Bashir',
    ],
    5,
    6
  ),
  SA: buildSquad(
    [
      'Aiden Markram',
      'Tony de Zorzi',
      'Marques Ackerman',
      'Temba Bavuma',
      'David Bedingham',
      'Kyle Verreynne',
      'Marco Jansen',
      'Keshav Maharaj',
      'Kagiso Rabada',
      'Anrich Nortje',
      'Lungi Ngidi',
    ],
    3,
    5
  ),
  BHR: buildSquad(
    [
      'Haider Butt',
      'Ahmer Bin Nasir',
      'Asif Ali',
      'Sohail Ahmed',
      'Junaid Aziz',
      'Shahbaz Badar',
      'Imran Anwar',
      'Sarfaraz Ali',
      'Rizwan Butt',
      'Ali Dawood',
      'Abdul Majid',
    ],
    0,
    5
  ),
  MDV: buildSquad(
    [
      'Ismail Ali',
      'Mohamed Rishwan',
      'Azyan Farhath',
      'Adam Nasif',
      'Umar Adam',
      'Hassan Rasheed',
      'Leem Shafeeg',
      'Janaka Malinda',
      'Ibrahim Rizan',
      'Mohamed Azzam',
      'Tharaka Ruwan',
    ],
    2,
    1
  ),
  BHU: buildSquad(
    [
      'Tenjin Rabgey',
      'Thinley Jamtsho',
      'Jigme Singye',
      'Suprit Pradhan',
      'Ranjung Mikyo Dorji',
      'Namgay Thinley',
      'Gakul Ghalley',
      'Tashi Phuntsho',
      'Karma Dorji',
      'Sonam Yeshey',
      'Tenzin Wangchuk',
    ],
    2,
    6
  ),
  MUM: buildSquad(
    [
      'P. Shaw',
      'Y. Jaiswal',
      'A. Rahane',
      'S. Iyer',
      'S. Yadav',
      'S. Dube',
      'H. Tamore',
      'S. Thakur',
      'T. Kotian',
      'S. Mulani',
      'T. Deshpande',
    ],
    2,
    6
  ),
  DEL: buildSquad(
    [
      'P. Arya',
      'Y. Dhull',
      'A. Badoni',
      'R. Pant',
      'S. Rawat',
      'L. Yadav',
      'H. Shokeen',
      'H. Rana',
      'N. Saini',
      'I. Sharma',
      'S. Sharma',
    ],
    2,
    3
  ),
  INDW: buildSquad(
    [
      'Smriti Mandhana',
      'Shafali Verma',
      'Harleen Deol',
      'Harmanpreet Kaur',
      'Jemimah Rodrigues',
      'Richa Ghosh',
      'Deepti Sharma',
      'Sayali Satghare',
      'Shree Charani',
      'Renuka Singh',
      'Arundhati Reddy',
    ],
    3,
    5
  ),
  SAW: buildSquad(
    [
      'Laura Wolvaardt',
      'Tazmin Brits',
      'Anneke Bosch',
      'Sune Luus',
      'Marizanne Kapp',
      'Chloe Tryon',
      'Nadine de Klerk',
      'Sinalo Jafta',
      'Nonkululeko Mlaba',
      'Ayabonga Khaka',
      'Masabata Klaas',
    ],
    0,
    7
  ),
  AUSW: buildSquad(
    [
      'Alyssa Healy',
      'Phoebe Litchfield',
      'Ellyse Perry',
      'Beth Mooney',
      'Tahlia McGrath',
      'Ashleigh Gardner',
      'Annabel Sutherland',
      'Georgia Wareham',
      'Alana King',
      'Megan Schutt',
      'Darcie Brown',
    ],
    0,
    0
  ),
  SLW: buildSquad(
    [
      'Vishmi Rajapaksha Gunaratne',
      'Chamari Athapaththu',
      'Harshitha Samarawickrama',
      'Kavisha Dilhari',
      'Nilakshi de Silva',
      'Anushka Sanjeewani',
      'Hasini Perera',
      'Oshadi Ranasinghe',
      'Sugandika Kumari',
      'Inoshi Priyadharshani',
      'Udeshika Prabodhani',
    ],
    1,
    5
  ),
  NZW: buildSquad(
    [
      'Suzie Bates',
      'Georgia Plimmer',
      'Amelia Kerr',
      'Sophie Devine',
      'Brooke Halliday',
      'Maddy Green',
      'Isabella Gaze',
      'Hannah Rowe',
      'Jess Kerr',
      'Eden Carson',
      'Fran Jonas',
    ],
    3,
    6
  ),
  BANW: buildSquad(
    [
      'Murshida Khatun',
      'Fargana Hoque',
      'Sharmin Akhter',
      'Nigar Sultana',
      'Sobhana Mostary',
      'Shorna Akter',
      'Ritu Moni',
      'Fahima Khatun',
      'Nahida Akter',
      'Marufa Akter',
      'Habiba Islam',
    ],
    3,
    3
  ),
  WIW: buildSquad(
    [
      'Hayley Matthews',
      'Qiana Joseph',
      'Stafanie Taylor',
      'Deandra Dottin',
      'Chinelle Henry',
      'Shemaine Campbelle',
      'Jannillea Glasgow',
      'Zaida James',
      'Afy Fletcher',
      'Karishma Ramharack',
      'Shamilia Connell',
    ],
    0,
    5
  ),
  PAKW: buildSquad(
    [
      'Muneeba Ali',
      'Ayesha Zafar',
      'Sidra Amin',
      'Aliya Riaz',
      'Nida Dar',
      'Fatima Sana',
      'Najiha Alvi',
      'Umm e Hani',
      'Diana Baig',
      'Nashra Sandhu',
      'Sadia Iqbal',
    ],
    5,
    6
  ),
};

export function buildRecentAndCompanionMatches() {
  const baseNow = Date.now();
  const matches = [];

  // 1. Thailand vs Uzbekistan — 2nd T20I (23 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'THA',
      format: 'T20',
      totalRuns: 216,
      wicketsFallen: 5,
      oversStr: '20.0',
      battingSquad: SQUADS.THA,
      bowlingSquad: SQUADS.UZB,
      standoutBatters: [{ name: 'Pattarapol Jirapatananukul', runs: 47, balls: 29 }],
      standoutBowlers: [{ name: 'Syed Mansoor Syed', overs: '3.0', runs: 46, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'UZB',
      format: 'T20',
      totalRuns: 97,
      wicketsFallen: 7,
      oversStr: '20.0',
      battingSquad: SQUADS.UZB,
      bowlingSquad: SQUADS.THA,
      standoutBatters: [{ name: 'Ali Mumtaz', runs: 52, balls: 57, notOut: true }],
      standoutBowlers: [{ name: 'Sarawut Maliwan', overs: '4.0', runs: 13, wickets: 2 }],
    });
    matches.push({
      matchId: 'recent-men-tha-uzb-2nd-t20i',
      title: 'THA vs UZB — 2nd T20I',
      series: 'Uzbekistan tour of Thailand 2026',
      category: 'International',
      teams: { home: 'THA', away: 'UZB' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'UZB',
      score: { runs: 97, wickets: 7, overs: 20, balls: 0 },
      target: 217,
      resultSummary: 'Thailand won by 119 runs',
      toss: { winner: 'Thailand', decision: 'Batting' },
      playerOfTheMatch: { name: 'Pattarapol Jirapatananukul', summary: '47 (29)' },
      preview:
        'Thailand posted a commanding total and restricted Uzbekistan to 97/7, extending their series lead to 2-0 in Bangkok.',
      viewCount: 18400,
      startTime: makeRealisticMatchTime({ dayOffset: -4, istHour: 12, istMinute: 0, baseMs: baseNow }),
      venue: 'Terdthai Cricket Ground, Bangkok',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.THA, away: SQUADS.UZB },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', 'W', '0', '2', '1'],
    });
  }

  // Companion for Uzbekistan tour of Thailand 2026 — 1st T20I (21 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'THA',
      format: 'T20',
      totalRuns: 178,
      wicketsFallen: 4,
      oversStr: '20.0',
      battingSquad: SQUADS.THA,
      bowlingSquad: SQUADS.UZB,
      standoutBatters: [{ name: 'Austin Lazarus', runs: 64, balls: 41 }],
      standoutBowlers: [{ name: 'Syed Mansoor Syed', overs: '4.0', runs: 32, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'UZB',
      format: 'T20',
      totalRuns: 121,
      wicketsFallen: 8,
      oversStr: '20.0',
      battingSquad: SQUADS.UZB,
      bowlingSquad: SQUADS.THA,
      standoutBatters: [{ name: 'Ali Mumtaz', runs: 39, balls: 34 }],
      standoutBowlers: [{ name: 'Sarawut Maliwan', overs: '4.0', runs: 18, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-men-tha-uzb-1st-t20i',
      title: 'THA vs UZB — 1st T20I',
      series: 'Uzbekistan tour of Thailand 2026',
      category: 'International',
      teams: { home: 'THA', away: 'UZB' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'UZB',
      score: { runs: 121, wickets: 8, overs: 20, balls: 0 },
      target: 179,
      resultSummary: 'Thailand won by 57 runs',
      toss: { winner: 'Uzbekistan', decision: 'Bowling' },
      playerOfTheMatch: { name: 'Austin Lazarus', summary: '64 (41)' },
      preview: 'Thailand opened the T20I series with a decisive 57-run win over Uzbekistan in Bangkok.',
      viewCount: 12100,
      startTime: makeRealisticMatchTime({ dayOffset: -6, istHour: 12, istMinute: 0, baseMs: baseNow }),
      venue: 'Terdthai Cricket Ground, Bangkok',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.THA, away: SQUADS.UZB },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '0', 'W', '1', '0', '2'],
    });
  }

  // 2. India vs Sri Lanka — 1st T20I (22 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'SL',
      format: 'T20',
      totalRuns: 168,
      wicketsFallen: 8,
      oversStr: '20.0',
      battingSquad: SQUADS.SL,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Kamindu Mendis', runs: 58, balls: 26 }],
      standoutBowlers: [{ name: 'Axar Patel', overs: '4.0', runs: 26, wickets: 4 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'IND',
      format: 'T20',
      totalRuns: 169,
      wicketsFallen: 5,
      oversStr: '16.3',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.SL,
      standoutBatters: [{ name: 'Abhishek Sharma', runs: 48, balls: 19 }],
      standoutBowlers: [{ name: 'Tharindu Ratnayake', overs: '4.0', runs: 36, wickets: 2 }],
    });
    matches.push({
      matchId: 'recent-men-ind-sl-1st-t20i',
      title: 'IND vs SL — 1st T20I',
      series: 'Sri Lanka tour of India 2026',
      category: 'International',
      teams: { home: 'IND', away: 'SL' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'IND',
      score: { runs: 169, wickets: 5, overs: 16, balls: 3 },
      target: 169,
      resultSummary: 'India won by 5 wickets',
      toss: { winner: 'India', decision: 'Bowling' },
      playerOfTheMatch: { name: 'Axar Patel', summary: '4/26 (4 ov)' },
      preview:
        'India chased down 169 with 21 balls remaining after Axar Patel claimed 4/26 and Abhishek Sharma blasted 48 off 19.',
      viewCount: 194000,
      startTime: makeRealisticMatchTime({ dayOffset: -5, istHour: 19, istMinute: 0, baseMs: baseNow }),
      venue: 'Niranjan Shah Stadium, Khandheri, Rajkot',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.IND, away: SQUADS.SL },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '4', '0', '1', '2', '4'],
    });
  }

  // 3. Australia vs New Zealand — 2nd Test (17–21 Dec 2026) — Cricsheet 1528712 aligned
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'NZ',
      format: 'TEST',
      totalRuns: 384,
      wicketsFallen: 10,
      oversStr: '131.3',
      battingSquad: SQUADS.NZ,
      bowlingSquad: SQUADS.AUS,
      standoutBatters: [{ name: 'Tom Latham', runs: 82, balls: 183 }],
      standoutBowlers: [{ name: 'Mitchell Starc', overs: '28.0', runs: 73, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'AUS',
      format: 'TEST',
      totalRuns: 363,
      wicketsFallen: 10,
      oversStr: '116.5',
      battingSquad: SQUADS.AUS,
      bowlingSquad: SQUADS.NZ,
      standoutBatters: [{ name: 'Travis Head', runs: 151, balls: 227 }],
      standoutBowlers: [{ name: 'Nathan Smith', overs: '23.0', runs: 45, wickets: 5 }],
    });
    const inn3 = buildConsistentInnings({
      innings: 3,
      teamCode: 'NZ',
      format: 'TEST',
      totalRuns: 329,
      wicketsFallen: 8,
      oversStr: '90.5',
      battingSquad: SQUADS.NZ,
      bowlingSquad: SQUADS.AUS,
      standoutBatters: [{ name: 'Devon Conway', runs: 86, balls: 174 }],
      standoutBowlers: [{ name: 'Scott Boland', overs: '20.0', runs: 54, wickets: 3 }],
    });
    inn3.declared = true;
    const inn4 = buildConsistentInnings({
      innings: 4,
      teamCode: 'AUS',
      format: 'TEST',
      totalRuns: 273,
      wicketsFallen: 10,
      oversStr: '88.1',
      battingSquad: SQUADS.AUS,
      bowlingSquad: SQUADS.NZ,
      standoutBatters: [{ name: 'Steve Smith', runs: 61, balls: 109 }],
      standoutBowlers: [{ name: 'Will O\'Rourke', overs: '18.0', runs: 48, wickets: 4 }],
    });
    matches.push({
      matchId: 'recent-men-aus-nz-2nd-test',
      title: 'AUS vs NZ — 2nd Test',
      series: 'New Zealand tour of Australia 2026-27',
      category: 'International',
      teams: { home: 'AUS', away: 'NZ' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'completed',
      innings: 4,
      currentDay: 5,
      currentSession: 'Evening',
      battingTeam: 'AUS',
      score: { runs: 273, wickets: 10, overs: 88, balls: 1 },
      target: 351,
      resultSummary: 'New Zealand won by 77 runs',
      toss: { winner: 'New Zealand', decision: 'Batting' },
      playerOfTheMatch: { name: 'Nathan Smith', summary: '5/45 (23 ov)' },
      preview:
        'New Zealand set Australia 351 and bowled them out for 273 at Adelaide Oval behind Nathan Smith\'s five-for.',
      viewCount: 112000,
      startTime: makeRealisticMatchTime({ dayOffset: -10, istHour: 9, istMinute: 0, baseMs: baseNow }),
      venue: 'Adelaide Oval, Adelaide',
      inningsScores: [
        makeInningsScore(inn1),
        makeInningsScore(inn2),
        makeInningsScore(inn3),
        makeInningsScore(inn4),
      ],
      squads: { home: SQUADS.AUS, away: SQUADS.NZ },
      scorecard: [inn1, inn2, inn3, inn4],
      lastSixBalls: ['0', '0', '1', '0', '0', 'W'],
    });
  }

  // Backfill 1st Test for New Zealand tour of Australia 2026-27 (10–14 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'AUS',
      format: 'TEST',
      totalRuns: 348,
      wicketsFallen: 10,
      oversStr: '96.2',
      battingSquad: SQUADS.AUS,
      bowlingSquad: SQUADS.NZ,
      standoutBatters: [{ name: 'Marnus Labuschagne', runs: 112, balls: 196 }],
      standoutBowlers: [{ name: 'Matt Henry', overs: '24.2', runs: 78, wickets: 4 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'NZ',
      format: 'TEST',
      totalRuns: 294,
      wicketsFallen: 10,
      oversStr: '89.4',
      battingSquad: SQUADS.NZ,
      bowlingSquad: SQUADS.AUS,
      standoutBatters: [{ name: 'Kane Williamson', runs: 96, balls: 168 }],
      standoutBowlers: [{ name: 'Pat Cummins', overs: '21.4', runs: 64, wickets: 4 }],
    });
    const inn3 = buildConsistentInnings({
      innings: 3,
      teamCode: 'AUS',
      format: 'TEST',
      totalRuns: 245,
      wicketsFallen: 7,
      oversStr: '68.0',
      battingSquad: SQUADS.AUS,
      bowlingSquad: SQUADS.NZ,
      standoutBatters: [{ name: 'Travis Head', runs: 79, balls: 86 }],
      standoutBowlers: [{ name: 'Nathan Smith', overs: '17.0', runs: 58, wickets: 3 }],
    });
    inn3.declared = true;
    const inn4 = buildConsistentInnings({
      innings: 4,
      teamCode: 'NZ',
      format: 'TEST',
      totalRuns: 241,
      wicketsFallen: 10,
      oversStr: '74.3',
      battingSquad: SQUADS.NZ,
      bowlingSquad: SQUADS.AUS,
      standoutBatters: [{ name: 'Daryl Mitchell', runs: 74, balls: 121 }],
      standoutBowlers: [
        { name: 'Nathan Lyon', overs: '24.3', runs: 67, wickets: 4 },
        { name: 'Pat Cummins', overs: '18.0', runs: 54, wickets: 2 },
      ],
    });
    matches.push({
      matchId: 'recent-men-aus-nz-1st-test',
      title: 'AUS vs NZ — 1st Test',
      series: 'New Zealand tour of Australia 2026-27',
      category: 'International',
      teams: { home: 'AUS', away: 'NZ' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'completed',
      innings: 4,
      currentDay: 5,
      currentSession: 'Afternoon',
      battingTeam: 'NZ',
      score: { runs: 241, wickets: 10, overs: 74, balls: 3 },
      target: 300,
      resultSummary: 'Australia won by 58 runs',
      toss: { winner: 'Australia', decision: 'Batting' },
      playerOfTheMatch: { name: 'Pat Cummins', summary: '6/118 Match Figures' },
      preview: 'Australia drew first blood at The Gabba with a 58-run victory in the 1st Test.',
      viewCount: 89300,
      startTime: makeRealisticMatchTime({ dayOffset: -17, istHour: 5, istMinute: 30, baseMs: baseNow }),
      venue: 'The Gabba, Brisbane',
      inningsScores: [
        makeInningsScore(inn1),
        makeInningsScore(inn2),
        makeInningsScore(inn3),
        makeInningsScore(inn4),
      ],
      squads: { home: SQUADS.AUS, away: SQUADS.NZ },
      scorecard: [inn1, inn2, inn3, inn4],
      lastSixBalls: ['0', '1', '0', '0', '4', 'W'],
    });
  }

  // Backfill 1st ODI & companion 2nd T20I for Sri Lanka tour of India 2026
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'SL',
      format: 'ODI',
      totalRuns: 284,
      wicketsFallen: 8,
      oversStr: '50.0',
      battingSquad: SQUADS.SL,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Pathum Nissanka', runs: 89, balls: 94 }],
      standoutBowlers: [{ name: 'Jasprit Bumrah', overs: '10.0', runs: 44, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'IND',
      format: 'ODI',
      totalRuns: 287,
      wicketsFallen: 4,
      oversStr: '46.4',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.SL,
      standoutBatters: [{ name: 'Virat Kohli', runs: 104, balls: 98 }],
      standoutBowlers: [{ name: 'Wanindu Hasaranga', overs: '10.0', runs: 58, wickets: 2 }],
    });
    matches.push({
      matchId: 'recent-men-ind-sl-1st-odi',
      title: 'IND vs SL — 1st ODI',
      series: 'Sri Lanka tour of India 2026',
      category: 'International',
      teams: { home: 'IND', away: 'SL' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'IND',
      score: { runs: 287, wickets: 4, overs: 46, balls: 4 },
      target: 285,
      resultSummary: 'India won by 6 wickets',
      toss: { winner: 'India', decision: 'Bowling' },
      playerOfTheMatch: { name: 'Virat Kohli', summary: '104 (98)' },
      preview: 'Virat Kohli struck a fluent 104 as India chased 285 with 20 balls to spare in Visakhapatnam.',
      viewCount: 154000,
      startTime: makeRealisticMatchTime({ dayOffset: -14, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'ACA-VDCA Cricket Stadium, Visakhapatnam',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.IND, away: SQUADS.SL },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '0', '4', '1', '2', '4'],
    });
  }

  {
    const sl2Inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'IND',
      format: 'T20',
      totalRuns: 186,
      wicketsFallen: 5,
      oversStr: '20.0',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.SL,
      standoutBatters: [{ name: 'Ishan Kishan', runs: 64, balls: 37 }],
      standoutBowlers: [{ name: 'Maheesh Theekshana', overs: '4.0', runs: 31, wickets: 2 }],
    });
    const sl2Inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SL',
      format: 'T20',
      totalRuns: 156,
      wicketsFallen: 8,
      oversStr: '20.0',
      battingSquad: SQUADS.SL,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Pathum Nissanka', runs: 49, balls: 34 }],
      standoutBowlers: [{ name: 'Arshdeep Singh', overs: '4.0', runs: 25, wickets: 3 }],
    });
    matches.push({
      matchId: 'upcoming-men-ind-sl-2nd-t20i',
      title: 'IND vs SL — 2nd T20I',
      series: 'Sri Lanka tour of India 2026',
      category: 'International',
      teams: { home: 'IND', away: 'SL' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SL',
      score: { runs: 156, wickets: 8, overs: 20, balls: 0 },
      target: 187,
      resultSummary: 'India won by 30 runs',
      toss: { winner: 'India', decision: 'Batting' },
      playerOfTheMatch: { name: 'Ishan Kishan', summary: '64 (37)' },
      preview: 'India sealed the T20I series in Cuttack behind Ishan Kishan and Arshdeep Singh.',
      viewCount: 52300,
      startTime: makeRealisticMatchTime({ dayOffset: -3, istHour: 19, istMinute: 0, baseMs: baseNow }),
      venue: 'Barabati Stadium, Cuttack',
      inningsScores: [makeInningsScore(sl2Inn1), makeInningsScore(sl2Inn2)],
      squads: { home: SQUADS.IND, away: SQUADS.SL },
      scorecard: [sl2Inn1, sl2Inn2],
      lastSixBalls: ['1', 'W', '0', '4', '1', '2'],
    });
  }

  // Companion for New Zealand Tour of Australia, 2027 — 3rd Test (Upcoming)
  matches.push({
    matchId: 'upcoming-men-aus-nz-3rd-test',
    title: 'AUS vs NZ — 3rd Test',
    series: 'New Zealand Tour of Australia, 2027',
    category: 'International',
    teams: { home: 'AUS', away: 'NZ' },
    format: 'TEST',
    oversLimit: null,
    totalInnings: 4,
    status: 'upcoming',
    innings: 1,
    currentDay: 1,
    currentSession: 'Morning',
    battingTeam: 'AUS',
    score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
    target: null,
    resultSummary: '',
    preview: 'Boxing Day style showdown at the MCG as Australia look to hit back against New Zealand.',
    viewCount: 41200,
    startTime: makeRealisticMatchTime({
      dayOffset: 7,
      istHour: 5,
      istMinute: 0,
      baseMs: baseNow,
      ensureFuture: true,
    }),
    venue: 'Melbourne Cricket Ground, Melbourne',
    inningsScores: [],
    squads: { home: SQUADS.AUS, away: SQUADS.NZ },
    scorecard: [],
    lastSeq: 0,
    lastSixBalls: [],
  });

  // 4. India vs Sri Lanka — 3rd ODI (19 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'SL',
      format: 'ODI',
      totalRuns: 311,
      wicketsFallen: 5,
      oversStr: '50.0',
      battingSquad: SQUADS.SL,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Kusal Mendis', runs: 108, balls: 113 }],
      standoutBowlers: [{ name: 'Jasprit Bumrah', overs: '10.0', runs: 63, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'IND',
      format: 'ODI',
      totalRuns: 314,
      wicketsFallen: 1,
      oversStr: '47.2',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.SL,
      standoutBatters: [{ name: 'Shubman Gill', runs: 172, balls: 157, notOut: true }],
      standoutBowlers: [{ name: 'Asitha Fernando', overs: '7.0', runs: 54, wickets: 1 }],
    });
    matches.push({
      matchId: 'recent-men-ind-sl-3rd-odi',
      title: 'IND vs SL — 3rd ODI',
      series: 'Sri Lanka tour of India 2026',
      category: 'International',
      teams: { home: 'IND', away: 'SL' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'IND',
      score: { runs: 314, wickets: 1, overs: 47, balls: 2 },
      target: 312,
      resultSummary: 'India won by 9 wickets',
      toss: { winner: 'Sri Lanka', decision: 'Batting' },
      playerOfTheMatch: { name: 'Shubman Gill', summary: '172* (157)' },
      preview:
        'Shubman Gill\'s masterclass 172 steered India to a commanding 9-wicket victory in Ahmedabad.',
      viewCount: 186000,
      startTime: makeRealisticMatchTime({ dayOffset: -8, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'Narendra Modi Stadium, Ahmedabad',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.IND, away: SQUADS.SL },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '4', '0', '2', '4', '4'],
    });
  }

  // 5. South Africa vs England — 1st Test (17–20 Dec 2026) — Cricsheet 1525671 aligned
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'ENG',
      format: 'TEST',
      totalRuns: 372,
      wicketsFallen: 10,
      oversStr: '93.2',
      battingSquad: SQUADS.ENG,
      bowlingSquad: SQUADS.SA,
      standoutBatters: [{ name: 'Ben Duckett', runs: 94, balls: 99 }],
      standoutBowlers: [{ name: 'Anrich Nortje', overs: '21.0', runs: 96, wickets: 6 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SA',
      format: 'TEST',
      totalRuns: 150,
      wicketsFallen: 10,
      oversStr: '50.5',
      battingSquad: SQUADS.SA,
      bowlingSquad: SQUADS.ENG,
      standoutBatters: [{ name: 'Temba Bavuma', runs: 40, balls: 59 }],
      standoutBowlers: [{ name: 'Jofra Archer', overs: '12.5', runs: 32, wickets: 3 }],
    });
    const inn3 = buildConsistentInnings({
      innings: 3,
      teamCode: 'ENG',
      format: 'TEST',
      totalRuns: 328,
      wicketsFallen: 8,
      oversStr: '72.0',
      battingSquad: SQUADS.ENG,
      bowlingSquad: SQUADS.SA,
      standoutBatters: [{ name: 'Joe Root', runs: 148, balls: 177 }],
      standoutBowlers: [{ name: 'Kagiso Rabada', overs: '18.0', runs: 85, wickets: 3 }],
    });
    inn3.declared = true;
    const inn4 = buildConsistentInnings({
      innings: 4,
      teamCode: 'SA',
      format: 'TEST',
      totalRuns: 332,
      wicketsFallen: 10,
      oversStr: '92.2',
      battingSquad: SQUADS.SA,
      bowlingSquad: SQUADS.ENG,
      standoutBatters: [{ name: 'Marques Ackerman', runs: 124, balls: 122 }],
      standoutBowlers: [{ name: 'Gus Atkinson', overs: '21.0', runs: 51, wickets: 4 }],
    });
    matches.push({
      matchId: 'recent-men-sa-eng-1st-test',
      title: 'SA vs ENG — 1st Test',
      series: 'England tour of South Africa 2026-27',
      category: 'International',
      teams: { home: 'SA', away: 'ENG' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'completed',
      innings: 4,
      currentDay: 4,
      currentSession: 'Afternoon',
      battingTeam: 'SA',
      score: { runs: 332, wickets: 10, overs: 92, balls: 2 },
      target: 551,
      resultSummary: 'England won by 218 runs',
      toss: { winner: 'England', decision: 'Batting' },
      playerOfTheMatch: { name: 'Joe Root', summary: '148 (177)' },
      preview:
        'England built a commanding lead through Joe Root\'s 148 and dismissed South Africa for 332 in the fourth innings.',
      viewCount: 97400,
      startTime: makeRealisticMatchTime({ dayOffset: -10, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'The Wanderers Stadium, Johannesburg',
      inningsScores: [
        makeInningsScore(inn1),
        makeInningsScore(inn2),
        makeInningsScore(inn3),
        makeInningsScore(inn4),
      ],
      squads: { home: SQUADS.SA, away: SQUADS.ENG },
      scorecard: [inn1, inn2, inn3, inn4],
      lastSixBalls: ['0', '4', '0', '1', '0', 'W'],
    });
  }

  // Companion for England tour of South Africa 2026-27 — 2nd Test (Upcoming)
  matches.push({
    matchId: 'upcoming-men-sa-eng-2nd-test',
    title: 'SA vs ENG — 2nd Test',
    series: 'England tour of South Africa 2026-27',
    category: 'International',
    teams: { home: 'SA', away: 'ENG' },
    format: 'TEST',
    oversLimit: null,
    totalInnings: 4,
    status: 'upcoming',
    innings: 1,
    currentDay: 1,
    currentSession: 'Morning',
    battingTeam: 'SA',
    score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
    target: null,
    resultSummary: '',
    preview: 'South Africa host England at SuperSport Park for the Boxing Day Test.',
    viewCount: 34500,
    startTime: makeRealisticMatchTime({
      dayOffset: 2,
      istHour: 13,
      istMinute: 30,
      baseMs: baseNow,
      ensureFuture: true,
    }),
    venue: 'SuperSport Park, Centurion',
    inningsScores: [],
    squads: { home: SQUADS.SA, away: SQUADS.ENG },
    scorecard: [],
    lastSeq: 0,
    lastSixBalls: [],
  });

  // 6. India vs Sri Lanka — 2nd ODI (16 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'IND',
      format: 'ODI',
      totalRuns: 397,
      wicketsFallen: 8,
      oversStr: '50.0',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.SL,
      standoutBatters: [{ name: 'Rohit Sharma', runs: 179, balls: 122 }],
      standoutBowlers: [{ name: 'Dasun Shanaka', overs: '6.0', runs: 41, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SL',
      format: 'ODI',
      totalRuns: 301,
      wicketsFallen: 10,
      oversStr: '39.4',
      battingSquad: SQUADS.SL,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Dunith Wellalage', runs: 94, balls: 65, notOut: true }],
      standoutBowlers: [{ name: 'Mohammed Siraj', overs: '9.0', runs: 83, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-men-ind-sl-2nd-odi',
      title: 'IND vs SL — 2nd ODI',
      series: 'Sri Lanka tour of India 2026',
      category: 'International',
      teams: { home: 'IND', away: 'SL' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SL',
      score: { runs: 301, wickets: 10, overs: 39, balls: 4 },
      target: 398,
      resultSummary: 'India won by 96 runs',
      toss: { winner: 'India', decision: 'Batting' },
      playerOfTheMatch: { name: 'Rohit Sharma', summary: '179 (122)' },
      preview:
        'Rohit Sharma\'s blistering 179 powered India to 397/8 before bowling out Sri Lanka for 301 at Chinnaswamy.',
      viewCount: 172000,
      startTime: makeRealisticMatchTime({ dayOffset: -11, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'M. Chinnaswamy Stadium, Bengaluru',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.IND, away: SQUADS.SL },
      scorecard: [inn1, inn2],
      lastSixBalls: ['4', '1', '0', '6', '1', 'W'],
    });
  }

  // 7. Bahrain vs Maldives — 3rd Match, T20I Tri-Series (16 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'BHR',
      format: 'T20',
      totalRuns: 182,
      wicketsFallen: 3,
      oversStr: '20.0',
      battingSquad: SQUADS.BHR,
      bowlingSquad: SQUADS.MDV,
      standoutBatters: [{ name: 'Asif Ali', runs: 62, balls: 42 }],
      standoutBowlers: [{ name: 'Janaka Malinda', overs: '4.0', runs: 21, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'MDV',
      format: 'T20',
      totalRuns: 166,
      wicketsFallen: 10,
      oversStr: '19.4',
      battingSquad: SQUADS.MDV,
      bowlingSquad: SQUADS.BHR,
      standoutBatters: [{ name: 'Ismail Ali', runs: 83, balls: 43 }],
      standoutBowlers: [{ name: 'Asif Ali', overs: '2.0', runs: 19, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-men-bhr-mdv-3rd-t20i',
      title: 'BHR vs MDV — 3rd Match, T20I Tri-Series',
      series: 'Bhutan T20I Tri Series 2026',
      category: 'International',
      teams: { home: 'BHR', away: 'MDV' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'MDV',
      score: { runs: 166, wickets: 10, overs: 19, balls: 4 },
      target: 183,
      resultSummary: 'Bahrain won by 16 runs',
      toss: { winner: 'Bahrain', decision: 'Batting' },
      playerOfTheMatch: { name: 'Asif Ali', summary: '62 (42) & 3/19' },
      preview:
        'Asif Ali\'s all-round display (62 & 3/19) lifted Bahrain to a tense 16-run win in Gelephu.',
      viewCount: 14200,
      startTime: makeRealisticMatchTime({ dayOffset: -11, istHour: 11, istMinute: 0, baseMs: baseNow }),
      venue: 'Gelephu International Cricket Ground, Gelephu',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.BHR, away: SQUADS.MDV },
      scorecard: [inn1, inn2],
      lastSixBalls: ['4', '1', 'W', '2', '0', 'W'],
    });
  }

  // Companion 1st Match for Bhutan T20I Tri Series 2026 (14 Dec 2026) — Cricsheet 1565668 aligned
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'BHR',
      format: 'T20',
      totalRuns: 173,
      wicketsFallen: 5,
      oversStr: '20.0',
      battingSquad: SQUADS.BHR,
      bowlingSquad: SQUADS.BHU,
      standoutBatters: [{ name: 'Asif Ali', runs: 45, balls: 33 }],
      standoutBowlers: [{ name: 'Sonam Yeshey', overs: '4.0', runs: 31, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'BHU',
      format: 'T20',
      totalRuns: 129,
      wicketsFallen: 9,
      oversStr: '20.0',
      battingSquad: SQUADS.BHU,
      bowlingSquad: SQUADS.BHR,
      standoutBatters: [{ name: 'Tashi Phuntsho', runs: 51, balls: 44 }],
      standoutBowlers: [{ name: 'Imran Anwar', overs: '4.0', runs: 19, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-men-bhu-bhr-1st-t20i',
      title: 'BHU vs BHR — 1st Match, T20I Tri-Series',
      series: 'Bhutan T20I Tri Series 2026',
      category: 'International',
      teams: { home: 'BHU', away: 'BHR' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'BHU',
      score: { runs: 129, wickets: 9, overs: 20, balls: 0 },
      target: 174,
      resultSummary: 'Bahrain won by 44 runs',
      toss: { winner: 'Bahrain', decision: 'Batting' },
      playerOfTheMatch: { name: 'Imran Anwar', summary: '3/19 (4 ov)' },
      preview: 'Bahrain posted 173/5 and restricted Bhutan to 129/9 in the Tri-Series opener.',
      viewCount: 9800,
      startTime: makeRealisticMatchTime({ dayOffset: -13, istHour: 11, istMinute: 0, baseMs: baseNow }),
      venue: 'Gelephu International Cricket Ground, Gelephu',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.BHU, away: SQUADS.BHR },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '0', '2', '0', '1', 'W'],
    });
  }

  // Backfill 2nd Match for Bhutan T20I Tri Series 2026 (15 Dec 2026) — Cricsheet 1565667 aligned
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'BHU',
      format: 'T20',
      totalRuns: 169,
      wicketsFallen: 5,
      oversStr: '20.0',
      battingSquad: SQUADS.BHU,
      bowlingSquad: SQUADS.MDV,
      standoutBatters: [{ name: 'Ranjung Mikyo Dorji', runs: 83, balls: 55 }],
      standoutBowlers: [{ name: 'Ibrahim Rizan', overs: '4.0', runs: 18, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'MDV',
      format: 'T20',
      totalRuns: 98,
      wicketsFallen: 10,
      oversStr: '17.2',
      battingSquad: SQUADS.MDV,
      bowlingSquad: SQUADS.BHU,
      standoutBatters: [{ name: 'Azyan Farhath', runs: 35, balls: 23 }],
      standoutBowlers: [{ name: 'Namgay Thinley', overs: '4.0', runs: 11, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-men-bhu-mdv-2nd-t20i',
      title: 'BHU vs MDV — 2nd Match, T20I Tri-Series',
      series: 'Bhutan T20I Tri Series 2026',
      category: 'International',
      teams: { home: 'BHU', away: 'MDV' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'MDV',
      score: { runs: 98, wickets: 10, overs: 17, balls: 2 },
      target: 170,
      resultSummary: 'Bhutan won by 71 runs',
      toss: { winner: 'Maldives', decision: 'Bowling' },
      playerOfTheMatch: { name: 'Ranjung Mikyo Dorji', summary: '83 (55)' },
      preview: 'Ranjung Mikyo Dorji hammered 83 off 55 before Namgay Thinley spun Bhutan to a 71-run victory.',
      viewCount: 11400,
      startTime: makeRealisticMatchTime({ dayOffset: -12, istHour: 11, istMinute: 0, baseMs: baseNow }),
      venue: 'Gelephu International Cricket Ground, Gelephu',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.BHU, away: SQUADS.MDV },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', '0', '0', 'W', 'W'],
    });
  }

  // ==================== WOMEN'S MATCHES (8) ====================

  // 8. South Africa Women vs India Women — 3rd ODI (22 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'INDW',
      format: 'ODI',
      totalRuns: 378,
      wicketsFallen: 5,
      oversStr: '50.0',
      battingSquad: SQUADS.INDW,
      bowlingSquad: SQUADS.SAW,
      standoutBatters: [{ name: 'Smriti Mandhana', runs: 137, balls: 117 }],
      standoutBowlers: [{ name: 'Marizanne Kapp', overs: '8.0', runs: 46, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SAW',
      format: 'ODI',
      totalRuns: 224,
      wicketsFallen: 10,
      oversStr: '38.3',
      battingSquad: SQUADS.SAW,
      bowlingSquad: SQUADS.INDW,
      standoutBatters: [{ name: 'Anneke Bosch', runs: 65, balls: 76 }],
      standoutBowlers: [{ name: 'Shafali Verma', overs: '6.3', runs: 31, wickets: 4 }],
    });
    matches.push({
      matchId: 'recent-women-sa-ind-3rd-odi',
      title: 'SAW vs INDW — 3rd ODI',
      series: 'India Women tour of South Africa December 2026',
      category: 'Women',
      teams: { home: 'SAW', away: 'INDW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SAW',
      score: { runs: 224, wickets: 10, overs: 38, balls: 3 },
      target: 379,
      resultSummary: 'India Women won by 154 runs',
      toss: { winner: 'India Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Shafali Verma', summary: '4/31 (6.3 ov)' },
      preview:
        'India Women swept the ODI series 3-0 behind Smriti Mandhana\'s 137 and Shafali Verma\'s 4/31 in Bloemfontein.',
      viewCount: 84200,
      startTime: makeRealisticMatchTime({ dayOffset: -5, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'Mangaung Oval, Bloemfontein',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.SAW, away: SQUADS.INDW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '4', '1', '0', 'W', 'W'],
    });
  }

  // 9. Sri Lanka Women vs Australia Women — 3rd ODI (20 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'AUSW',
      format: 'ODI',
      totalRuns: 332,
      wicketsFallen: 5,
      oversStr: '50.0',
      battingSquad: SQUADS.AUSW,
      bowlingSquad: SQUADS.SLW,
      standoutBatters: [
        { name: 'Ellyse Perry', runs: 115, balls: 117 },
        { name: 'Phoebe Litchfield', runs: 88, balls: 74 },
      ],
      standoutBowlers: [{ name: 'Nilakshi de Silva', overs: '2.0', runs: 17, wickets: 1 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SLW',
      format: 'ODI',
      totalRuns: 281,
      wicketsFallen: 9,
      oversStr: '50.0',
      battingSquad: SQUADS.SLW,
      bowlingSquad: SQUADS.AUSW,
      standoutBatters: [{ name: 'Harshitha Samarawickrama', runs: 109, balls: 109 }],
      standoutBowlers: [{ name: 'Tahlia McGrath', overs: '9.0', runs: 45, wickets: 5 }],
    });
    matches.push({
      matchId: 'recent-women-sl-aus-3rd-odi',
      title: 'SLW vs AUSW — 3rd ODI',
      series: 'Australia Women tour of Sri Lanka 2026',
      category: 'Women',
      teams: { home: 'SLW', away: 'AUSW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SLW',
      score: { runs: 281, wickets: 9, overs: 50, balls: 0 },
      target: 333,
      resultSummary: 'Australia Women won by 51 runs',
      toss: { winner: 'Australia Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Phoebe Litchfield', summary: '88 (74)' },
      preview:
        'Australia Women defended 332/5 despite Harshitha Samarawickrama\'s fighting 109 in Dambulla.',
      viewCount: 62500,
      startTime: makeRealisticMatchTime({ dayOffset: -7, istHour: 10, istMinute: 0, baseMs: baseNow }),
      venue: 'Rangiri Dambulla International Stadium, Dambulla',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.SLW, away: SQUADS.AUSW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '0', '2', 'W', '1', '4'],
    });
  }

  // 10. South Africa Women vs India Women — 2nd ODI (19 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'INDW',
      format: 'ODI',
      totalRuns: 366,
      wicketsFallen: 5,
      oversStr: '50.0',
      battingSquad: SQUADS.INDW,
      bowlingSquad: SQUADS.SAW,
      standoutBatters: [{ name: 'Harmanpreet Kaur', runs: 98, balls: 98 }],
      standoutBowlers: [{ name: 'Nonkululeko Mlaba', overs: '10.0', runs: 54, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SAW',
      format: 'ODI',
      totalRuns: 236,
      wicketsFallen: 10,
      oversStr: '46.0',
      battingSquad: SQUADS.SAW,
      bowlingSquad: SQUADS.INDW,
      standoutBatters: [{ name: 'Nadine de Klerk', runs: 56, balls: 68 }],
      standoutBowlers: [{ name: 'Sayali Satghare', overs: '10.0', runs: 43, wickets: 4 }],
    });
    matches.push({
      matchId: 'recent-women-sa-ind-2nd-odi',
      title: 'SAW vs INDW — 2nd ODI',
      series: 'India Women tour of South Africa December 2026',
      category: 'Women',
      teams: { home: 'SAW', away: 'INDW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SAW',
      score: { runs: 236, wickets: 10, overs: 46, balls: 0 },
      target: 367,
      resultSummary: 'India Women won by 130 runs',
      toss: { winner: 'India Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Sayali Satghare', summary: '4/43 (10 ov)' },
      preview:
        'Harmanpreet Kaur anchored 366/5 with 98 before Sayali Satghare bagged 4/43 to seal a 130-run victory.',
      viewCount: 78900,
      startTime: makeRealisticMatchTime({ dayOffset: -8, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'Newlands, Cape Town',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.SAW, away: SQUADS.INDW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', '0', 'W', '0', 'W'],
    });
  }

  // 11. New Zealand Women vs Bangladesh Women — 1st ODI (18 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'BANW',
      format: 'ODI',
      totalRuns: 224,
      wicketsFallen: 7,
      oversStr: '50.0',
      battingSquad: SQUADS.BANW,
      bowlingSquad: SQUADS.NZW,
      standoutBatters: [{ name: 'Shorna Akter', runs: 56, balls: 64 }],
      standoutBowlers: [{ name: 'Hannah Rowe', overs: '10.0', runs: 37, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'NZW',
      format: 'ODI',
      totalRuns: 227,
      wicketsFallen: 2,
      oversStr: '42.5',
      battingSquad: SQUADS.NZW,
      bowlingSquad: SQUADS.BANW,
      standoutBatters: [{ name: 'Georgia Plimmer', runs: 112, balls: 127, notOut: true }],
      standoutBowlers: [{ name: 'Habiba Islam', overs: '9.5', runs: 45, wickets: 1 }],
    });
    matches.push({
      matchId: 'recent-women-nz-ban-1st-odi',
      title: 'NZW vs BANW — 1st ODI',
      series: 'Bangladesh Women tour of New Zealand 2026',
      category: 'Women',
      teams: { home: 'NZW', away: 'BANW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'NZW',
      score: { runs: 227, wickets: 2, overs: 42, balls: 5 },
      target: 225,
      resultSummary: 'New Zealand Women won by 8 wickets',
      toss: { winner: 'Bangladesh Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Georgia Plimmer', summary: '112* (127)' },
      preview:
        'Georgia Plimmer\'s unbeaten 112 guided New Zealand Women to an emphatic 8-wicket win in Wellington.',
      viewCount: 44100,
      startTime: makeRealisticMatchTime({ dayOffset: -9, istHour: 5, istMinute: 30, baseMs: baseNow }),
      venue: 'Cello Basin Reserve, Wellington',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.NZW, away: SQUADS.BANW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '0', '4', '1', '2', '4'],
    });
  }

  // Companion for Bangladesh Women tour of New Zealand 2026 — 2nd ODI (Upcoming)
  matches.push({
    matchId: 'upcoming-women-nz-ban-2nd-odi',
    title: 'NZW vs BANW — 2nd ODI',
    series: 'Bangladesh Women tour of New Zealand 2026',
    category: 'Women',
    teams: { home: 'NZW', away: 'BANW' },
    format: 'ODI',
    oversLimit: 50,
    totalInnings: 2,
    status: 'upcoming',
    innings: 1,
    battingTeam: 'NZW',
    score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
    target: null,
    resultSummary: '',
    preview: 'New Zealand Women aim to wrap up the ODI series in Christchurch.',
    viewCount: 19200,
    startTime: makeRealisticMatchTime({
      dayOffset: 2,
      istHour: 6,
      istMinute: 30,
      baseMs: baseNow,
      ensureFuture: true,
    }),
    venue: 'Hagley Oval, Christchurch',
    inningsScores: [],
    squads: { home: SQUADS.NZW, away: SQUADS.BANW },
    scorecard: [],
    lastSeq: 0,
    lastSixBalls: [],
  });

  // 12. West Indies Women vs Pakistan Women — 2nd ODI (17 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'WIW',
      format: 'ODI',
      totalRuns: 295,
      wicketsFallen: 7,
      oversStr: '50.0',
      battingSquad: SQUADS.WIW,
      bowlingSquad: SQUADS.PAKW,
      standoutBatters: [{ name: 'Chinelle Henry', runs: 110, balls: 91 }],
      standoutBowlers: [{ name: 'Nashra Sandhu', overs: '9.3', runs: 35, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'PAKW',
      format: 'ODI',
      totalRuns: 256,
      wicketsFallen: 9,
      oversStr: '50.0',
      battingSquad: SQUADS.PAKW,
      bowlingSquad: SQUADS.WIW,
      standoutBatters: [{ name: 'Najiha Alvi', runs: 59, balls: 61 }],
      standoutBowlers: [{ name: 'Afy Fletcher', overs: '10.0', runs: 51, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-women-wi-pak-2nd-odi',
      title: 'WIW vs PAKW — 2nd ODI',
      series: 'Pakistan Women tour of West Indies 2026',
      category: 'Women',
      teams: { home: 'WIW', away: 'PAKW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'PAKW',
      score: { runs: 256, wickets: 9, overs: 50, balls: 0 },
      target: 296,
      resultSummary: 'West Indies Women won by 39 runs',
      toss: { winner: 'West Indies Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Chinelle Henry', summary: '110 (91)' },
      preview:
        'Chinelle Henry\'s explosive 110 lifted West Indies Women to 295/7 and a 39-run triumph in Roseau.',
      viewCount: 38400,
      startTime: makeRealisticMatchTime({ dayOffset: -10, istHour: 19, istMinute: 0, baseMs: baseNow }),
      venue: 'Windsor Park, Roseau',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.WIW, away: SQUADS.PAKW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', '4', '0', 'W', '1'],
    });
  }

  // 13. South Africa Women vs India Women — 1st ODI (16 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'INDW',
      format: 'ODI',
      totalRuns: 286,
      wicketsFallen: 10,
      oversStr: '48.2',
      battingSquad: SQUADS.INDW,
      bowlingSquad: SQUADS.SAW,
      standoutBatters: [{ name: 'Harmanpreet Kaur', runs: 110, balls: 103 }],
      standoutBowlers: [{ name: 'Marizanne Kapp', overs: '10.0', runs: 46, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SAW',
      format: 'ODI',
      totalRuns: 206,
      wicketsFallen: 10,
      oversStr: '44.5',
      battingSquad: SQUADS.SAW,
      bowlingSquad: SQUADS.INDW,
      standoutBatters: [{ name: 'Sune Luus', runs: 55, balls: 62 }],
      standoutBowlers: [{ name: 'Shree Charani', overs: '9.0', runs: 27, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-women-sa-ind-1st-odi',
      title: 'SAW vs INDW — 1st ODI',
      series: 'India Women tour of South Africa December 2026',
      category: 'Women',
      teams: { home: 'SAW', away: 'INDW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SAW',
      score: { runs: 206, wickets: 10, overs: 44, balls: 5 },
      target: 287,
      resultSummary: 'India Women won by 80 runs',
      toss: { winner: 'India Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Harmanpreet Kaur', summary: '110 (103)' },
      preview:
        'Harmanpreet Kaur\'s commanding century set up India Women\'s 80-run victory in the series opener in Paarl.',
      viewCount: 71300,
      startTime: makeRealisticMatchTime({ dayOffset: -11, istHour: 13, istMinute: 30, baseMs: baseNow }),
      venue: 'Boland Park, Paarl',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.SAW, away: SQUADS.INDW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', '0', '2', '0', 'W'],
    });
  }

  // 14. Sri Lanka Women vs Australia Women — 1st ODI (15 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'SLW',
      format: 'ODI',
      totalRuns: 192,
      wicketsFallen: 10,
      oversStr: '43.5',
      battingSquad: SQUADS.SLW,
      bowlingSquad: SQUADS.AUSW,
      standoutBatters: [{ name: 'Vishmi Rajapaksha Gunaratne', runs: 87, balls: 99 }],
      standoutBowlers: [{ name: 'Tahlia McGrath', overs: '5.5', runs: 14, wickets: 5 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'AUSW',
      format: 'ODI',
      totalRuns: 195,
      wicketsFallen: 5,
      oversStr: '30.3',
      battingSquad: SQUADS.AUSW,
      bowlingSquad: SQUADS.SLW,
      standoutBatters: [{ name: 'Phoebe Litchfield', runs: 59, balls: 41 }],
      standoutBowlers: [{ name: 'Chamari Athapaththu', overs: '6.0', runs: 39, wickets: 2 }],
    });
    matches.push({
      matchId: 'recent-women-sl-aus-1st-odi',
      title: 'SLW vs AUSW — 1st ODI',
      series: 'Australia Women tour of Sri Lanka 2026',
      category: 'Women',
      teams: { home: 'SLW', away: 'AUSW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'AUSW',
      score: { runs: 195, wickets: 5, overs: 30, balls: 3 },
      target: 193,
      resultSummary: 'Australia Women won by 5 wickets',
      toss: { winner: 'Australia Women', decision: 'Bowling' },
      playerOfTheMatch: { name: 'Tahlia McGrath', summary: '5/14 (5.5 ov)' },
      preview:
        'Tahlia McGrath ripped through Sri Lanka with 5/14 before Phoebe Litchfield\'s 59 sealed a 5-wicket chase.',
      viewCount: 53800,
      startTime: makeRealisticMatchTime({ dayOffset: -12, istHour: 10, istMinute: 0, baseMs: baseNow }),
      venue: 'Rangiri Dambulla International Stadium, Dambulla',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.SLW, away: SQUADS.AUSW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '4', '0', '1', '0', '4'],
    });
  }

  // 15. West Indies Women vs Pakistan Women — 3rd ODI (20 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'PAKW',
      format: 'ODI',
      totalRuns: 209,
      wicketsFallen: 10,
      oversStr: '46.5',
      battingSquad: SQUADS.PAKW,
      bowlingSquad: SQUADS.WIW,
      standoutBatters: [{ name: 'Ayesha Zafar', runs: 34, balls: 31 }],
      standoutBowlers: [{ name: 'Hayley Matthews', overs: '10.0', runs: 35, wickets: 4 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'WIW',
      format: 'ODI',
      totalRuns: 163,
      wicketsFallen: 10,
      oversStr: '37.4',
      battingSquad: SQUADS.WIW,
      bowlingSquad: SQUADS.PAKW,
      standoutBatters: [{ name: 'Jannillea Glasgow', runs: 35, balls: 40 }],
      standoutBowlers: [{ name: 'Umm e Hani', overs: '8.0', runs: 21, wickets: 4 }],
    });
    matches.push({
      matchId: 'recent-women-wi-pak-3rd-odi',
      title: 'WIW vs PAKW — 3rd ODI',
      series: 'Pakistan Women tour of West Indies 2026',
      category: 'Women',
      teams: { home: 'WIW', away: 'PAKW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'WIW',
      score: { runs: 163, wickets: 10, overs: 37, balls: 4 },
      target: 210,
      resultSummary: 'Pakistan Women won by 46 runs',
      toss: { winner: 'Pakistan Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Umm e Hani', summary: '4/21 (8 ov)' },
      preview:
        'Pakistan Women defended 209 cleanly behind Umm e Hani\'s match-winning 4/21 spell in Roseau.',
      viewCount: 36700,
      startTime: makeRealisticMatchTime({ dayOffset: -7, istHour: 19, istMinute: 0, baseMs: baseNow }),
      venue: 'Windsor Park, Roseau',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.WIW, away: SQUADS.PAKW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', '0', '4', '0', 'W'],
    });
  }

  // Companion fixtures for existing single-match legacy series so EVERY series in DB has >= 2 matches
  const now = Date.now();
  const HOUR_MS = 60 * 60 * 1000;
  const DAY_MS = 24 * HOUR_MS;
  matches.push(
    {
      matchId: 'upcoming-demo-showcase-2',
      title: 'IND vs AUS — 2nd T20 Showcase',
      series: 'IND vs AUS Live Showcase, 2026',
      category: 'International',
      teams: { home: 'IND', away: 'AUS' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      battingTeam: 'IND',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 11200,
      startTime: makeRealisticMatchTime({
        dayOffset: 1,
        istHour: 19,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'M. A. Chidambaram Stadium, Chennai',
      inningsScores: [],
      squads: { home: SQUADS.IND, away: SQUADS.AUS },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-sa-ind-2nd-t20i',
      title: 'IND vs SA — 2nd T20I',
      series: 'South Africa Tour of India, 2026',
      category: 'International',
      teams: { home: 'IND', away: 'SA' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      battingTeam: 'IND',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 6820,
      startTime: makeRealisticMatchTime({
        dayOffset: 12,
        istHour: 19,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'Rajiv Gandhi International Stadium, Hyderabad',
      inningsScores: [],
      squads: { home: SQUADS.IND, away: SQUADS.SA },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-aus-nz-odi-2',
      title: 'AUS vs NZ — 2nd ODI',
      series: 'New Zealand Tour of Australia, 2027',
      category: 'International',
      teams: { home: 'AUS', away: 'NZ' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      battingTeam: 'AUS',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 4210,
      startTime: makeRealisticMatchTime({
        dayOffset: 5,
        istHour: 11,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'Optus Stadium, Perth',
      inningsScores: [],
      squads: { home: SQUADS.AUS, away: SQUADS.NZ },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-eng-ind-2nd-test',
      title: 'ENG vs IND — 2nd Test',
      series: 'India Tour of England, 2026',
      category: 'International',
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
      viewCount: 8340,
      startTime: makeRealisticMatchTime({
        dayOffset: 23,
        istHour: 15,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'Edgbaston, Birmingham',
      inningsScores: [],
      squads: { home: SQUADS.ENG, away: SQUADS.IND },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-ind-eng-odi-4',
      title: 'IND vs ENG — 1st T20I',
      series: 'England T20I Tour of India, 2027',
      category: 'International',
      teams: { home: 'IND', away: 'ENG' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      battingTeam: 'IND',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 5110,
      startTime: makeRealisticMatchTime({
        dayOffset: 31,
        istHour: 19,
        istMinute: 0,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'Barabati Stadium, Cuttack',
      inningsScores: [],
      squads: { home: SQUADS.IND, away: SQUADS.ENG },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-ind-eng-2nd-t20i',
      title: 'IND vs ENG — 2nd T20I',
      series: 'England T20I Tour of India, 2027',
      category: 'International',
      teams: { home: 'IND', away: 'ENG' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      battingTeam: 'IND',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 4920,
      startTime: makeRealisticMatchTime({
        dayOffset: 33,
        istHour: 19,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'Eden Gardens, Kolkata',
      inningsScores: [],
      squads: { home: SQUADS.IND, away: SQUADS.ENG },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-women-indw-saw-3rd-t20i',
      title: 'INDW vs SAW — 3rd T20I',
      series: 'South Africa Women Tour of India, 2026',
      category: 'Women',
      teams: { home: 'INDW', away: 'SAW' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'upcoming',
      innings: 1,
      battingTeam: 'INDW',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 4930,
      startTime: makeRealisticMatchTime({
        dayOffset: 2,
        istHour: 19,
        istMinute: 0,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'M. A. Chidambaram Stadium, Chennai',
      inningsScores: [],
      squads: { home: SQUADS.INDW, away: SQUADS.SAW },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    },
    {
      matchId: 'upcoming-domestic-ranji-sf',
      title: 'MUM vs DEL — Ranji Trophy Semi-Final',
      series: 'Ranji Trophy Elite, 2026',
      category: 'Domestic',
      teams: { home: 'MUM', away: 'DEL' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'upcoming',
      innings: 1,
      currentDay: 1,
      currentSession: 'Morning',
      battingTeam: 'MUM',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      target: null,
      resultSummary: '',
      viewCount: 3180,
      startTime: makeRealisticMatchTime({
        dayOffset: 4,
        istHour: 9,
        istMinute: 30,
        baseMs: now,
        ensureFuture: true,
      }),
      venue: 'Wankhede Stadium, Mumbai',
      inningsScores: [],
      squads: { home: SQUADS.MUM, away: SQUADS.DEL },
      scorecard: [],
      lastSeq: 0,
      lastSixBalls: [],
    }
  );

  // Backfill 2nd ODI for Australia Women tour of Sri Lanka 2026 (17 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'AUSW',
      format: 'ODI',
      totalRuns: 274,
      wicketsFallen: 7,
      oversStr: '50.0',
      battingSquad: SQUADS.AUSW,
      bowlingSquad: SQUADS.SLW,
      standoutBatters: [{ name: 'Beth Mooney', runs: 86, balls: 92 }],
      standoutBowlers: [{ name: 'Chamari Athapaththu', overs: '10.0', runs: 44, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SLW',
      format: 'ODI',
      totalRuns: 219,
      wicketsFallen: 10,
      oversStr: '46.2',
      battingSquad: SQUADS.SLW,
      bowlingSquad: SQUADS.AUSW,
      standoutBatters: [{ name: 'Harshitha Samarawickrama', runs: 67, balls: 78 }],
      standoutBowlers: [{ name: 'Megan Schutt', overs: '9.2', runs: 36, wickets: 4 }],
    });
    matches.push({
      matchId: 'recent-women-sl-aus-2nd-odi',
      title: 'SLW vs AUSW — 2nd ODI',
      series: 'Australia Women tour of Sri Lanka 2026',
      category: 'Women',
      teams: { home: 'SLW', away: 'AUSW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SLW',
      score: { runs: 219, wickets: 10, overs: 46, balls: 2 },
      target: 275,
      resultSummary: 'Australia Women won by 55 runs',
      toss: { winner: 'Australia Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Beth Mooney', summary: '86 (92)' },
      preview: 'Beth Mooney stroked 86 before Megan Schutt\'s 4/36 sealed a 55-run victory in Dambulla.',
      viewCount: 48600,
      startTime: makeRealisticMatchTime({ dayOffset: -10, istHour: 10, istMinute: 0, baseMs: baseNow }),
      venue: 'Rangiri Dambulla International Stadium, Dambulla',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.SLW, away: SQUADS.AUSW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['0', '1', '0', '4', '0', 'W'],
    });
  }

  // Backfill 1st ODI for Pakistan Women tour of West Indies 2026 (14 Dec 2026)
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'PAKW',
      format: 'ODI',
      totalRuns: 218,
      wicketsFallen: 8,
      oversStr: '50.0',
      battingSquad: SQUADS.PAKW,
      bowlingSquad: SQUADS.WIW,
      standoutBatters: [{ name: 'Sidra Amin', runs: 68, balls: 89 }],
      standoutBowlers: [{ name: 'Hayley Matthews', overs: '10.0', runs: 38, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'WIW',
      format: 'ODI',
      totalRuns: 219,
      wicketsFallen: 4,
      oversStr: '44.1',
      battingSquad: SQUADS.WIW,
      bowlingSquad: SQUADS.PAKW,
      standoutBatters: [{ name: 'Stafanie Taylor', runs: 78, balls: 91, notOut: true }],
      standoutBowlers: [{ name: 'Sadia Iqbal', overs: '10.0', runs: 41, wickets: 2 }],
    });
    matches.push({
      matchId: 'recent-women-wi-pak-1st-odi',
      title: 'WIW vs PAKW — 1st ODI',
      series: 'Pakistan Women tour of West Indies 2026',
      category: 'Women',
      teams: { home: 'WIW', away: 'PAKW' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'WIW',
      score: { runs: 219, wickets: 4, overs: 44, balls: 1 },
      target: 219,
      resultSummary: 'West Indies Women won by 6 wickets',
      toss: { winner: 'Pakistan Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Stafanie Taylor', summary: '78* (91)' },
      preview: 'Stafanie Taylor anchored West Indies Women to a 6-wicket win in the series opener.',
      viewCount: 31200,
      startTime: makeRealisticMatchTime({ dayOffset: -13, istHour: 19, istMinute: 0, baseMs: baseNow }),
      venue: 'Windsor Park, Roseau',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.WIW, away: SQUADS.PAKW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '0', '4', '1', '0', '4'],
    });
  }

  // Backfill 1st & 2nd ODI for England Tour of India, 2026
  for (const [num, offsetDays, resText, potmName, potmSum] of [
    ['1st', 50, 'India won by 7 wickets', 'Virat Kohli', '96 (88)'],
    ['2nd', 47, 'England won by 4 wickets', 'Joe Root', '104* (97)'],
  ]) {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'ENG',
      format: 'ODI',
      totalRuns: 278,
      wicketsFallen: 8,
      oversStr: '50.0',
      battingSquad: SQUADS.ENG,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [
        {
          name: 'Joe Root',
          runs: num === '2nd' ? 104 : 74,
          balls: num === '2nd' ? 97 : 92,
          notOut: num === '2nd',
        },
      ],
      standoutBowlers: [{ name: 'Jasprit Bumrah', overs: '10.0', runs: 46, wickets: 3 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'IND',
      format: 'ODI',
      totalRuns: num === '1st' ? 282 : 264,
      wicketsFallen: num === '1st' ? 3 : 10,
      oversStr: num === '1st' ? '45.2' : '48.1',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.ENG,
      standoutBatters: [{ name: 'Virat Kohli', runs: num === '1st' ? 96 : 62, balls: 88 }],
      standoutBowlers: [{ name: 'Jofra Archer', overs: '10.0', runs: 49, wickets: num === '1st' ? 2 : 4 }],
    });
    matches.push({
      matchId: `recent-legacy-ind-eng-${num}-odi`,
      title: `IND vs ENG — ${num} ODI`,
      series: 'England Tour of India, 2026',
      category: 'International',
      teams: { home: 'IND', away: 'ENG' },
      format: 'ODI',
      oversLimit: 50,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'IND',
      score: { runs: inn2.total, wickets: inn2.wickets, overs: Number(inn2.overs.split('.')[0]), balls: Number(inn2.overs.split('.')[1]) },
      target: 279,
      resultSummary: resText,
      toss: { winner: 'England', decision: 'Batting' },
      playerOfTheMatch: { name: potmName, summary: potmSum },
      viewCount: 8400,
      startTime: makeRealisticMatchTime({
        dayOffset: -offsetDays,
        istHour: 13,
        istMinute: 30,
        baseMs: now,
      }),
      venue: num === '1st' ? 'Vidarbha Cricket Association Stadium, Nagpur' : 'Barabati Stadium, Cuttack',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.IND, away: SQUADS.ENG },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '4', '0', '2', '1', '4'],
    });
  }

  // Backfill 1st, 2nd, 3rd Test for Border-Gavaskar Trophy, 2026
  for (const [num, offsetDays, resText, venue] of [
    ['1st', 41, 'India won by 142 runs', 'Optus Stadium, Perth'],
    ['2nd', 35, 'Australia won by 6 wickets', 'Adelaide Oval, Adelaide'],
    ['3rd', 29, 'Match Drawn', 'The Gabba, Brisbane'],
  ]) {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'IND',
      format: 'TEST',
      totalRuns: 312,
      wicketsFallen: 10,
      oversStr: '94.2',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.AUS,
      standoutBatters: [{ name: 'Shubman Gill', runs: 88, balls: 146 }],
      standoutBowlers: [{ name: 'Pat Cummins', overs: '22.2', runs: 68, wickets: 4 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'AUS',
      format: 'TEST',
      totalRuns: 268,
      wicketsFallen: 10,
      oversStr: '82.4',
      battingSquad: SQUADS.AUS,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Steve Smith', runs: 92, balls: 164 }],
      standoutBowlers: [{ name: 'Jasprit Bumrah', overs: '20.4', runs: 54, wickets: 4 }],
    });
    const inn3 = buildConsistentInnings({
      innings: 3,
      teamCode: 'IND',
      format: 'TEST',
      totalRuns: 254,
      wicketsFallen: 8,
      oversStr: '76.0',
      battingSquad: SQUADS.IND,
      bowlingSquad: SQUADS.AUS,
      standoutBatters: [{ name: 'Virat Kohli', runs: 84, balls: 138 }],
      standoutBowlers: [{ name: 'Mitchell Starc', overs: '19.0', runs: 62, wickets: 3 }],
    });
    inn3.declared = true;
    const inn4 = buildConsistentInnings({
      innings: 4,
      teamCode: 'AUS',
      format: 'TEST',
      totalRuns: num === '1st' ? 156 : num === '2nd' ? 299 : 212,
      wicketsFallen: num === '1st' ? 10 : num === '2nd' ? 4 : 6,
      oversStr: num === '1st' ? '52.1' : num === '2nd' ? '79.3' : '64.0',
      battingSquad: SQUADS.AUS,
      bowlingSquad: SQUADS.IND,
      standoutBatters: [{ name: 'Travis Head', runs: 68, balls: 84 }],
      standoutBowlers: [{ name: 'Jasprit Bumrah', overs: '18.0', runs: 44, wickets: num === '1st' ? 4 : 2 }],
    });
    matches.push({
      matchId: `recent-legacy-bgt-${num}-test`,
      title: `IND vs AUS — ${num} Test`,
      series: 'Border-Gavaskar Trophy, 2026',
      category: 'International',
      teams: { home: 'IND', away: 'AUS' },
      format: 'TEST',
      oversLimit: null,
      totalInnings: 4,
      status: 'completed',
      innings: 4,
      currentDay: 5,
      currentSession: 'Afternoon',
      battingTeam: 'AUS',
      score: { runs: inn4.total, wickets: inn4.wickets, overs: Number(inn4.overs.split('.')[0]), balls: Number(inn4.overs.split('.')[1]) },
      target: 299,
      resultSummary: resText,
      toss: { winner: 'India', decision: 'Batting' },
      playerOfTheMatch: {
        name: 'Jasprit Bumrah',
        summary: num === '1st' ? '8/98 Match Figures' : '6/98 Match Figures',
      },
      viewCount: 12400,
      startTime: makeRealisticMatchTime({
        dayOffset: -offsetDays,
        istHour: venue.includes('Adelaide') ? 9 : 5,
        istMinute: 30,
        baseMs: now,
      }),
      venue,
      inningsScores: [
        makeInningsScore(inn1),
        makeInningsScore(inn2),
        makeInningsScore(inn3),
        makeInningsScore(inn4),
      ],
      squads: { home: SQUADS.IND, away: SQUADS.AUS },
      scorecard: [inn1, inn2, inn3, inn4],
      lastSixBalls: ['0', '0', '1', '0', '4', '0'],
    });
  }

  // Backfill 1st T20I for South Africa Women Tour of India, 2026
  {
    const inn1 = buildConsistentInnings({
      innings: 1,
      teamCode: 'INDW',
      format: 'T20',
      totalRuns: 172,
      wicketsFallen: 5,
      oversStr: '20.0',
      battingSquad: SQUADS.INDW,
      bowlingSquad: SQUADS.SAW,
      standoutBatters: [{ name: 'Shafali Verma', runs: 58, balls: 34 }],
      standoutBowlers: [{ name: 'Marizanne Kapp', overs: '4.0', runs: 28, wickets: 2 }],
    });
    const inn2 = buildConsistentInnings({
      innings: 2,
      teamCode: 'SAW',
      format: 'T20',
      totalRuns: 151,
      wicketsFallen: 7,
      oversStr: '20.0',
      battingSquad: SQUADS.SAW,
      bowlingSquad: SQUADS.INDW,
      standoutBatters: [{ name: 'Laura Wolvaardt', runs: 54, balls: 42 }],
      standoutBowlers: [{ name: 'Deepti Sharma', overs: '4.0', runs: 24, wickets: 3 }],
    });
    matches.push({
      matchId: 'recent-legacy-indw-saw-1st-t20i',
      title: 'INDW vs SAW — 1st T20I',
      series: 'South Africa Women Tour of India, 2026',
      category: 'Women',
      teams: { home: 'INDW', away: 'SAW' },
      format: 'T20',
      oversLimit: 20,
      totalInnings: 2,
      status: 'completed',
      innings: 2,
      battingTeam: 'SAW',
      score: { runs: 151, wickets: 7, overs: 20, balls: 0 },
      target: 173,
      resultSummary: 'India Women won by 21 runs',
      toss: { winner: 'India Women', decision: 'Batting' },
      playerOfTheMatch: { name: 'Shafali Verma', summary: '58 (34)' },
      viewCount: 7900,
      startTime: makeRealisticMatchTime({
        dayOffset: -3,
        istHour: 19,
        istMinute: 0,
        baseMs: now,
      }),
      venue: 'M. A. Chidambaram Stadium, Chennai',
      inningsScores: [makeInningsScore(inn1), makeInningsScore(inn2)],
      squads: { home: SQUADS.INDW, away: SQUADS.SAW },
      scorecard: [inn1, inn2],
      lastSixBalls: ['1', '4', '0', '2', '0', 'W'],
    });
  }

  return matches;
}

function buildRecentNewsReports() {
  return [
    {
      articleId: 'dec2026-report-ind-sl-1st-t20i',
      title: 'Axar Patel four-for and Abhishek blitz power India past Sri Lanka in Rajkot',
      summary:
        'Sri Lanka reached 168/8 via Kamindu Mendis 58(26), before India chased 169/5 in 16.3 overs.',
      content:
        'India kicked off the T20I leg with a clinical five-wicket victory at Niranjan Shah Stadium.\n\nAxar Patel returned 4/26 in four tight overs to halt Sri Lanka at 168/8 before Abhishek Sharma struck 48 off 19 deliveries to break the back of the chase with 21 balls to spare.',
      category: 'Match Report',
      topicTag: 'SRI LANKA TOUR OF INDIA 2026',
      imageUrl: '/images/news/rajkot-t20-india-srilanka-win.jpg',
      relatedMatchId: 'recent-men-ind-sl-1st-t20i',
      publishedAt: new Date('2026-12-22T18:00:00Z'),
      isFeatured: false,
    },
    {
      articleId: 'dec2026-report-saw-indw-3rd-odi',
      title: 'Mandhana 137 and Shafali 4/31 seal 3-0 ODI sweep for India Women',
      summary:
        'India Women piled up 378/5 in Bloemfontein and bowled South Africa Women out for 224.',
      content:
        'India Women completed a dominant 3-0 ODI series sweep at Mangaung Oval.\n\nSmriti Mandhana anchored the 378/5 total with 137 off 117 balls before Shafali Verma claimed 4/31 in 6.3 overs to seal a 154-run triumph.',
      category: 'Women',
      topicTag: 'INDIA WOMEN TOUR OF SOUTH AFRICA DECEMBER 2026',
      imageUrl: '/images/news/bloemfontein-womens-odi-celebration.jpg',
      relatedMatchId: 'recent-women-sa-ind-3rd-odi',
      publishedAt: new Date('2026-12-22T16:30:00Z'),
      isFeatured: false,
    },
  ];
}

export async function ensureRecentMatchesDec2026() {
  const matches = buildRecentAndCompanionMatches();
  const reports = buildRecentNewsReports();

  await Promise.all([
    ...matches.map((doc) =>
      Match.findOneAndUpdate(
        { matchId: doc.matchId },
        { $set: doc },
        { upsert: true, returnDocument: 'after' }
      )
    ),
    Match.deleteMany({ matchId: { $in: ['upcoming-bgt-5th-test'] } }),
    ...reports.map((article) =>
      NewsArticle.findOneAndUpdate(
        { articleId: article.articleId },
        { $set: article },
        { upsert: true }
      )
    ),
  ]);

  return { seededMatches: matches.length, seededReports: reports.length };
}

const isCli =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCli) {
  connectDB()
    .then(async () => {
      const res = await ensureRecentMatchesDec2026();
      console.log(
        `Seeded ${res.seededMatches} matches and ${res.seededReports} match reports cleanly.`
      );
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Failed to seed Dec 2026 matches:', err);
      await mongoose.disconnect();
      process.exit(1);
    });
}
