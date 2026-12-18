import {
  CalendarCheck,
  Compass,
  Home,
  MessageSquare,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { AppTab, Profile } from '../types/database';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  profile: Profile | null;
  unreadCount: number;
  onOpenAuth: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  profile,
  unreadCount,
  onOpenAuth,
}: NavbarProps) {
  const isAdmin = profile?.role === 'admin';
  const accountLabel = isAdmin ? 'Admin' : 'Profile';

  const navItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'tutors', label: 'Tutors', icon: Compass },
    { id: 'inbox', label: 'Inbox', icon: MessageSquare, badge: unreadCount },
    { id: 'requests', label: 'Requests', icon: CalendarCheck },
    { id: 'account', label: accountLabel, icon: isAdmin ? ShieldCheck : User },
  ];

  return (
    <>
      {/* Desktop Top Navigation Bar (3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-900 rounded-lg px-1"
          >
            TutorConnect
          </button>

          <nav aria-label="Primary Navigation" className="flex items-center gap-7">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                    active
                      ? 'text-slate-950 font-semibold'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-emerald-600 text-white text-[11px] font-semibold tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-indigo-950" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={() => onSelectTab('account')}
                className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                {profile.full_name.split(' ')[0]} · {profile.role}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="px-4 h-12 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            TutorConnect
          </button>

          {profile ? (
            <button
              type="button"
              onClick={() => onSelectTab('account')}
              className="min-h-[36px] px-3 rounded-lg bg-slate-100 text-slate-900 text-xs font-semibold whitespace-nowrap shrink-0 truncate max-w-[160px]"
            >
              {profile.full_name.split(' ')[0]} · {profile.role}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[36px] px-3.5 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-14 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  active ? 'text-indigo-950 font-semibold' : 'text-slate-500'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
