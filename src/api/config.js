// Where the API lives. Set one of:
//   VITE_API_URL   full base URL, e.g. https://api.example.com/api
//   VITE_API_HOST  bare hostname (what Render injects). Render passes the service name
//                  (e.g. hisaabai-api-tf8w); its public address is that name + .onrender.com.
// Falls back to the local dev server.
const env = import.meta.env;

const apiHost = env.VITE_API_HOST && !env.VITE_API_HOST.includes('.')
  ? `${env.VITE_API_HOST}.onrender.com`
  : env.VITE_API_HOST;

const origin = apiHost
  ? `https://${apiHost}`
  : env.VITE_API_URL
    ? env.VITE_API_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000';

export const API_URL = env.VITE_API_URL || `${origin}/api`;
export const WS_URL = env.VITE_WS_URL || origin;
