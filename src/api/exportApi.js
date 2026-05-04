import { getToken } from './client.js';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper to trigger a file download via fetch (handles binary responses)
const downloadFile = async (url, filename) => {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.message || 'Export failed');
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objectUrl);
};

// GET /export/csv/:portfolioId
export const exportCsv = (portfolioId) =>
  downloadFile(`/export/csv/${portfolioId}`, `portfolio_${portfolioId}.csv`);

// GET /export/pdf/:portfolioId
export const exportPdf = (portfolioId) =>
  downloadFile(`/export/pdf/${portfolioId}`, `portfolio_${portfolioId}.pdf`);
