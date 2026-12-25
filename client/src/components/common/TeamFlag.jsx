import { useEffect, useState } from 'react';

const FLAG_CDN_CODES = {
  IND: 'in',
  INDW: 'in',
  INDIA: 'in',
  'INDIA WOMEN': 'in',
  AUS: 'au',
  AUSW: 'au',
  AUSTRALIA: 'au',
  'AUSTRALIA WOMEN': 'au',
  ENG: 'gb-eng',
  ENGW: 'gb-eng',
  ENGLAND: 'gb-eng',
  'ENGLAND WOMEN': 'gb-eng',
  SL: 'lk',
  SLW: 'lk',
  'SRI LANKA': 'lk',
  'SRI LANKA WOMEN': 'lk',
  NZ: 'nz',
  NZW: 'nz',
  'NEW ZEALAND': 'nz',
  'NEW ZEALAND WOMEN': 'nz',
  SA: 'za',
  SAW: 'za',
  RSA: 'za',
  RSAW: 'za',
  'SOUTH AFRICA': 'za',
  'SOUTH AFRICA WOMEN': 'za',
  PAK: 'pk',
  PAKW: 'pk',
  PAKISTAN: 'pk',
  'PAKISTAN WOMEN': 'pk',
  BAN: 'bd',
  BANW: 'bd',
  BANGLADESH: 'bd',
  'BANGLADESH WOMEN': 'bd',
  AFG: 'af',
  AFGHANISTAN: 'af',
  IRE: 'ie',
  IREW: 'ie',
  IRELAND: 'ie',
  'IRELAND WOMEN': 'ie',
  ZIM: 'zw',
  ZIMBABWE: 'zw',
  UGA: 'ug',
  UGANDA: 'ug',
  MAS: 'my',
  MALAYSIA: 'my',
  NEP: 'np',
  NEPAL: 'np',
  GER: 'de',
  GERMANY: 'de',
  NAM: 'na',
  NAMIBIA: 'na',
  DEN: 'dk',
  DENMARK: 'dk',
  SIN: 'sg',
  SINGAPORE: 'sg',
  PNG: 'pg',
  'PAPUA NEW GUINEA': 'pg',
  KUW: 'kw',
  KUWAIT: 'kw',
  VAN: 'vu',
  VANUATU: 'vu',
  JER: 'je',
  JERSEY: 'je',
  OMA: 'om',
  OMAN: 'om',
  THA: 'th',
  THAILAND: 'th',
  UZB: 'uz',
  UZBEKISTAN: 'uz',
  BHR: 'bh',
  BAHRAIN: 'bh',
  MDV: 'mv',
  MALDIVES: 'mv',
  BHU: 'bt',
  BHUTAN: 'bt',
};

const EMBLEM_STYLES = {
  WI: 'bg-[#7A1F3D] text-amber-200 border-[#5d152d]',
  WIW: 'bg-[#7A1F3D] text-amber-200 border-[#5d152d]',
  MI: 'bg-[#004BA0] text-amber-300 border-[#003675]',
  CSK: 'bg-[#F9CD05] text-blue-950 border-amber-400',
  RCB: 'bg-[#C8102E] text-amber-200 border-red-900',
  KKR: 'bg-[#3A225D] text-amber-300 border-purple-950',
  MLR: 'bg-[#CC0000] text-white border-red-800',
  HBH: 'bg-[#5B2C8E] text-white border-purple-900',
  ADS: 'bg-[#0084D4] text-white border-sky-700',
  SYT: 'bg-[#78BE20] text-black border-lime-700',
  SYS: 'bg-[#E91E63] text-white border-pink-700',
  MUM: 'bg-[#1D4ED8] text-white border-blue-800',
  DEL: 'bg-[#0F766E] text-white border-teal-800',
};

export const TEST_TEAMS_LIST = [
  { code: 'IND', name: 'India', slug: 'india' },
  { code: 'AFG', name: 'Afghanistan', slug: 'afghanistan' },
  { code: 'IRE', name: 'Ireland', slug: 'ireland' },
  { code: 'PAK', name: 'Pakistan', slug: 'pakistan' },
  { code: 'AUS', name: 'Australia', slug: 'australia' },
  { code: 'SL', name: 'Sri Lanka', slug: 'sri-lanka' },
  { code: 'BAN', name: 'Bangladesh', slug: 'bangladesh' },
  { code: 'ENG', name: 'England', slug: 'england' },
  { code: 'WI', name: 'West Indies', slug: 'west-indies' },
  { code: 'SA', name: 'South Africa', slug: 'south-africa' },
  { code: 'ZIM', name: 'Zimbabwe', slug: 'zimbabwe' },
  { code: 'NZ', name: 'New Zealand', slug: 'new-zealand' },
];

