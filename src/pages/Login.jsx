import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/auth/AuthContext';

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
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-primary to-pink flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-3xl">H</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">HisaabAI</h1>
          <p className="text-muted-foreground flex items-center justify-center gap-2 text-sm">
            <ShieldCheck size={16} className="text-primary" />
            Shariah-compliant PSX portfolio tracking
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5">
              {['login', 'register'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMode(m); setError(''); }}
                  className={`py-2 rounded-lg text-sm font-medium transition-colors ${mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {m === 'login' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>

            <form
              className="space-y-4"
              onSubmit={(e) => { e.preventDefault(); submit(); }}
            >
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
                  <p className="text-xs text-muted-foreground">At least 8 characters with upper, lower case and a number.</p>
                )}
              </div>

              {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="animate-spin mr-2" size={16} />}
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
            </form>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="flex-1 border-t border-border" />
              or
              <div className="flex-1 border-t border-border" />
            </div>

            <Button variant="outline" className="w-full gap-2" disabled={submitting} onClick={() => submit(DEMO)}>
              <Sparkles size={16} className="text-primary" /> Try the demo account
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
