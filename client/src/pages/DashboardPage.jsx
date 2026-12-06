import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  FileDown,
  GraduationCap,
  Users,
} from 'lucide-react';
import api, { getAuthorizedPdfUrl, getStudentAvatarUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading dashboard metrics...
      </div>
    );
  }

  const stats = data?.stats || { students: 0, faculty: 0, subjects: 0, attendanceSessions: 0 };

  const cards = [
    {
      label: 'Total Students',
      value: stats.students,
      icon: GraduationCap,
      color: 'bg-emerald-50 text-emerald-700',
      to: '/students',
    },
    {
      label: 'Faculty Members',
      value: stats.faculty,
      icon: Users,
      color: 'bg-sky-50 text-sky-700',
      to: user?.role === 'admin' ? '/faculty' : '/dashboard',
    },
    {
      label: 'Courses / Subjects',
      value: stats.subjects,
      icon: BookOpen,
      color: 'bg-violet-50 text-violet-700',
      to: '/subjects',
    },
    {
      label: 'Attendance Sessions',
      value: stats.attendanceSessions,
      icon: CalendarCheck,
      color: 'bg-amber-50 text-amber-700',
      to: '/attendance',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-700 p-6 text-white shadow-lg sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
            {user?.role === 'admin' ? 'Administrator Workspace' : 'Faculty Workspace'}
          </p>
          <h2 className="mt-1 text-2xl font-bold">Welcome back, {user?.name || user?.username}</h2>
          <p className="mt-1 text-sm text-emerald-100">
            Manage students, academic results, attendance records, and official PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <a
            href={getAuthorizedPdfUrl('/reports/students/pdf')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-emerald-900 shadow-sm hover:bg-emerald-50"
          >
            <FileDown className="h-4 w-4" />
            Student List PDF
          </a>
          {user?.role === 'admin' && (
            <a
              href={getAuthorizedPdfUrl('/reports/faculty/pdf')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-900/50 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/30 hover:bg-emerald-900"
            >
              <FileDown className="h-4 w-4" />
              Faculty List PDF
            </a>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
                </div>
                <div className={`rounded-xl p-3 ${card.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Program Breakdown */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Students by Program</h3>
          <p className="mb-4 text-xs text-slate-500">Current enrollment distribution</p>
          <div className="space-y-3">
            {(data?.programBreakdown || []).map((item) => {
              const pct = stats.students ? Math.round((item.count / stats.students) * 100) : 0;
              return (
                <div key={item.program}>
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span className="text-slate-700">{item.program}</span>
                    <span className="text-slate-500">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Students & Quick Actions */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Registered Students</h3>
              <p className="text-xs text-slate-500">Quick access to profiles & results</p>
            </div>
            <Link
              to="/students"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View all &rarr;
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {(data?.recentStudents || []).map((st) => (
              <div key={st.studentId} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <img
                    src={getStudentAvatarUrl(st.avatar)}
                    alt={st.name}
                    onError={(e) => {
                      e.currentTarget.src = '/assets/default.png';
                    }}
                    className="h-10 w-10 rounded-full border border-slate-200 object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{st.name}</p>
                    <p className="text-xs text-slate-500">
                      ID: {st.studentId} &bull; {st.program}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/results?studentId=${st.studentId}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <Award className="h-3.5 w-3.5" /> Results
                  </Link>
                  <Link
                    to={`/students/${st.studentId}`}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
