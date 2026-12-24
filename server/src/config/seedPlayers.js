import { Player } from '../models/Player.js';

export function slugifyPlayerName(name = '') {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const PLAYER_AVATARS = {
  'Rohit Sharma': 'https://commons.wikimedia.org/wiki/Special:FilePath/Rohit_Sharma.jpg?width=250',
  'Shubman Gill': 'https://commons.wikimedia.org/wiki/Special:FilePath/Shubman_Gill_2023.jpg?width=250',
  'Virat Kohli': 'https://commons.wikimedia.org/wiki/Special:FilePath/Virat_Kohli_portrait.jpg?width=250',
  'Suryakumar Yadav': 'https://commons.wikimedia.org/wiki/Special:FilePath/Suryakumar_Yadav_(1).jpg?width=250',
  'Rishabh Pant': 'https://commons.wikimedia.org/wiki/Special:FilePath/Rishabh_Pant.jpg?width=250',
  'Hardik Pandya': 'https://commons.wikimedia.org/wiki/Special:FilePath/Hardik_Pandya_2020.jpg?width=250',
  'Ravindra Jadeja': 'https://commons.wikimedia.org/wiki/Special:FilePath/Ravindra_Jadeja_in_2018.jpg?width=250',
  'Axar Patel': 'https://commons.wikimedia.org/wiki/Special:FilePath/Axar.Patel.jpg?width=250',
  'Jasprit Bumrah': 'https://commons.wikimedia.org/wiki/Special:FilePath/Jasprit_Bumrah.jpg?width=250',
  'Ishan Kishan': 'https://commons.wikimedia.org/wiki/Special:FilePath/Ishan_Kishan.jpg?width=250',
  'Pat Cummins': 'https://commons.wikimedia.org/wiki/Special:FilePath/Pat_Cummins.jpg?width=250',
  'Joe Root': 'https://commons.wikimedia.org/wiki/Special:FilePath/Joe_root.jpg?width=250',
  'Ben Stokes': 'https://commons.wikimedia.org/wiki/Special:FilePath/Ben_Stokes.jpg?width=250',
  'Smriti Mandhana': 'https://commons.wikimedia.org/wiki/Special:FilePath/Smriti_Mandhana_in_2025.jpg?width=250',
};

const RAW_PLAYERS = [
  // IND
  ['R. Sharma', 'Rohit Sharma', 'India', 'IND', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Apr 30, 1987', 'Nagpur, Maharashtra', 'MI'],
  ['S. Gill', 'Shubman Gill', 'India', 'IND', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Sep 08, 1999', 'Fazilka, Punjab', 'GT'],
  ['V. Kohli', 'Virat Kohli', 'India', 'IND', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm medium', 'Nov 05, 1988', 'Delhi', 'RCB'],
  ['S. Yadav', 'Suryakumar Yadav', 'India', 'IND', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Sep 14, 1990', 'Mumbai', 'MI'],
  ['R. Pant', 'Rishabh Pant', 'India', 'IND', 'Men', 'WK-Batter', 'Left Handed Bat', '', 'Oct 04, 1997', 'Roorkee, Uttarakhand', 'DC'],
  ['H. Pandya', 'Hardik Pandya', 'India', 'IND', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm fast-medium', 'Oct 11, 1993', 'Choryasi, Gujarat', 'MI'],
  ['R. Jadeja', 'Ravindra Jadeja', 'India', 'IND', 'Men', 'Bowling Allrounder', 'Left Handed Bat', 'Slow left-arm orthodox', 'Dec 06, 1988', 'Navagam-Khed, Gujarat', 'CSK'],
  ['A. Patel', 'Axar Patel', 'India', 'IND', 'Men', 'Bowling Allrounder', 'Left Handed Bat', 'Slow left-arm orthodox', 'Jan 20, 1994', 'Anand, Gujarat', 'DC'],
  ['K. Yadav', 'Kuldeep Yadav', 'India', 'IND', 'Men', 'Bowler', 'Left Handed Bat', 'Left-arm wrist-spin', 'Dec 14, 1994', 'Kanpur, Uttar Pradesh', 'DC'],
  ['J. Bumrah', 'Jasprit Bumrah', 'India', 'IND', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Dec 06, 1993', 'Ahmedabad, Gujarat', 'MI'],
  ['A. Singh', 'Arshdeep Singh', 'India', 'IND', 'Men', 'Bowler', 'Left Handed Bat', 'Left-arm medium-fast', 'Feb 05, 1999', 'Guna, Madhya Pradesh', 'PBKS'],
  ['M. Siraj', 'Mohammed Siraj', 'India', 'IND', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Mar 13, 1994', 'Hyderabad', 'RCB'],
  // AUS
  ['T. Head', 'Travis Head', 'Australia', 'AUS', 'Men', 'Batter', 'Left Handed Bat', 'Right-arm offbreak', 'Dec 29, 1993', 'Adelaide, South Australia', 'SRH'],
  ['M. Marsh', 'Mitchell Marsh', 'Australia', 'AUS', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm medium', 'Oct 20, 1991', 'Attadale, Perth', 'LSG'],
  ['S. Smith', 'Steve Smith', 'Australia', 'AUS', 'Men', 'Batter', 'Right Handed Bat', 'Legbreak googly', 'Jun 02, 1989', 'Sydney, NSW', 'AUS'],
  ['G. Maxwell', 'Glenn Maxwell', 'Australia', 'AUS', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm offbreak', 'Oct 14, 1988', 'Melbourne, Victoria', 'RCB'],
  ['J. Inglis', 'Josh Inglis', 'Australia', 'AUS', 'Men', 'WK-Batter', 'Right Handed Bat', '', 'Mar 04, 1995', 'Leeds, England', 'PBKS'],
  ['M. Stoinis', 'Marcus Stoinis', 'Australia', 'AUS', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm medium', 'Aug 16, 1989', 'Perth, WA', 'PBKS'],
  ['T. David', 'Tim David', 'Australia', 'AUS', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Mar 16, 1996', 'Singapore', 'MI'],
  ['P. Cummins', 'Pat Cummins', 'Australia', 'AUS', 'Men', 'Bowling Allrounder', 'Right Handed Bat', 'Right-arm fast', 'May 08, 1993', 'Westmead, Sydney', 'SRH'],
  ['M. Starc', 'Mitchell Starc', 'Australia', 'AUS', 'Men', 'Bowler', 'Left Handed Bat', 'Left-arm fast', 'Jan 30, 1990', 'Baulkham Hills, Sydney', 'KKR'],
  ['A. Zampa', 'Adam Zampa', 'Australia', 'AUS', 'Men', 'Bowler', 'Right Handed Bat', 'Legbreak googly', 'Mar 31, 1992', 'Shellharbour, NSW', 'RR'],
  ['J. Hazlewood', 'Josh Hazlewood', 'Australia', 'AUS', 'Men', 'Bowler', 'Left Handed Bat', 'Right-arm fast-medium', 'Jan 08, 1991', 'Tamworth, NSW', 'RCB'],
  // MI & CSK & RCB & KKR
  ['I. Kishan', 'Ishan Kishan', 'India', 'MI', 'Men', 'WK-Batter', 'Left Handed Bat', '', 'Jul 18, 1998', 'Patna, Bihar', 'MI'],
  ['T. Varma', 'Tilak Varma', 'India', 'MI', 'Men', 'Batter', 'Left Handed Bat', 'Right-arm offbreak', 'Nov 08, 2002', 'Hyderabad', 'MI'],
  ['G. Coetzee', 'Gerald Coetzee', 'South Africa', 'SA', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Oct 02, 2000', 'Bloemfontein', 'MI'],
  ['P. Chawla', 'Piyush Chawla', 'India', 'MI', 'Men', 'Bowler', 'Left Handed Bat', 'Legbreak', 'Dec 24, 1988', 'Aligarh', 'MI'],
  ['A. Madhwal', 'Akash Madhwal', 'India', 'MI', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm medium', 'Nov 25, 1993', 'Roorkee', 'MI'],
  ['N. Dhir', 'Naman Dhir', 'India', 'MI', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm offbreak', 'Dec 31, 1999', 'Ambala', 'MI'],
  ['R. Gaikwad', 'Ruturaj Gaikwad', 'India', 'CSK', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Jan 31, 1997', 'Pune', 'CSK'],
  ['R. Ravindra', 'Rachin Ravindra', 'New Zealand', 'NZ', 'Men', 'Batting Allrounder', 'Left Handed Bat', 'Slow left-arm orthodox', 'Nov 18, 1999', 'Wellington', 'CSK'],
  ['A. Rahane', 'Ajinkya Rahane', 'India', 'CSK', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm medium', 'Jun 06, 1988', 'Ashwi-KD', 'CSK'],
  ['S. Dube', 'Shivam Dube', 'India', 'CSK', 'Men', 'Batting Allrounder', 'Left Handed Bat', 'Right-arm medium', 'Jun 26, 1993', 'Mumbai', 'CSK'],
  ['D. Mitchell', 'Daryl Mitchell', 'New Zealand', 'NZ', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm medium', 'May 20, 1991', 'Hamilton', 'CSK'],
  ['MS Dhoni', 'MS Dhoni', 'India', 'CSK', 'Men', 'WK-Batter', 'Right Handed Bat', 'Right-arm medium', 'Jul 07, 1981', 'Ranchi', 'CSK'],
  ['S. Thakur', 'Shardul Thakur', 'India', 'CSK', 'Men', 'Bowling Allrounder', 'Right Handed Bat', 'Right-arm medium-fast', 'Oct 16, 1991', 'Palghar', 'CSK'],
  ['D. Chahar', 'Deepak Chahar', 'India', 'CSK', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm medium', 'Aug 07, 1992', 'Agra', 'CSK'],
  ['M. Pathirana', 'Matheesha Pathirana', 'Sri Lanka', 'CSK', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Dec 18, 2002', 'Kandy', 'CSK'],
  ['T. Deshpande', 'Tushar Deshpande', 'India', 'CSK', 'Men', 'Bowler', 'Left Handed Bat', 'Right-arm medium', 'May 15, 1995', 'Mumbai', 'CSK'],
  ['F. du Plessis', 'Faf du Plessis', 'South Africa', 'RCB', 'Men', 'Batter', 'Right Handed Bat', 'Legbreak', 'Jul 13, 1984', 'Pretoria', 'RCB'],
  ['R. Patidar', 'Rajat Patidar', 'India', 'RCB', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Jun 01, 1993', 'Indore', 'RCB'],
  ['C. Green', 'Cameron Green', 'Australia', 'RCB', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm fast-medium', 'Jun 03, 1999', 'Subiaco', 'RCB'],
  ['J. Sharma', 'Jitesh Sharma', 'India', 'RCB', 'Men', 'WK-Batter', 'Right Handed Bat', '', 'Oct 22, 1993', 'Amravati', 'RCB'],
  ['Y. Dayal', 'Yash Dayal', 'India', 'RCB', 'Men', 'Bowler', 'Left Handed Bat', 'Left-arm medium-fast', 'Dec 13, 1997', 'Prayagraj', 'RCB'],
  ['K. Sharma', 'Karn Sharma', 'India', 'RCB', 'Men', 'Bowler', 'Left Handed Bat', 'Legbreak', 'Oct 23, 1987', 'Meerut', 'RCB'],
  ['S. Sharma', 'Suyash Sharma', 'India', 'RCB', 'Men', 'Bowler', 'Right Handed Bat', 'Legbreak googly', 'May 15, 2003', 'Delhi', 'RCB'],
  ['S. Narine', 'Sunil Narine', 'West Indies', 'KKR', 'Men', 'Bowling Allrounder', 'Left Handed Bat', 'Right-arm offbreak', 'May 26, 1988', 'Arima', 'KKR'],
  ['A. Raghuvanshi', 'Angkrish Raghuvanshi', 'India', 'KKR', 'Men', 'Batter', 'Right Handed Bat', 'Slow left-arm orthodox', 'Jun 05, 2004', 'Delhi', 'KKR'],
  ['S. Iyer', 'Shreyas Iyer', 'India', 'KKR', 'Men', 'Batter', 'Right Handed Bat', 'Legbreak', 'Dec 06, 1994', 'Mumbai', 'KKR'],
  ['V. Iyer', 'Venkatesh Iyer', 'India', 'KKR', 'Men', 'Batting Allrounder', 'Left Handed Bat', 'Right-arm medium', 'Dec 25, 1994', 'Indore', 'KKR'],
  ['R. Singh', 'Rinku Singh', 'India', 'KKR', 'Men', 'Batter', 'Left Handed Bat', 'Right-arm offbreak', 'Oct 12, 1997', 'Aligarh', 'KKR'],
  ['A. Russell', 'Andre Russell', 'West Indies', 'KKR', 'Men', 'Bowling Allrounder', 'Right Handed Bat', 'Right-arm fast', 'Apr 29, 1988', 'Kingston', 'KKR'],
  ['H. Rana', 'Harshit Rana', 'India', 'KKR', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast-medium', 'Dec 22, 2001', 'Delhi', 'KKR'],
  ['V. Chakravarthy', 'Varun Chakravarthy', 'India', 'KKR', 'Men', 'Bowler', 'Right Handed Bat', 'Legbreak googly', 'Aug 29, 1991', 'Bidar', 'KKR'],
  ['V. Arora', 'Vaibhav Arora', 'India', 'KKR', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm medium-fast', 'Dec 14, 1997', 'Ambala', 'KKR'],
  // ENG, SA, NZ
  ['P. Salt', 'Phil Salt', 'England', 'ENG', 'Men', 'WK-Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Aug 28, 1996', 'Bodelwyddan', 'KKR'],
  ['B. Duckett', 'Ben Duckett', 'England', 'ENG', 'Men', 'Batter', 'Left Handed Bat', '', 'Oct 17, 1994', 'Farnborough', 'ENG'],
  ['J. Root', 'Joe Root', 'England', 'ENG', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Dec 30, 1990', 'Sheffield', 'ENG'],
  ['H. Brook', 'Harry Brook', 'England', 'ENG', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm medium', 'Feb 22, 1999', 'Keighley', 'ENG'],
  ['J. Buttler', 'Jos Buttler', 'England', 'ENG', 'Men', 'WK-Batter', 'Right Handed Bat', '', 'Sep 08, 1990', 'Taunton', 'RR'],
  ['L. Livingstone', 'Liam Livingstone', 'England', 'ENG', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Legbreak', 'Aug 04, 1993', 'Barrow-in-Furness', 'PBKS'],
  ['B. Stokes', 'Ben Stokes', 'England', 'ENG', 'Men', 'Batting Allrounder', 'Left Handed Bat', 'Right-arm fast-medium', 'Jun 04, 1991', 'Christchurch', 'ENG'],
  ['A. Rashid', 'Adil Rashid', 'England', 'ENG', 'Men', 'Bowler', 'Right Handed Bat', 'Legbreak', 'Feb 17, 1988', 'Bradford', 'ENG'],
  ['J. Archer', 'Jofra Archer', 'England', 'ENG', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Apr 01, 1995', 'Bridgetown', 'ENG'],
  ['M. Wood', 'Mark Wood', 'England', 'ENG', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Jan 11, 1990', 'Ashington', 'ENG'],
  ['G. Atkinson', 'Gus Atkinson', 'England', 'ENG', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Jan 19, 1998', 'Chelsea', 'ENG'],
  ['Q. de Kock', 'Quinton de Kock', 'South Africa', 'SA', 'Men', 'WK-Batter', 'Left Handed Bat', '', 'Dec 17, 1992', 'Johannesburg', 'LSG'],
  ['R. Hendricks', 'Reeza Hendricks', 'South Africa', 'SA', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Aug 14, 1989', 'Kimberley', 'SA'],
  ['A. Markram', 'Aiden Markram', 'South Africa', 'SA', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm offbreak', 'Oct 04, 1994', 'Centurion', 'SRH'],
  ['H. Klaasen', 'Heinrich Klaasen', 'South Africa', 'SA', 'Men', 'WK-Batter', 'Right Handed Bat', '', 'Jul 30, 1991', 'Pretoria', 'SRH'],
  ['D. Miller', 'David Miller', 'South Africa', 'SA', 'Men', 'Batter', 'Left Handed Bat', 'Right-arm offbreak', 'Jun 10, 1989', 'Pietermaritzburg', 'GT'],
  ['M. Jansen', 'Marco Jansen', 'South Africa', 'SA', 'Men', 'Bowling Allrounder', 'Right Handed Bat', 'Left-arm fast', 'May 01, 2000', 'Klerksdorp', 'SRH'],
  ['K. Maharaj', 'Keshav Maharaj', 'South Africa', 'SA', 'Men', 'Bowler', 'Right Handed Bat', 'Slow left-arm orthodox', 'Feb 07, 1990', 'Durban', 'SA'],
  ['K. Rabada', 'Kagiso Rabada', 'South Africa', 'SA', 'Men', 'Bowler', 'Left Handed Bat', 'Right-arm fast', 'May 25, 1995', 'Johannesburg', 'PBKS'],
  ['A. Nortje', 'Anrich Nortje', 'South Africa', 'SA', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Nov 16, 1993', 'Uitenhage', 'DC'],
  ['T. Shamsi', 'Tabraiz Shamsi', 'South Africa', 'SA', 'Men', 'Bowler', 'Right Handed Bat', 'Left-arm wrist-spin', 'Feb 18, 1990', 'Johannesburg', 'SA'],
  ['D. Conway', 'Devon Conway', 'New Zealand', 'NZ', 'Men', 'WK-Batter', 'Left Handed Bat', '', 'Jul 08, 1991', 'Johannesburg', 'CSK'],
  ['K. Williamson', 'Kane Williamson', 'New Zealand', 'NZ', 'Men', 'Batter', 'Right Handed Bat', 'Right-arm offbreak', 'Aug 08, 1990', 'Tauranga', 'GT'],
  ['G. Phillips', 'Glenn Phillips', 'New Zealand', 'NZ', 'Men', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm offbreak', 'Dec 06, 1996', 'East London', 'SRH'],
  ['M. Santner', 'Mitchell Santner', 'New Zealand', 'NZ', 'Men', 'Bowling Allrounder', 'Left Handed Bat', 'Slow left-arm orthodox', 'Feb 05, 1992', 'Hamilton', 'CSK'],
  ['T. Southee', 'Tim Southee', 'New Zealand', 'NZ', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm medium-fast', 'Dec 11, 1988', 'Whangarei', 'NZ'],
  ['T. Boult', 'Trent Boult', 'New Zealand', 'NZ', 'Men', 'Bowler', 'Right Handed Bat', 'Left-arm fast-medium', 'Jul 22, 1989', 'Rotorua', 'RR'],
  ['M. Henry', 'Matt Henry', 'New Zealand', 'NZ', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast-medium', 'Dec 14, 1991', 'Christchurch', 'NZ'],
  ['L. Ferguson', 'Lockie Ferguson', 'New Zealand', 'NZ', 'Men', 'Bowler', 'Right Handed Bat', 'Right-arm fast', 'Jun 13, 1991', 'Auckland', 'RCB'],
  ['I. Sodhi', 'Ish Sodhi', 'New Zealand', 'NZ', 'Men', 'Bowler', 'Right Handed Bat', 'Legbreak', 'Oct 31, 1992', 'Ludhiana', 'NZ'],
  // Women
  ['S. Mandhana', 'Smriti Mandhana', 'India', 'INDW', 'Women', 'Batter', 'Left Handed Bat', 'Right-arm offbreak', 'Jul 18, 1996', 'Mumbai', 'RCB'],
  ['H. Kaur', 'Harmanpreet Kaur', 'India', 'INDW', 'Women', 'Batting Allrounder', 'Right Handed Bat', 'Right-arm offbreak', 'Mar 08, 1989', 'Moga, Punjab', 'MI'],
  ['D. Sharma', 'Deepti Sharma', 'India', 'INDW', 'Women', 'Bowling Allrounder', 'Left Handed Bat', 'Right-arm offbreak', 'Aug 24, 1997', 'Agra', 'UPW'],
  ['L. Wolvaardt', 'Laura Wolvaardt', 'South Africa', 'SAW', 'Women', 'Batter', 'Right Handed Bat', '', 'Apr 26, 1999', 'Cape Town', 'GG'],
];

function buildCareerForPlayer(role, seedNum) {
  const isBowler = role === 'Bowler';
  const isAllrounder = role.includes('Allrounder');

  const testMatches = 22 + (seedNum % 45);
  const odiMatches = 48 + (seedNum % 90);
  const t20Matches = 54 + (seedNum % 75);

  const batScale = isBowler ? 0.25 : isAllrounder ? 0.72 : 1;
  const bowlScale = isBowler ? 1 : isAllrounder ? 0.7 : 0.08;

  const makeBat = (m, mul, srBase) => {
    const inn = Math.max(1, Math.round(m * (isBowler ? 0.65 : 0.95)));
    const runs = Math.round(inn * (18 + (seedNum % 25)) * mul * batScale);
    const balls = Math.max(10, Math.round((runs / srBase) * 100));
    const avg = Number((runs / Math.max(1, inn - Math.round(inn * 0.14))).toFixed(2));
    const sr = Number(((runs / balls) * 100).toFixed(2));
    const hundreds = batScale > 0.5 ? Math.floor(runs / 950) : 0;
    const fifties = Math.max(isBowler ? 0 : 2, Math.floor(runs / 260));
    const minHs =
      hundreds > 0
        ? 104 + (seedNum % 72)
        : fifties > 0
        ? 54 + (seedNum % 38)
        : 22 + (seedNum % 24);
    const rawHs = Math.round((45 + (seedNum % 95)) * (batScale < 0.4 ? 0.5 : 1));
    const hs = Math.min(runs, Math.max(minHs, rawHs));
    return {
      matches: m,
      innings: inn,
      runs,
      highScore: `${hs}${seedNum % 3 === 0 ? '*' : ''}`,
      avg,
      balls,
      sr,
      hundreds,
      fifties,
      fours: Math.round(runs * 0.095),
      sixes: Math.round(runs * (srBase > 110 ? 0.042 : 0.015)),
    };
  };

  const makeBowl = (m, econBase) => {
    const inn = bowlScale > 0.2 ? Math.max(1, Math.round(m * 0.92)) : Math.max(0, Math.round(m * 0.1));
    const wickets = Math.round(inn * (1.1 + (seedNum % 7) * 0.14) * bowlScale);
    const runs = Math.max(wickets * 18, Math.round(wickets * (21 + (seedNum % 10))));
    const balls = Math.max(wickets * 14, Math.round((runs / econBase) * 6));
    const bestWkts =
      wickets > 0
        ? Math.min(
            wickets,
            isBowler
              ? Math.min(7, 3 + (seedNum % 4))
              : isAllrounder
              ? Math.min(5, 2 + (seedNum % 3))
              : Math.min(2, wickets)
          )
        : 0;
    const bestRuns = bestWkts > 0 ? Math.min(runs, bestWkts * 9 + (seedNum % 18)) : 0;
    return {
      matches: m,
      innings: inn,
      wickets,
      bestFigures: bestWkts > 0 ? `${bestWkts}/${bestRuns}` : '-',
      avg: wickets > 0 ? Number((runs / wickets).toFixed(2)) : 0,
      econ: balls > 0 ? Number((runs / (balls / 6)).toFixed(2)) : 0,
      sr: wickets > 0 ? Number((balls / wickets).toFixed(2)) : 0,
      fiveWickets: bowlScale > 0.5 && bestWkts >= 5 ? Math.max(1, Math.floor(wickets / 45)) : 0,
    };
  };

  return {
    batting: {
      TEST: makeBat(testMatches, 1.35, 56 + (seedNum % 14)),
      ODI: makeBat(odiMatches, 1.1, 88 + (seedNum % 18)),
      T20: makeBat(t20Matches, 0.8, 128 + (seedNum % 28)),
    },
    bowling: {
      TEST: makeBowl(testMatches, 2.9 + (seedNum % 7) * 0.15),
      ODI: makeBowl(odiMatches, 4.9 + (seedNum % 8) * 0.2),
      T20: makeBowl(t20Matches, 6.8 + (seedNum % 9) * 0.22),
    },
  };
}

export async function ensurePlayers() {
  const now = Date.now();
  const operations = RAW_PLAYERS.map((row, idx) => {
    const [
      shortName,
      name,
      country,
      teamCode,
      gender,
      role,
      battingStyle,
      bowlingStyle,
      born,
      birthPlace,
      franchise,
    ] = row;
    const playerId = slugifyPlayerName(shortName);
    const seedNum = idx + 11;
    const careerStats = buildCareerForPlayer(role, seedNum);

    const isBat = role === 'Batter' || role === 'WK-Batter' || role === 'Batting Allrounder';
    const isBowl = role === 'Bowler' || role === 'Bowling Allrounder';
    const isAR = role.includes('Allrounder');

    const cleanTeams = Array.from(
      new Set([country, franchise && franchise !== teamCode ? franchise : ''].filter(Boolean))
    );

    const doc = {
      playerId,
      name,
      shortName,
      country,
      teamCode,
      gender,
      role,
      battingStyle,
      bowlingStyle,
      born,
      birthPlace,
      bio: `${name} is a prominent ${country} ${role.toLowerCase()} known for high-impact performances across Test, ODI, and T20 cricket.`,
      iccRankings: {
        batting: {
          test: isBat ? 4 + ((idx * 3) % 35) : null,
          odi: isBat ? 3 + ((idx * 5) % 32) : null,
          t20: isBat ? 2 + ((idx * 4) % 30) : null,
        },
        bowling: {
          test: isBowl ? 2 + ((idx * 3) % 28) : null,
          odi: isBowl ? 3 + ((idx * 4) % 26) : null,
          t20: isBowl ? 2 + ((idx * 5) % 25) : null,
        },
        allRounder: {
          test: isAR ? 2 + ((idx * 2) % 15) : null,
          odi: isAR ? 2 + ((idx * 3) % 15) : null,
          t20: isAR ? 1 + ((idx * 2) % 14) : null,
        },
      },
      recentMatches: [
        {
          matchId: 'completed-t20-1',
          matchTitle: 'MI vs CSK — T20 Classic',
          opponent: teamCode === 'CSK' ? 'MI' : 'CSK',
          format: 'T20',
          date: new Date(now - 6 * 3600 * 1000),
          batting: {
            runs: isBat ? 24 + (idx % 45) : 6 + (idx % 12),
            balls: isBat ? 16 + (idx % 20) : 5 + (idx % 8),
            fours: isBat ? 2 + (idx % 5) : 1,
            sixes: isBat ? idx % 4 : 0,
            dismissal: idx % 3 === 0 ? 'not out' : 'c sub b Bowler',
          },
          bowling: {
            overs: isBowl || isAR ? '4.0' : '0.0',
            maidens: 0,
            runs: isBowl || isAR ? 24 + (idx % 16) : 0,
            wickets: isBowl || isAR ? 1 + (idx % 3) : 0,
            econ: isBowl || isAR ? Number(((24 + (idx % 16)) / 4).toFixed(2)) : 0,
          },
        },
        {
          matchId: 'completed-odi-1',
          matchTitle: 'IND vs ENG — 3rd ODI',
          opponent: teamCode === 'ENG' ? 'IND' : 'ENG',
          format: 'ODI',
          date: new Date(now - 24 * 3600 * 1000),
          batting: {
            runs: isBat ? 38 + (idx % 60) : 8 + (idx % 14),
            balls: isBat ? 40 + (idx % 45) : 10 + (idx % 10),
            fours: isBat ? 4 + (idx % 6) : 1,
            sixes: isBat ? idx % 3 : 0,
            dismissal: 'b Bowler',
          },
          bowling: {
            overs: isBowl || isAR ? '9.0' : '0.0',
            maidens: isBowl ? 1 : 0,
            runs: isBowl || isAR ? 42 + (idx % 20) : 0,
            wickets: isBowl || isAR ? 1 + (idx % 3) : 0,
            econ: isBowl || isAR ? Number(((42 + (idx % 20)) / 9).toFixed(2)) : 0,
          },
        },
      ],
    };

    const avatarUrl = PLAYER_AVATARS[name] || '';

    return Player.findOneAndUpdate(
      { playerId },
      {
        $set: { avatarUrl, careerStats, teams: cleanTeams },
        $setOnInsert: doc,
      },
      { upsert: true }
    );
  });

  await Promise.all(operations);
}
