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
  BAN: 'bd',
  BANW: 'bd',
  BANGLADESH: 'bd',
  AFG: 'af',
  AFGHANISTAN: 'af',
  IRE: 'ie',
  IRELAND: 'ie',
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
  INDW: 'India Women',
  AUSW: 'Australia Women',
  ENGW: 'England Women',
  NZW: 'New Zealand Women',
  SAW: 'South Africa Women',
  RSAW: 'South Africa Women',
  BANW: 'Bangladesh Women',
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
