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
