import { useCallback, useEffect, useState } from 'react';
import { createPortfolio, getHoldings, getPortfolios } from '@/api/portfolio';

/** Fetch the user's primary portfolio (creating an empty one for new accounts) and its holdings. */
async function fetchPrimaryPortfolio() {
  let { data: portfolios } = await getPortfolios();
  if (portfolios.length === 0) {
    const created = await createPortfolio({ name: 'My Portfolio' });
    portfolios = [created.data];
  }
  const portfolio = portfolios[0];
  const { data: holdings } = await getHoldings(portfolio.id);
  return { portfolio, holdings };
}

export default function usePortfolio() {
  const [state, setState] = useState({ portfolio: null, holdings: [], loading: true, error: null });

  const apply = useCallback((promise) =>
    promise.then(
      ({ portfolio, holdings }) => setState({ portfolio, holdings, loading: false, error: null }),
      (err) => setState((s) => ({ ...s, loading: false, error: err.message }))
    ), []);

  useEffect(() => {
    apply(fetchPrimaryPortfolio());
  }, [apply]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    return apply(fetchPrimaryPortfolio());
  }, [apply]);

  return { ...state, reload };
}
