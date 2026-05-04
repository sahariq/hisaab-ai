import { LayoutDashboard, TrendingUp, Brain, ShieldCheck } from 'lucide-react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Dashboard from './Dashboard';
import Portfolio from './Portfolio';
import AIInsights from './AIInsights';
import ShariaCheck from './ShariaCheck';


const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: TrendingUp, label: "My Portfolio", path: "/portfolio" },
  { icon: Brain, label: "AI Insights", path: "/insights" },
  { icon: ShieldCheck, label: "Shariah Check", path: "/shariah" },
];

export default function App() {
  return (
    <div className="h-screen overflow-hidden bg-background">
      {/* Top Navbar */}
      <header className="h-20 border-b border-border bg-card/40 backdrop-blur-xl">
        <div className="h-full px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-fit">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-pink flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-2xl">H</span>
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight">HisaabAI</p>
              <p className="text-xs text-muted-foreground">PSX • SHARIAH</p>
            </div>
          </div>

          <nav className="flex items-center gap-2 overflow-x-auto">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap text-sm transition-all hover:bg-white/5 ${
                    isActive ? 'bg-primary text-primary-foreground font-medium' : ''
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Area */}
      <div className="h-[calc(100vh-5rem)] overflow-auto">
        {/* Page Content */}
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/insights" element={<AIInsights />} />
          <Route path="/shariah" element={<ShariaCheck />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>
    </div>
  );
}