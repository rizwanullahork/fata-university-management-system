import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [];
  if (user?.role === 'admin') {
    navItems.push(
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/students', label: 'Students', icon: GraduationCap },
      { to: '/faculty', label: 'Faculty', icon: Users },
      { to: '/subjects', label: 'Subjects & Credits', icon: BookOpen },
      { to: '/results', label: 'Results & CGPA', icon: Award },
      { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
      { to: '/profile', label: 'Account Security', icon: UserCircle }
    );
  } else if (user?.role === 'faculty') {
    navItems.push(
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
      { to: '/results', label: 'Student Results', icon: Award },
      { to: '/students', label: 'Student Directory', icon: GraduationCap },
      { to: '/subjects', label: 'Subjects', icon: BookOpen },
      { to: '/profile', label: 'My Profile', icon: UserCircle }
    );
  } else if (user?.role === 'student') {
    navItems.push(
      { to: '/profile', label: 'My Profile', icon: UserCircle },
      { to: '/results', label: 'Results & CGPA', icon: Award },
      { to: '/attendance', label: 'My Attendance', icon: CalendarCheck },
      { to: '/subjects', label: 'Course Catalog', icon: BookOpen }
    );
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const roleColors = {
    admin: 'bg-emerald-100 text-emerald-800',
    faculty: 'bg-sky-100 text-sky-800',
    student: 'bg-indigo-100 text-indigo-800',
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <img
          src="/assets/fata.png"
          alt="FATA University"
          className="h-11 w-11 rounded-lg bg-white p-1 object-contain"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-white">FATA University</p>
          <p className="truncate text-xs text-emerald-400">Management System</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600/20 text-sm font-bold text-emerald-400">
            {(user?.name || user?.username || 'U')[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {user?.name || user?.username}
            </p>
            <span
              className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                roleColors[user?.role] || 'bg-slate-700 text-slate-200'
              }`}
            >
              {user?.role}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-rose-600 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-slate-900 sm:text-lg">
                FATA University Management System
              </h1>
              <p className="text-xs text-slate-500">Academic Portal &bull; {today}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-800">{user?.name || user?.username}</p>
              <p className="text-xs text-slate-500">
                {user?.role === 'student' ? `ID: ${user?.studentId}` : `@${user?.username}`}
              </p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
