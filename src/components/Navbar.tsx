import React, { useState, useEffect, useRef } from 'react';
import { ScreenId, UserProfile } from '../types';
import { useTheme } from '../context/ThemeContext';
import { 
  Sun, 
  Moon, 
  Menu, 
  X,
  Flame,
  UserPlus,
  LogIn,
  LogOut,
  User,
  LayoutDashboard,
  ChevronDown,
  FlaskConical,
  GitCompare,
  BarChart3,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  user: UserProfile | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentScreen,
  onNavigate,
  user,
  onLogout,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [labsMenuOpen, setLabsMenuOpen] = useState(false);
  const tabletLabsRef = useRef<HTMLDivElement>(null);
  const desktopLabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLabsMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        labsMenuOpen &&
        !tabletLabsRef.current?.contains(target) &&
        !desktopLabsRef.current?.contains(target)
      ) {
        setLabsMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [labsMenuOpen]);

  const navLinks: { label: string; screen: ScreenId }[] = [
    { label: 'Home', screen: 'landing' },
    { label: 'Programming', screen: 'languages' },
    { label: 'DSA Practice', screen: 'dsa_topics' },
    { label: 'Problems', screen: 'dsa_questions' },
    { label: 'Contests', screen: 'contests' },
    { label: 'Leaderboard', screen: 'leaderboard' },
    { label: 'AI Mentor', screen: 'ai_mentor' },
    { label: 'Daily Mission', screen: 'daily_challenge' },
  ];

  const labLinks: { label: string; desc: string; screen: ScreenId; icon: React.ComponentType<{ className?: string }> }[] = [
    { label: 'Visual Code Lab', desc: 'Step-by-step memory & trace', screen: 'visual_lab', icon: FlaskConical },
    { label: 'Multi-Lang Playground', desc: 'Compare all 5 languages', screen: 'playground', icon: GitCompare },
    { label: 'Personal Skill Map', desc: 'Real accuracy & mastery', screen: 'skill_map', icon: BarChart3 },
    { label: 'Smart Revision', desc: 'Targeted mistake recovery', screen: 'smart_revision', icon: Sparkles },
  ];

  const isLabsActive =
    currentScreen === 'visual_lab' ||
    currentScreen === 'playground' ||
    currentScreen === 'skill_map' ||
    currentScreen === 'smart_revision';

  const handleMobileNav = (screen: ScreenId) => {
    onNavigate(screen);
    setMobileMenuOpen(false);
    setLabsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFF4E6] dark:bg-[#171717] border-b-2 border-[#171717] dark:border-[#383838] transition-colors">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-3">
        
        {/* Zone 1: Brand Wordmark & Coding Symbol */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => handleMobileNav('landing')}
            aria-label="DsaHack Home"
            className="flex items-center gap-2 sm:gap-2.5 group text-left min-w-0"
          >
            <div className="w-8 h-8 xs:w-9 xs:h-9 sm:w-10 sm:h-10 rounded-xl neo-border overflow-hidden bg-black flex items-center justify-center group-hover:scale-105 transition-transform shadow-[2px_2px_0px_0px_#171717] dark:shadow-[2px_2px_0px_0px_#383838] shrink-0">
              <img
                src="/logo.png"
                alt="DsaHack Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-base xs:text-lg sm:text-xl font-extrabold tracking-tight text-[#171717] dark:text-[#FFFFFF] leading-none">
                Dsa<span className="text-[#F4A6C1]">Hack</span>
              </span>
              <span className="hidden sm:inline text-[9px] sm:text-[10px] font-semibold text-[#171717]/80 dark:text-[#FFFFFF]/80 tracking-wider uppercase mt-0.5 whitespace-nowrap">
                Code · Compete · Conquer
              </span>
            </div>
          </button>
        </div>

        {/* Zone 2A: Compact Tablet Navigation (1024px - 1279px) */}
        <nav aria-label="Tablet primary navigation" className="hidden lg:flex xl:hidden items-center gap-3 text-xs font-semibold text-[#171717] dark:text-[#FFFFFF]/90 min-w-0">
          {navLinks.slice(0, 4).map((link) => {
            const isActive =
              currentScreen === link.screen ||
              (link.screen === 'languages' &&
                (currentScreen === 'programming' || currentScreen === 'language_practice'));
            return (
              <button
                key={link.screen}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setLabsMenuOpen(false);
                  onNavigate(link.screen);
                }}
                className={`whitespace-nowrap transition-colors py-1 relative ${
                  isActive
                    ? 'text-[#171717] dark:text-[#F4A6C1] font-bold border-b-2 border-[#F4A6C1]'
                    : 'hover:text-[#9d2757] dark:hover:text-[#F4A6C1]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <button
            type="button"
            aria-current={currentScreen === 'ai_mentor' ? 'page' : undefined}
            onClick={() => {
              setLabsMenuOpen(false);
              onNavigate('ai_mentor');
            }}
            className={`whitespace-nowrap transition-colors py-1 relative ${
              currentScreen === 'ai_mentor'
                ? 'text-[#171717] dark:text-[#F4A6C1] font-bold border-b-2 border-[#F4A6C1]'
                : 'hover:text-[#9d2757] dark:hover:text-[#F4A6C1]'
            }`}
          >
            AI Mentor
          </button>

          <div className="relative" ref={tabletLabsRef}>
            <button
              type="button"
              onClick={() => setLabsMenuOpen((o) => !o)}
              aria-expanded={labsMenuOpen}
              aria-haspopup="menu"
              aria-controls="tablet-labs-menu"
              className={`whitespace-nowrap px-2.5 py-1 rounded-lg neo-border-sm text-xs font-extrabold flex items-center gap-1 transition-colors ${
                isLabsActive ||
                currentScreen === 'contests' ||
                currentScreen === 'leaderboard' ||
                currentScreen === 'daily_challenge'
                  ? 'bg-[#F4A6C1] text-[#171717]'
                  : 'bg-[#FFF0B3] text-[#171717] hover:bg-[#ffe58f]'
              }`}
            >
              <span>More & Labs</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {labsMenuOpen && (
              <div
                id="tablet-labs-menu"
                role="menu"
                aria-label="More competitions and learning labs"
                onMouseLeave={() => setLabsMenuOpen(false)}
                className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow p-2 space-y-1 z-50"
              >
                <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Compete & Daily
                </div>
                {navLinks
                  .filter((l) => ['contests', 'leaderboard', 'daily_challenge'].includes(l.screen))
                  .map((link) => (
                    <button
                      key={link.screen}
                      type="button"
                      role="menuitem"
                      aria-current={currentScreen === link.screen ? 'page' : undefined}
                      onClick={() => {
                        setLabsMenuOpen(false);
                        onNavigate(link.screen);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-extrabold transition-colors ${
                        currentScreen === link.screen
                          ? 'bg-[#F4A6C1] text-[#171717]'
                          : 'hover:bg-[#FFF4E6] dark:hover:bg-[#2a2a2a] text-[#171717] dark:text-white'
                      }`}
                    >
                      {link.label}
                    </button>
                  ))}
                <div className="px-2 pt-2 pb-1 text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700">
                  Learning Labs
                </div>
                {labLinks.map((lab) => {
                  const Icon = lab.icon;
                  const active = currentScreen === lab.screen;
                  return (
                    <button
                      key={lab.screen}
                      type="button"
                      role="menuitem"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        setLabsMenuOpen(false);
                        onNavigate(lab.screen);
                      }}
                      className={`w-full p-2 rounded-xl text-left flex items-start gap-2.5 transition-colors ${
                        active
                          ? 'bg-[#F4A6C1] text-[#171717]'
                          : 'hover:bg-[#FFF4E6] dark:hover:bg-[#2a2a2a] text-[#171717] dark:text-white'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#FFF0B3] text-[#171717] neo-border-sm flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold leading-tight">{lab.label}</div>
                        <div className="text-[10px] text-gray-600 dark:text-gray-400">{lab.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 2B: Full Navigation Links for Desktop (>=1280px) */}
        <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-4 text-sm font-semibold text-[#171717] dark:text-[#FFFFFF]/90">
          {navLinks.map((link) => {
            const isActive =
              currentScreen === link.screen ||
              (link.screen === 'languages' &&
                (currentScreen === 'programming' || currentScreen === 'language_practice'));
            return (
              <button
                key={link.screen}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setLabsMenuOpen(false);
                  onNavigate(link.screen);
                }}
                className={`whitespace-nowrap transition-colors py-1 relative ${
                  isActive 
                    ? 'text-[#171717] dark:text-[#F4A6C1] font-bold border-b-2 border-[#F4A6C1]' 
                    : 'hover:text-[#9d2757] dark:hover:text-[#F4A6C1]'
                }`}
              >
                {link.label}
              </button>
            );
          })}

          {/* Learning Labs Dropdown */}
          <div className="relative" ref={desktopLabsRef}>
            <button
              type="button"
              onClick={() => setLabsMenuOpen((o) => !o)}
              aria-expanded={labsMenuOpen}
              aria-haspopup="menu"
              aria-controls="desktop-labs-menu"
              className={`whitespace-nowrap px-2.5 py-1 rounded-lg neo-border-sm text-xs font-extrabold flex items-center gap-1 transition-colors ${
                isLabsActive
                  ? 'bg-[#F4A6C1] text-[#171717]'
                  : 'bg-[#FFF0B3] text-[#171717] hover:bg-[#ffe58f]'
              }`}
            >
              <span>Labs</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {labsMenuOpen && (
              <div
                id="desktop-labs-menu"
                role="menu"
                aria-label="Learning Labs"
                onMouseLeave={() => setLabsMenuOpen(false)}
                className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow p-2 space-y-1 z-50"
              >
                {labLinks.map((lab) => {
                  const Icon = lab.icon;
                  const active = currentScreen === lab.screen;
                  return (
                    <button
                      key={lab.screen}
                      type="button"
                      role="menuitem"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        setLabsMenuOpen(false);
                        onNavigate(lab.screen);
                      }}
                      className={`w-full p-2.5 rounded-xl text-left flex items-start gap-2.5 transition-colors ${
                        active
                          ? 'bg-[#F4A6C1] text-[#171717]'
                          : 'hover:bg-[#FFF4E6] dark:hover:bg-[#2a2a2a] text-[#171717] dark:text-white'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#FFF0B3] text-[#171717] neo-border-sm flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold leading-tight">{lab.label}</div>
                        <div className="text-[10px] text-gray-600 dark:text-gray-400">{lab.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Actions - Theme Switcher & Auth State */}
        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2.5 shrink-0">
          
          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Theme`}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white dark:bg-[#212121] neo-border-sm flex items-center justify-center text-[#171717] dark:text-[#FFF4E6] hover:bg-gray-100 dark:hover:bg-[#2c2c2c] transition-all shadow-[1.5px_1.5px_0px_0px_#171717] dark:shadow-[1.5px_1.5px_0px_0px_#383838] shrink-0"
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Theme`}
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4 text-[#171717]" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[#FFF0B3]" aria-hidden="true" />
            )}
          </button>

          {/* User Controls or Login/Signup */}
          {user ? (
            <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2">
              {user.isDemo && (
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  aria-label="Demo Mode active, open student dashboard"
                  className="px-1.5 sm:px-2 py-1 rounded-lg bg-[#FFF0B3] text-[#171717] neo-border-sm text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-[1.5px_1.5px_0px_0px_#171717] shrink-0"
                  title="Demo Mode Active — Temporary Presentation Session"
                >
                  <span className="sm:hidden">DEMO</span>
                  <span className="hidden sm:inline">DEMO MODE</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                aria-label={`Dashboard: ${user.streak} day streak, ${user.xp} XP`}
                className="flex items-center gap-1 sm:gap-2 px-1.5 xs:px-2 sm:px-3 py-1.5 rounded-lg bg-[#D8EEDC] text-[#171717] neo-border-sm neo-btn text-[11px] sm:text-xs font-bold shadow-[1.5px_1.5px_0px_0px_#171717] shrink-0"
                title="Your Streak & XP"
              >
                <Flame className="w-3.5 h-3.5 text-orange-600 fill-orange-500 shrink-0" aria-hidden="true" />
                <span className="tabular-nums font-mono">{user.streak}d</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline font-mono">{user.xp} XP</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label={user.isDemo ? `${user.name} Demo Profile` : `${user.name} Profile`}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg neo-border-sm overflow-hidden bg-[#F4A6C1] flex items-center justify-center text-xs font-bold hover:opacity-90 transition-opacity shadow-[1.5px_1.5px_0px_0px_#171717] shrink-0"
                title={user.isDemo ? `${user.name} (Demo Profile)` : 'View Profile'}
              >
                {user.avatar && user.avatar.startsWith('http') ? (
                  <img 
                    src={user.avatar} 
                    alt={user.name} 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-[#171717]" aria-hidden="true">{user.name.slice(0, 2).toUpperCase()}</span>
                )}
              </button>

              <button
                type="button"
                onClick={onLogout}
                aria-label={user.isDemo ? 'Exit Demo Mode' : 'Log Out'}
                className="hidden sm:flex p-1.5 sm:p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
                title={user.isDemo ? 'Exit Demo Mode' : 'Log Out'}
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-2 sm:px-3 py-1.5 text-xs font-bold text-[#171717] dark:text-white hover:underline flex items-center gap-1"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xs:inline">Log In</span>
              </button>
              
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="px-2.5 sm:px-4 py-1.5 rounded-lg bg-[#F4A6C1] text-[#171717] neo-border-sm neo-btn text-xs font-extrabold flex items-center gap-1.5 shadow-[2px_2px_0px_0px_#171717] dark:shadow-[2px_2px_0px_0px_#383838] whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Up</span>
              </button>
            </div>
          )}

          {/* Mobile & Tablet (<1024px) hamburger menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg neo-border-sm bg-white dark:bg-[#212121] text-[#171717] dark:text-white hover:bg-gray-100 dark:hover:bg-[#2a2a2a] transition-colors shrink-0"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden bg-[#FFF4E6] dark:bg-[#1a1a1a] border-b-2 border-[#171717] dark:border-[#383838] px-3 sm:px-6 py-4 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          
          {/* User mini-card if logged in */}
          {user && (
            <div className="p-3 rounded-xl bg-white dark:bg-[#242424] neo-border-sm flex flex-wrap items-center justify-between gap-3 shadow-[2px_2px_0px_0px_#171717]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-lg neo-border-sm overflow-hidden bg-[#F4A6C1] flex items-center justify-center font-bold text-sm shrink-0">
                  {user.avatar && user.avatar.startsWith('http') ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[#171717]" aria-hidden="true">{user.name.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-extrabold text-[#171717] dark:text-white leading-tight truncate">
                      {user.name}
                    </span>
                    {user.isDemo && (
                      <span className="px-1.5 py-0.5 rounded bg-[#FFF0B3] text-[#171717] neo-border-sm text-[9px] font-black uppercase">
                        DEMO MODE
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 truncate">
                    @{user.username}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold bg-[#D8EEDC] text-emerald-950 px-2 py-1 rounded-md neo-border-sm shrink-0">
                <Flame className="w-3.5 h-3.5 text-orange-600 fill-orange-500" aria-hidden="true" />
                <span>{user.streak}d</span>
                <span aria-hidden="true">·</span>
                <span>{user.xp} XP</span>
              </div>
            </div>
          )}

          {/* Quick Learning Links Grid */}
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-bold">
            {[...navLinks, ...labLinks.map((l) => ({ label: l.label, screen: l.screen }))].map((link) => {
              const isActive =
                currentScreen === link.screen ||
                (link.screen === 'languages' &&
                  (currentScreen === 'programming' || currentScreen === 'language_practice'));
              return (
                <button
                  key={link.screen}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleMobileNav(link.screen)}
                  className={`py-2.5 px-3 rounded-xl text-left transition-all neo-border-sm flex items-center justify-between min-w-0 ${
                    isActive
                      ? 'bg-[#F4A6C1] text-[#171717] font-extrabold shadow-[1.5px_1.5px_0px_0px_#171717]'
                      : 'bg-white dark:bg-[#262626] text-[#171717] dark:text-white hover:bg-[#FFF0B3]'
                  }`}
                >
                  <span className="truncate">{link.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Account and Auth Controls */}
          <div className="pt-3 border-t border-gray-300 dark:border-gray-800 space-y-2">
            {!user ? (
              <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMobileNav('login')}
                  className="flex-1 py-2.5 text-center rounded-xl bg-white dark:bg-[#262626] text-[#171717] dark:text-white neo-border-sm text-xs font-bold"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => handleMobileNav('signup')}
                  className="flex-1 py-2.5 text-center rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm text-xs font-extrabold shadow-[2px_2px_0px_0px_#171717]"
                >
                  Create Free Account
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 xs:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleMobileNav('dashboard')}
                  className="py-2 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-bold text-center flex items-center justify-center gap-1"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMobileNav('profile')}
                  className="py-2 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-bold text-center flex items-center justify-center gap-1"
                >
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 rounded-xl bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 neo-border-sm text-xs font-bold text-center flex items-center justify-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{user.isDemo ? 'Exit Demo' : 'Log Out'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
