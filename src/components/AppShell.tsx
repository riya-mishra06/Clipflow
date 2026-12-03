'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Layers,
  FolderKanban,
  Film,
  Mic,
  Sparkles,
  LayoutTemplate,
  Bookmark,
  Bot,
  TrendingUp,
  Compass,
  Handshake,
  Calendar,
  Share2,
  BarChart3,
  Wallet,
  Cpu,
  GraduationCap,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Clapperboard,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface AppShellProps {
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes?: string[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Core',
    items: [
      { label: 'Dashboard', href: '/', icon: LayoutDashboard },
      { label: 'Workspaces', href: '/workspaces', icon: Layers },
      {
        label: 'Projects',
        href: '/projects',
        icon: FolderKanban,
        matchPrefixes: ['/projects', '/clipping', '/storyboards', '/ugc', '/ai-video', '/editor'],
      },
    ],
  },
  {
    title: 'Production & Studios',
    items: [
      { label: 'Asset Library', href: '/assets', icon: Film, matchPrefixes: ['/assets', '/storage'] },
      { label: 'Audio & Voiceover', href: '/audio', icon: Mic },
      { label: 'Motion & Toolkit', href: '/toolkit', icon: Sparkles, matchPrefixes: ['/toolkit', '/motion'] },
      { label: 'Templates & Exports', href: '/templates', icon: LayoutTemplate, matchPrefixes: ['/templates', '/exports'] },
      { label: 'Reference Library', href: '/references', icon: Bookmark },
    ],
  },
  {
    title: 'AI & Growth',
    items: [
      { label: 'AI Assistant', href: '/ai-assistant', icon: Bot },
      { label: 'Trend Discovery', href: '/trends', icon: TrendingUp },
      { label: 'Campaigns', href: '/campaigns', icon: Compass, matchPrefixes: ['/campaigns', '/submissions'] },
      { label: 'Affiliates', href: '/affiliates', icon: Handshake },
    ],
  },
  {
    title: 'Distribution & Business',
    items: [
      { label: 'Calendar & Publish', href: '/calendar', icon: Calendar, matchPrefixes: ['/calendar', '/publish'] },
      { label: 'Social Accounts', href: '/channels', icon: Share2, matchPrefixes: ['/channels', '/social-accounts'] },
      { label: 'Analytics', href: '/analytics', icon: BarChart3 },
      { label: 'Finance & Budgets', href: '/earnings', icon: Wallet, matchPrefixes: ['/earnings', '/finance'] },
    ],
  },
  {
    title: 'System & Learning',
    items: [
      { label: 'Background Jobs', href: '/jobs', icon: Cpu },
      { label: 'Learning Hub', href: '/learning', icon: GraduationCap },
      { label: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

const WORKSPACES = ['Gaming', 'Fashion', 'Beauty', 'AI Viral', 'Affiliate'];

function getBreadcrumbs(pathname: string): { label: string; href?: string }[] {
  if (!pathname || pathname === '/') {
    return [{ label: 'Dashboard' }];
  }
  const segments = pathname.split('/').filter(Boolean);
  const labelMap: Record<string, string> = {
    workspaces: 'Workspaces',
    projects: 'Projects',
    assets: 'Asset Library',
    audio: 'Audio & Voiceover',
    toolkit: 'Editing Toolkit',
    motion: 'Motion Studio',
    templates: 'Templates',
    exports: 'Exports',
    references: 'Reference Library',
    'ai-assistant': 'AI Assistant',
    trends: 'Trend Discovery',
    campaigns: 'Campaigns',
    submissions: 'Submissions',
    affiliates: 'Affiliates',
    calendar: 'Calendar & Publish',
    publish: 'Publish Composer',
    channels: 'Social Accounts',
    'social-accounts': 'Social Accounts',
    analytics: 'Analytics',
    earnings: 'Finance & Budgets',
    finance: 'Finance & Budgets',
    jobs: 'Background Jobs',
    notifications: 'Notifications',
    learning: 'Learning Hub',
    settings: 'Settings',
    clipping: 'Clipping Studio',
    storyboards: 'Storyboards',
    ugc: 'UGC Studio',
    new: 'New',
    saved: 'Saved',
    sources: 'Sources',
    tasks: 'Tasks',
    drafts: 'Drafts',
    plan: 'Planning',
  };

  const crumbs: { label: string; href?: string }[] = [{ label: 'Dashboard', href: '/' }];
  let acc = '';
  segments.forEach((seg, idx) => {
    acc += `/${seg}`;
    const label = labelMap[seg] || (seg.length > 14 ? `${seg.slice(0, 8)}...` : seg);
    crumbs.push({
      label,
      href: idx < segments.length - 1 ? acc : undefined,
    });
  });
  return crumbs;
}

export default function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState(WORKSPACES[0]);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const { user, loading: authLoading, logout: handleLogout } = useAuth();

  const confirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await handleLogout();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password';

  useEffect(() => {
    if (!isAuthPage && !authLoading && !user) {
      const target =
        pathname && pathname !== '/'
          ? `/login?redirect=${encodeURIComponent(pathname)}`
          : '/login';
      router.replace(target);
    }
  }, [isAuthPage, authLoading, user, pathname, router]);

  if (isAuthPage) {
    return <>{children}</>;
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-surface-container-lowest text-on-surface flex items-center justify-center">
        <div className="text-xs text-outline code-timecode">Checking studio session...</div>
      </div>
    );
  }

  if (pathname === '/welcome') {
    return <>{children}</>;
  }

  const isActive = (item: NavItem) => {
    if (item.href === '/') return pathname === '/';
    if (item.matchPrefixes) {
      return item.matchPrefixes.some((p) => pathname.startsWith(p));
    }
    return pathname.startsWith(item.href);
  };

  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <div className="min-h-screen bg-surface-container-lowest text-on-surface flex">
      {/* Desktop Permanent Sidebar (w-60 = 240px) */}
      <aside className="w-60 border-r border-outline-variant/40 bg-surface-container-low flex-col justify-between shrink-0 hidden md:flex fixed left-0 top-0 h-screen z-50">
        <div className="flex flex-col flex-1 overflow-hidden">
          <Link
            href="/"
            className="h-16 px-5 flex items-center gap-3 border-b border-outline-variant/40 hover:bg-surface-container-high/40 transition-colors shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container shadow-sm shrink-0">
              <Clapperboard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-on-surface tracking-tight font-headline truncate">
                Clipflow Studio
              </div>
              <div className="text-[10px] text-outline uppercase tracking-wider font-medium">
                Creator OS
              </div>
            </div>
          </Link>

          <div className="px-3 py-4 space-y-5 overflow-y-auto flex-1">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <div className="px-2.5 text-[11px] uppercase font-semibold tracking-wider text-outline mb-1.5">
                  {group.title}
                </div>
                <nav className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isActive(item);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                          active
                            ? 'bg-primary-container/20 text-primary font-semibold border border-primary/30'
                            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/60'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-outline'}`} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-outline-variant/40 bg-surface-container-low shrink-0">
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-container border border-outline-variant/30">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-semibold text-xs shrink-0">
                {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'C'}
              </div>
              <div className="min-w-0">
                <div className="text-on-surface font-medium text-xs leading-none truncate">
                  {user.displayName || 'Creator'}
                </div>
                <div className="text-[11px] text-outline mt-1 truncate">{user.email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              title="Log out"
              aria-label="Log out"
              className="p-1.5 rounded-lg text-outline hover:text-error hover:bg-error-container/30 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-16 bg-surface-container-lowest/90 backdrop-blur-xl border-b border-outline-variant/40 px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container">
            <Clapperboard className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight text-on-surface font-headline">
            Clipflow Studio
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/40"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md pt-16">
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto p-4 space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-2.5 text-[11px] uppercase font-semibold tracking-wider text-outline mb-1">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const active = isActive(item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm ${
                        active
                          ? 'bg-primary-container/20 text-primary font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
            <div className="pt-3 border-t border-outline-variant/40">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLogoutModal(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-error hover:bg-error-container/30"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out ({user.email})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area (pl-60 + Sticky 64px Header) */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-60">
        {/* Desktop Sticky Glass Top Header (h-16 = 64px) */}
        <header className="hidden md:flex fixed top-0 left-60 right-0 h-16 bg-surface-container-lowest/80 backdrop-blur-xl border-b border-outline-variant/40 px-6 items-center justify-between gap-4 z-40">
          {/* Left: Breadcrumbs & Workspace Switcher */}
          <div className="flex items-center gap-3 min-w-0">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-outline shrink-0" />}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="text-on-surface-variant hover:text-on-surface transition-colors truncate"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-on-surface font-semibold truncate">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>

            <div className="h-4 w-px bg-outline-variant/40 shrink-0" />

            {/* Workspace Switcher Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setWorkspaceOpen(!workspaceOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline-variant/40 hover:bg-surface-container-high text-xs font-medium text-on-surface transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-brand-violet" />
                <span>{activeWorkspace}</span>
                <ChevronDown className="w-3.5 h-3.5 text-outline" />
              </button>
              {workspaceOpen && (
                <div className="absolute left-0 mt-1.5 w-44 rounded-lg bg-surface-container-high border border-outline-variant/40 shadow-xl py-1 z-50">
                  {WORKSPACES.map((ws) => (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => {
                        setActiveWorkspace(ws);
                        setWorkspaceOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                        activeWorkspace === ws
                          ? 'text-primary bg-primary-container/15 font-semibold'
                          : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-bright'
                      }`}
                    >
                      {ws}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Global Search, Active Jobs, Notifications, Profile */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-outline w-56">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1 truncate">Search studio...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-[10px] text-on-surface-variant code-timecode">
                ⌘K
              </kbd>
            </div>

            <Link
              href="/jobs"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container border border-outline-variant/40 hover:bg-surface-container-high text-xs text-on-surface transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-tertiary" />
              <span className="code-timecode font-medium">Jobs</span>
            </Link>

            <Link
              href="/notifications"
              aria-label="Notifications"
              className="w-9 h-9 rounded-lg bg-surface-container border border-outline-variant/40 hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors relative"
            >
              <Bell className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <div className="flex-1 flex flex-col pt-16">{children}</div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface-container-low border border-outline-variant/40 p-6 shadow-2xl space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-error-container/40 border border-error/30 text-error flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-on-surface font-headline">
                  Are you sure you want to log out?
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  You will be signed out of{' '}
                  <span className="text-on-surface font-medium">{user?.email}</span> and redirected
                  to the sign-in screen.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
                className="h-10 px-4 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs font-semibold text-on-surface border border-outline-variant/40 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={confirmLogout}
                className="h-10 px-4 rounded-lg bg-error-container hover:bg-error-container/80 text-xs font-bold text-on-error-container transition-colors disabled:opacity-50"
              >
                {isLoggingOut ? 'Logging out...' : 'Yes, Log out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
