export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const WS_URL = (
  import.meta.env.VITE_WS_URL || API_URL.replace(/^http/, 'ws')
).replace(/\/+$/, '');
export const MATCH_ID = 'demo';
export const NEWS_FALLBACK_IMAGE = '/images/news/fallback-cricket.jpg';

export function matchHasPointsTable(match) {
  if (!match) return false;
  if (typeof match.hasPointsTable === 'boolean') return match.hasPointsTable;
  if (match.seriesType) return match.seriesType !== 'bilateral';
  if (match.category === 'League' || match.category === 'Domestic') return true;
  const sName = String(match.series || match.title || '').toLowerCase();
  return (
    sName.includes('tri') ||
    sName.includes('world cup') ||
    sName.includes('champions trophy') ||
    sName.includes('asia cup') ||
    sName.includes('ranji') ||
    sName.includes('ipl') ||
    sName.includes('wpl') ||
    sName.includes('bbl') ||
    sName.includes('psl') ||
    sName.includes('big bash') ||
    sName.includes('league')
  );
}

export function handleNewsImageError(event) {
  const img = event?.currentTarget;
  if (!img || img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = NEWS_FALLBACK_IMAGE;
}

export const NEWS_CATEGORIES = [
  { slug: 'all-stories', label: 'All Stories' },
  { slug: 'premium-editorials', label: 'Premium Editorials' },
  { slug: 'latest-news', label: 'Latest News' },
  { slug: 'topics', label: 'Topics' },
  { slug: 'spotlight', label: 'Spotlight' },
  { slug: 'opinions', label: 'Opinions' },
  { slug: 'specials', label: 'Specials' },
  { slug: 'stats-analysis', label: 'Stats & Analysis' },
  { slug: 'interviews', label: 'Interviews' },
  { slug: 'live-blogs', label: 'Live Blogs' },
  { slug: 'harsha-bhogle', label: 'Harsha Bhogle' },
];

export function getFormatBadgeClass(format) {
  switch (format) {
    case 'T20':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'ODI':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'TEST':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

export function getOutcomeBadgeClass(outcome) {
  switch (outcome) {
    case '0':
      return 'bg-gray-200 text-gray-700';
    case '1':
    case '2':
    case '3':
      return 'bg-slate-200 text-slate-800';
    case '4':
      return 'bg-blue-600 text-white';
    case '6':
      return 'bg-purple-600 text-white ring-2 ring-emerald-400';
    case 'W':
      return 'bg-red-600 text-white';
    case 'WD':
    case 'NB':
      return 'bg-amber-400 text-amber-950';
    default:
      return 'bg-gray-200 text-gray-800';
  }
}

export function getSquareBallTileClass(outcome) {
  switch (outcome) {
    case '4':
      return 'bg-blue-500 text-white border border-blue-600';
    case '6':
      return 'bg-purple-600 text-white border border-purple-700';
    case 'W':
      return 'bg-red-600 text-white border border-red-700';
    case 'WD':
    case 'NB':
      return 'bg-gray-200 text-gray-800 border border-gray-300';
    case '0':
    case '1':
    case '2':
    case '3':
      return 'bg-sky-50 text-sky-900 border border-sky-200';
    default:
      return 'bg-gray-100 text-gray-800 border border-gray-200';
  }
}

export function getTeamBadgeColor(code = '') {
  const upper = String(code).toUpperCase();
  if (upper.startsWith('IND')) return 'bg-blue-600 text-white';
  if (upper.startsWith('AUS')) return 'bg-amber-400 text-amber-950';
  if (upper.startsWith('ENG')) return 'bg-rose-600 text-white';
  if (upper.startsWith('SA')) return 'bg-emerald-700 text-white';
  if (upper.startsWith('NZ')) return 'bg-gray-900 text-white';
  if (upper === 'CSK') return 'bg-yellow-400 text-yellow-950';
  if (upper === 'MI') return 'bg-sky-600 text-white';
  if (upper === 'RCB') return 'bg-red-700 text-white';
  if (upper === 'KKR') return 'bg-purple-800 text-amber-300';
  return 'bg-slate-700 text-white';
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return '';
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
