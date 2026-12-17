import { LayoutDashboard, TrendingUp, Brain, ShieldCheck, LogOut } from 'lucide-react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Portfolio from './pages/Portfolio';
import AIInsights from './pages/AIInsights';
import ShariahCheck from './pages/ShariahCheck';
import Login from './pages/Login';
import RequireAuth from './auth/RequireAuth';
import { useAuth } from './auth/AuthContext';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: TrendingUp, label: 'My Portfolio', path: '/portfolio' },
  { icon: Brain, label: 'AI Insights', path: '/insights' },
  { icon: ShieldCheck, label: 'Shariah Check', path: '/shariah' },
];

function AppLayout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="h-screen overflow-hidden bg-background">
      <header className="h-20 border-b border-border bg-card/40 backdrop-blur-xl">
        <div className="h-full px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-fit">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-pink flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-2xl">H</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-xl font-bold tracking-tight">HisaabAI</p>
              <p className="text-xs text-muted-foreground">PSX • SHARIAH</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                aria-label={item.label}
                title={item.label}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl whitespace-nowrap text-sm transition-all hover:bg-white/5 ${
                    isActive ? 'bg-primary text-primary-foreground font-medium' : ''
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                <span className="hidden md:inline">{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 min-w-fit">
            <span className="hidden lg:inline text-sm text-muted-foreground">{user?.firstName}</span>
            <button
              onClick={logout}
              className="p-2.5 rounded-xl hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="h-[calc(100vh-5rem)] overflow-auto">{children}</main>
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
      <Route path="/portfolio" element={protectedPage(<Portfolio />)} />
      <Route path="/insights" element={protectedPage(<AIInsights />)} />
      <Route path="/shariah" element={protectedPage(<ShariahCheck />)} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
