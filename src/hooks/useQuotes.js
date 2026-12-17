import { useEffect, useState } from 'react';
import { getQuotes } from '@/api/market';

// One request per page load, shared by the ticker tape, dashboard and markets page.
let cache = null;
const load = () => {
  cache ??= getQuotes()
    .then((res) => res.data)
    .catch((err) => {
      cache = null;
      throw err;
    });
  return cache;
};

/** All listed stocks with live quote, Shariah status and a 30-day sparkline. */
export default function useQuotes() {
  const [state, setState] = useState({ quotes: [], loading: true, error: null });
  useEffect(() => {
    let alive = true;
    load().then(
      (quotes) => alive && setState({ quotes, loading: false, error: null }),
      (err) => alive && setState({ quotes: [], loading: false, error: err.message })
    );
    return () => { alive = false; };
  }, []);
  return state;
}
