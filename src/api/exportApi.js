import client, { getToken } from './client.js';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Exports are two-step: request a short-lived token, then download the file with it.
const download = async (portfolioId, type) => {
  const { data } = await client.get(`/export/portfolio/${portfolioId}/${type}`);
  const res = await fetch(`${BASE_URL}/export/download/${data.token}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) throw new Error('Export failed');

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hisaabai_portfolio_${portfolioId}.${type}`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportCsv = (portfolioId) => download(portfolioId, 'csv');
export const exportPdf = (portfolioId) => download(portfolioId, 'pdf');
