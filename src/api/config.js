// Where the API lives. Set one of:
//   VITE_API_URL   full base URL, e.g. https://api.example.com/api
//   VITE_API_HOST  bare hostname (what Render injects), e.g. hisaabai-api.onrender.com
// Falls back to the local dev server.
const env = import.meta.env;

const origin = env.VITE_API_HOST
  ? `https://${env.VITE_API_HOST}`
  : env.VITE_API_URL
    ? env.VITE_API_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000';

export const API_URL = env.VITE_API_URL || `${origin}/api`;
export const WS_URL = env.VITE_WS_URL || origin;
