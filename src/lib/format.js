const pkr = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

/** 303479.85 -> "Rs 303,480" */
export const formatPKR = (value) => `Rs ${pkr.format(Number(value) || 0)}`;

/** 3.172 -> "+3.17%" */
export const formatPct = (value, { sign = true } = {}) => {
  const n = Number(value) || 0;
  return `${sign && n > 0 ? '+' : ''}${n.toFixed(2)}%`;
};

export const toNumber = (value) => Number(value) || 0;

export const greeting = (date = new Date()) => {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const compact = new Intl.NumberFormat('en-PK', { notation: 'compact', maximumFractionDigits: 1 });
/** 5234500 -> "5.2M" */
export const formatCompact = (value) => compact.format(Number(value) || 0);

const price = new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 88.6 -> "88.60" (share prices keep paisa) */
export const formatPrice = (value) => price.format(Number(value) || 0);

/** Signed rupee change: 1500 -> "+Rs 1,500", -20 -> "-Rs 20" */
export const formatSignedPKR = (value) => `${Number(value) >= 0 ? '+' : '-'}${formatPKR(Math.abs(Number(value) || 0))}`;
