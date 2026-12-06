import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Users, Eye, EyeOff, LogIn } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  {
    key: 'admin',
    label: 'Admin',
    icon: ShieldCheck,
    identifierLabel: 'Admin Username',
    identifierPlaceholder: 'e.g. admin',
    demo: { identifier: 'admin', password: '123' },
  },
  {
    key: 'faculty',
    label: 'Faculty',
    icon: Users,
    identifierLabel: 'Faculty Username',
    identifierPlaceholder: 'e.g. robinson',
    demo: { identifier: 'robinson', password: '123' },
  },
  {
    key: 'student',
    label: 'Student',
    icon: GraduationCap,
    identifierLabel: 'Student ID',
    identifierPlaceholder: 'e.g. 12103072',
    demo: { identifier: '12103072', password: '123' },
  },
];

export default function LoginPage() {
  const [role, setRole] = useState('admin');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const currentRole = ROLES.find((r) => r.key === role) || ROLES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = `/auth/${role}/login`;
      const payload =
        role === 'student'
          ? { studentId: identifier.trim(), password }
          : { username: identifier.trim(), password };

      const { data } = await api.post(endpoint, payload);
      login(data.token, data.user);
      navigate(role === 'student' ? '/profile' : '/dashboard');
    } catch (err) {
      const apiMessage = err.response?.data?.message;
      if (apiMessage) {
        setError(apiMessage);
      } else if (err.response) {
        setError(`Backend API error (HTTP ${err.response.status}). Check backend deployment & VITE_API_URL.`);
      } else {
        const target = import.meta.env.VITE_API_URL || '/api';
        const reason = err.code || err.message || 'Network Error';
        setError(`Cannot connect to backend API (${reason}) at ${target}. Check backend URL, CORS, or try Ctrl+Shift+R.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setIdentifier(currentRole.demo.identifier);
    setPassword(currentRole.demo.password);
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-2 shadow-lg">
            <img src="/assets/fata.png" alt="FATA University" className="h-full w-full object-contain" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            FATA University Management System
          </h1>
          <p className="mt-1 text-sm text-emerald-300/90">
            Unified Academic Portal for Administration, Faculty & Students
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 sm:p-8">
          {/* Role Selector Tabs */}
          <div className="mb-6 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            {ROLES.map((item) => {
              const Icon = item.icon;
              const active = role === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setRole(item.key);
                    setIdentifier('');
                    setPassword('');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {currentRole.identifierLabel}
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={currentRole.identifierPlaceholder}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing in...' : `Sign in as ${currentRole.label}`}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <span>
              Demo: <strong>{currentRole.demo.identifier}</strong> / <strong>123</strong>
            </span>
            <button
              type="button"
              onClick={fillDemo}
              className="font-semibold text-emerald-700 hover:underline"
            >
              Auto-fill
            </button>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-600">
            <p className="mb-2 font-medium text-slate-700">New to the portal?</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/register/student"
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-emerald-700 transition hover:bg-emerald-50"
              >
                Student Registration
              </Link>
              <Link
                to="/register/faculty"
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-sky-700 transition hover:bg-sky-50"
              >
                Faculty Registration
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
