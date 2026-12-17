import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CircleAlert, CircleCheck, CircleX, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/auth/AuthContext';

// A sample of real screening outcomes from the demo data, shown on the brand panel.
const SAMPLE = [
  { symbol: 'LUCK', name: 'Lucky Cement', icon: CircleCheck, status: 'Halal', color: '#3CCB8C', note: '6 of 6 tests' },
  { symbol: 'PSO', name: 'Pakistan State Oil', icon: CircleAlert, status: 'Doubtful', color: '#F2B43D', note: 'Debt 41% of assets' },
  { symbol: 'HBL', name: 'Habib Bank', icon: CircleX, status: 'Haram', color: '#FF7380', note: 'Conventional bank' },
  { symbol: 'MEBL', name: 'Meezan Bank', icon: CircleCheck, status: 'Halal', color: '#3CCB8C', note: 'Islamic bank' },
];

// Seeded by `npm run seed` in backend/ (see backend/scripts/seed-data.js).
const DEMO = { email: 'demo@hisaabai.com', password: 'Demo@1234' };

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={location.state?.from || '/dashboard'} replace />;

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (credentials) => {
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register' && !credentials) await register(form);
      else await login(credentials || { email: form.email, password: form.password });
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh bg-frame">
      <aside className="relative hidden flex-1 flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
            <rect width="40" height="40" rx="12" fill="#BE3144" />
            <rect x="10" y="21" width="5" height="9" rx="2.5" fill="#fff" fillOpacity="0.55" />
            <rect x="17.5" y="15" width="5" height="15" rx="2.5" fill="#fff" fillOpacity="0.8" />
            <rect x="25" y="9" width="5" height="21" rx="2.5" fill="#fff" />
          </svg>
          <span className="font-display text-xl font-medium">HisaabAI</span>
        </div>

        <div className="max-w-lg">
          <h1 className="font-display text-5xl font-medium leading-[1.05] tracking-tight">
            Know which of your PSX shares are halal, and what to purify.
          </h1>
          <p className="mt-5 max-w-md text-white/65">
            Every holding is screened against the six KMI-30 tests. Dividends from doubtful or haram stocks are turned into a purification amount.
          </p>
          <ul className="mt-10 space-y-2">
            {SAMPLE.map((s, i) => (
              <li key={s.symbol} className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[11px] font-semibold">{s.symbol.slice(0, 2)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{s.symbol}</p>
                  <p className="text-xs text-white/50">{s.name}</p>
                </div>
                <span className="text-xs text-white/50">{s.note}</span>
                <span className="relative flex w-24 justify-end text-sm" style={{ '--i': i }}>
                  <span className="verdict-wait absolute inset-y-0 right-0 flex items-center gap-1.5 text-white/45" aria-hidden="true">
                    <Loader2 size={13} className="animate-spin" /> Screening
                  </span>
                  <span className="verdict flex items-center gap-1.5" style={{ color: s.color }}>
                    <s.icon size={15} aria-hidden="true" /> {s.status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/40">Educational tool, not a fatwa. Demo market data.</p>
      </aside>

      <main className="flex flex-1 items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <p className="font-display text-2xl font-medium">HisaabAI</p>
            <p className="mt-1 text-sm text-muted-foreground">Shariah screening for your PSX portfolio</p>
          </div>

          <h2 className="font-display text-3xl font-medium tracking-tight">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === 'login' ? 'Sign in to see your portfolio.' : 'Start tracking your holdings in a minute.'}
          </p>

          <div className="pill-group mt-6 w-full bg-muted" role="tablist" aria-label="Account">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => { setMode(m); setError(''); }}
                className={`pill flex-1 py-2 text-sm ${mode === m ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {m === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName">First name</Label>
                  <Input id="firstName" value={form.firstName} onChange={update('firstName')} required minLength={2} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName">Last name</Label>
                  <Input id="lastName" value={form.lastName} onChange={update('lastName')} required minLength={2} />
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" value={form.email} onChange={update('email')} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={update('password')}
                required
                minLength={8}
              />
              {mode === 'register' && (
                <p className="text-xs text-muted-foreground">At least 8 characters, with upper and lower case letters and a number.</p>
              )}
            </div>

            {error && <p role="alert" className="text-sm text-loss">{error}</p>}

            <Button type="submit" className="h-11 w-full" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" />}
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="flex-1 border-t border-border" />
            or
            <div className="flex-1 border-t border-border" />
          </div>

          <Button variant="outline" className="h-11 w-full" disabled={submitting} onClick={() => submit(DEMO)}>
            Explore with the demo account
          </Button>
        </div>
      </main>
    </div>
  );
}
