export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const WS_URL = (
  import.meta.env.VITE_WS_URL || API_URL.replace(/^http/, 'ws')
).replace(/\/+$/, '');
export const MATCH_ID = 'demo';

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
