import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CheckSquare,
  ClipboardCheck,
  FilePlus2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { notificationsService } from '@/services/endpoints';
import { cn } from '@/utils/cn';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const FACULTY_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/faculty', icon: LayoutDashboard, end: true },
  { label: 'Students', to: '/faculty/students', icon: Users },
  { label: 'Subjects & Topics', to: '/faculty/subjects', icon: BookOpen },
  { label: 'Study Materials', to: '/faculty/materials', icon: FileText },
  { label: 'Create Assignment', to: '/faculty/assignments/new', icon: FilePlus2 },
  { label: 'Assignments', to: '/faculty/assignments', icon: CheckSquare, end: true },
  { label: 'Question Review', to: '/faculty/question-review', icon: Sparkles },
  { label: 'Submissions & Grading', to: '/faculty/submissions', icon: ClipboardCheck },
  { label: 'Analytics', to: '/faculty/analytics', icon: BarChart3 },
  { label: 'Notifications', to: '/faculty/notifications', icon: Bell },
  { label: 'Profile & Settings', to: '/faculty/settings', icon: Settings },
];

const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
  { label: 'My Learning', to: '/student/learning', icon: GraduationCap },
  { label: 'Study Materials', to: '/student/materials', icon: FileText },
  { label: 'My Assignments', to: '/student/assignments', icon: CheckSquare },
  { label: 'AI Learning Assistant', to: '/student/assistant', icon: Bot },
  { label: 'My Progress', to: '/student/progress', icon: TrendingUp },
  { label: 'Notifications', to: '/student/notifications', icon: Bell },
  { label: 'Profile & Settings', to: '/student/settings', icon: Settings },
];

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isFaculty = user?.role === 'FACULTY';
  const navItems = isFaculty ? FACULTY_NAV : STUDENT_NAV;
  const baseNotificationsPath = isFaculty ? '/faculty/notifications' : '/student/notifications';

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsService.list,
    refetchInterval: 30000,
  });

  const unreadCount = notifData?.unreadCount || 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 h-full w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-16 shrink-0 px-5 flex items-center justify-between border-b border-slate-100">
          <Link to={isFaculty ? '/faculty' : '/student'} onClick={() => setSidebarOpen(false)}>
            <Logo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="shrink-0 px-4 py-3 border-b border-slate-100">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            {isFaculty ? 'Faculty Portal' : 'Student Portal'}
          </span>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.label === 'Notifications' && unreadCount > 0 && (
                  <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="shrink-0 p-4 border-t border-slate-100 bg-white">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-sm flex items-center justify-center shrink-0">
              {user?.fullName?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{user?.fullName}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="h-16 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm text-slate-500 hidden sm:inline">
              {isFaculty ? user?.department || 'Academic Faculty Workspace' : user?.classYear || 'Academic Student Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={baseNotificationsPath}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-indigo-600" />
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl w-full mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