export const ASSOCIATE_TEAMS_LIST = [
  { code: 'UGA', name: 'Uganda', slug: 'uganda' },
  { code: 'MAS', name: 'Malaysia', slug: 'malaysia' },
  { code: 'NEP', name: 'Nepal', slug: 'nepal' },
  { code: 'GER', name: 'Germany', slug: 'germany' },
  { code: 'NAM', name: 'Namibia', slug: 'namibia' },
  { code: 'DEN', name: 'Denmark', slug: 'denmark' },
  { code: 'SIN', name: 'Singapore', slug: 'singapore' },
  { code: 'PNG', name: 'Papua New Guinea', slug: 'papua-new-guinea' },
  { code: 'KUW', name: 'Kuwait', slug: 'kuwait' },
  { code: 'VAN', name: 'Vanuatu', slug: 'vanuatu' },
  { code: 'JER', name: 'Jersey', slug: 'jersey' },
  { code: 'OMA', name: 'Oman', slug: 'oman' },
];

export const FULL_TEAM_NAMES = {
  IND: 'India',
  AUS: 'Australia',
  ENG: 'England',
  SL: 'Sri Lanka',
  NZ: 'New Zealand',
  SA: 'South Africa',
  RSA: 'South Africa',
  PAK: 'Pakistan',
  BAN: 'Bangladesh',
  WI: 'West Indies',
  AFG: 'Afghanistan',
  IRE: 'Ireland',
  ZIM: 'Zimbabwe',
  UGA: 'Uganda',
  MAS: 'Malaysia',
  NEP: 'Nepal',
  GER: 'Germany',
  NAM: 'Namibia',
  DEN: 'Denmark',
  SIN: 'Singapore',
  PNG: 'Papua New Guinea',
  KUW: 'Kuwait',
  VAN: 'Vanuatu',
  JER: 'Jersey',
  OMA: 'Oman',
  THA: 'Thailand',
  UZB: 'Uzbekistan',
  BHR: 'Bahrain',
  MDV: 'Maldives',
  BHU: 'Bhutan',
  INDW: 'India Women',
  AUSW: 'Australia Women',
  ENGW: 'England Women',
  NZW: 'New Zealand Women',
  SAW: 'South Africa Women',
  RSAW: 'South Africa Women',
  SLW: 'Sri Lanka Women',
  PAKW: 'Pakistan Women',
  BANW: 'Bangladesh Women',
  WIW: 'West Indies Women',
  IREW: 'Ireland Women',
  MI: 'Mumbai Indians',
  CSK: 'Chennai Super Kings',
  RCB: 'Royal Challengers Bengaluru',
  KKR: 'Kolkata Knight Riders',
  MUM: 'Mumbai',
  DEL: 'Delhi',
  MLR: 'Melbourne Renegades',
  HBH: 'Hobart Hurricanes',
  ADS: 'Adelaide Strikers',
  SYT: 'Sydney Thunder',
  SYS: 'Sydney Sixers',
};

export function getFullTeamName(team = '') {
  const key = String(team).trim().toUpperCase();
  return FULL_TEAM_NAMES[key] || team;
}

export function getTeamSlug(team = '') {
  const fullName = getFullTeamName(team);
  return String(fullName || team)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function TeamFlag({ team = '', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const raw = String(team).trim();
  const key = raw.toUpperCase();
  const cdnCode = FLAG_CDN_CODES[key] || '';

  useEffect(() => {
    setImgFailed(false);
  }, [raw]);

  if (cdnCode && !imgFailed) {
    return (
      <img
        src={`https://flagcdn.com/w40/${cdnCode}.png`}
        alt={raw || 'Flag'}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`w-6 h-4 object-cover rounded-[2px] border border-gray-200 shrink-0 ${className}`}
      />
    );
  }

  // Distinct West Indies Maroon & Gold Crest Badge
  if (key === 'WI' || key === 'WIW' || key === 'WEST INDIES' || key === 'WEST INDIES WOMEN') {
    return (
      <span
        aria-label={raw}
        className={`inline-flex items-center justify-center w-6 h-4 rounded-[2px] bg-[#7A1F3D] border border-[#5d152d] shrink-0 ${className}`}
      >
        <svg viewBox="0 0 24 16" className="w-4 h-3" aria-hidden="true">
          <circle cx="12" cy="8" r="5" fill="#FBBF24" opacity="0.25" />
          <path d="M12 2.5L13.6 7H10.4L12 2.5Z" fill="#FCD34D" />
          <path d="M7.5 8.5C9.5 6.8 14.5 6.8 16.5 8.5" stroke="#FCD34D" strokeWidth="1.4" fill="none" />
          <rect x="10.2" y="8.5" width="1" height="5" fill="#FDE68A" />
          <rect x="12.8" y="8.5" width="1" height="5" fill="#FDE68A" />
        </svg>
      </span>
    );
  }

  const short = raw.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '?';
  const emblemClass =
    EMBLEM_STYLES[key] || 'bg-gray-100 text-gray-700 border-gray-300';

  return (
    <span
      aria-label={raw}
      className={`inline-flex items-center justify-center w-6 h-4 rounded-[2px] border text-[8px] font-black tracking-tighter shrink-0 ${emblemClass} ${className}`}
    >
      {short}
    </span>
  );
}
