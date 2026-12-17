import { useState } from 'react';
import { ChartCandlestick, LayoutGrid, LogOut, Search, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Markets from './pages/Markets';
import Portfolio from './pages/Portfolio';
import AIInsights from './pages/AIInsights';
import ShariahCheck from './pages/ShariahCheck';
import Login from './pages/Login';
import RequireAuth from './auth/RequireAuth';
import { useAuth } from './auth/AuthContext';
import TickerTape from './components/TickerTape';

const menuItems = [
  { icon: LayoutGrid, label: 'Dashboard', path: '/dashboard' },
  { icon: ChartCandlestick, label: 'Markets', path: '/markets' },
  { icon: Wallet, label: 'Portfolio', path: '/portfolio' },
  { icon: ShieldCheck, label: 'Shariah check', path: '/shariah' },
  { icon: Sparkles, label: 'AI analyst', path: '/insights' },
];

function Logo({ className = '' }) {
  // A ledger mark: three rising bars in the brand colours.
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#BE3144" />
      <rect x="10" y="21" width="5" height="9" rx="2.5" fill="#fff" fillOpacity="0.55" />
      <rect x="17.5" y="15" width="5" height="15" rx="2.5" fill="#fff" fillOpacity="0.8" />
      <rect x="25" y="9" width="5" height="21" rx="2.5" fill="#fff" />
    </svg>
  );
}

function RailLink({ item }) {
  return (
    <NavLink
      to={item.path}
      aria-label={item.label}
      title={item.label}
      className={({ isActive }) =>
        `group relative z-10 grid h-11 w-11 place-items-center rounded-full transition-colors duration-300 ${
          isActive ? 'text-frame' : 'bg-white/[0.07] text-white/70 hover:bg-white/15 hover:text-white'
        }`
      }
    >
      <item.icon size={19} strokeWidth={1.75} />
      <span className="pointer-events-none absolute left-14 z-20 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-frame opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 whitespace-nowrap">
        {item.label}
      </span>
    </NavLink>
  );
}

function TickerSearch() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  return (
    <form
      role="search"
      className="relative hidden sm:block w-56 lg:w-72"
      onSubmit={(e) => {
        e.preventDefault();
        const symbol = value.trim().toUpperCase();
        if (!symbol) return;
        navigate(`/shariah?symbol=${encodeURIComponent(symbol)}`);
        setValue('');
      }}
    >
      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Screen a ticker, e.g. LUCK"
        aria-label="Screen a ticker"
        className="h-10 w-full rounded-full bg-muted pl-10 pr-4 text-sm placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/40"
      />
    </form>
  );
}

function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const activeIndex = menuItems.findIndex((m) => pathname.startsWith(m.path));
  const title = menuItems[activeIndex]?.label ?? 'HisaabAI';
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'U';

  return (
    <div className="flex h-dvh bg-frame">
      {/* Icon rail (tablet and up) */}
      <aside className="hidden md:flex w-[84px] shrink-0 flex-col items-center py-5">
        <Logo className="h-10 w-10" />
        <nav className="relative mt-auto mb-auto flex flex-col gap-3" aria-label="Main">
          {activeIndex >= 0 && (
            <span
              className="rail-indicator absolute left-0 top-0 h-11 w-11 rounded-full bg-white"
              style={{ transform: `translateY(${activeIndex * 56}px)` }}
              aria-hidden="true"
            />
          )}
          {menuItems.map((item) => <RailLink key={item.path} item={item} />)}
        </nav>
        <button
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
          className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.07] text-white/70 hover:bg-white/15 hover:text-white"
        >
          <LogOut size={18} strokeWidth={1.75} />
        </button>
      </aside>

      {/* Canvas */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
          <header className="flex h-16 sm:h-20 shrink-0 items-center gap-4 px-4 sm:px-8">
            <Logo className="h-8 w-8 md:hidden" />
            <h1 className="font-display text-2xl sm:text-[28px] font-medium tracking-tight">{title}</h1>
            <div className="ml-auto flex items-center gap-3">
              <TickerSearch />
              <span
                className="grid h-10 w-10 place-items-center rounded-full bg-wine text-sm font-semibold text-white"
                title={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()}
              >
                {initials}
              </span>
              <button onClick={logout} aria-label="Sign out" className="md:hidden grid h-10 w-10 place-items-center rounded-full bg-muted">
                <LogOut size={16} />
              </button>
            </div>
          </header>
          <TickerTape />
          <main key={pathname} className="page-enter min-h-0 flex-1 overflow-y-auto pb-20 md:pb-0">{children}</main>
        </div>
      </div>

      {/* Bottom tabs (phones) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around bg-frame px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden" aria-label="Main">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] ${isActive ? 'text-white' : 'text-white/55'}`
            }
          >
            <item.icon size={20} strokeWidth={1.75} />
            {item.label.split(' ')[0]}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

const protectedPage = (page) => (
  <RequireAuth>
    <AppLayout>{page}</AppLayout>
  </RequireAuth>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={protectedPage(<Dashboard />)} />
      <Route path="/markets" element={protectedPage(<Markets />)} />
      <Route path="/portfolio" element={protectedPage(<Portfolio />)} />
      <Route path="/insights" element={protectedPage(<AIInsights />)} />
      <Route path="/shariah" element={protectedPage(<ShariahCheck />)} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
