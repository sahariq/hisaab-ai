import { CircleAlert, CircleCheck, CircleX } from 'lucide-react';

/**
 * Shariah status arrives as "Halal" (holdings) or "HALAL" (screening endpoints).
 * Normalise to a key and keep colour, icon and label together so status is never colour alone.
 */
export const STATUS = {
  halal: { label: 'Halal', icon: CircleCheck, text: 'text-halal', bg: 'bg-halal', soft: 'bg-halal/10 text-halal', hex: '#06845A' },
  doubtful: { label: 'Doubtful', icon: CircleAlert, text: 'text-doubtful', bg: 'bg-doubtful', soft: 'bg-doubtful/10 text-doubtful', hex: '#A86400' },
  haram: { label: 'Haram', icon: CircleX, text: 'text-haram', bg: 'bg-haram', soft: 'bg-haram/10 text-haram', hex: '#C8283A' },
};

export const statusKey = (status) => {
  const key = String(status || '').toLowerCase();
  return STATUS[key] ? key : 'doubtful';
};

export const statusOf = (status) => STATUS[statusKey(status)];

/**
 * Categorical colours for sectors, in fixed order (checked for colour-blind separation
 * between neighbours). Assigned by sector name so a sector keeps its colour everywhere.
 */
export const SECTOR_COLORS = ['#2F5BD3', '#E17564', '#7A5AE0', '#00A389', '#E0A100'];
const SECTOR_ORDER = ['Energy', 'Banking', 'Cement', 'Fertilizer', 'Technology'];
export const sectorColor = (sector) => {
  const i = SECTOR_ORDER.indexOf(sector);
  return i >= 0 ? SECTOR_COLORS[i] : '#8A90A3';
};
