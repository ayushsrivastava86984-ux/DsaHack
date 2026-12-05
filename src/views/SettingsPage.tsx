import React, { useEffect, useState } from 'react';
import { ScreenId, UserProfile } from '../types';
import { useTheme } from '../context/ThemeContext';
import {
  getSavedEditorFontSize,
  saveEditorFontSize,
  getUserPrefs,
  saveUserPrefs,
} from '../utils/userData';
import { 
  User, 
  Bell, 
  Moon, 
  Sun, 
  LogOut, 
  CheckCircle2, 
} from 'lucide-react';

interface SettingsPageProps {
  user: UserProfile;
  onUpdateUser: (updated: Partial<UserProfile>) => void;
  onNavigate: (screen: ScreenId) => void;
  onLogout: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  onUpdateUser,
  onLogout,
}) => {
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [dailyReminders, setDailyReminders] = useState(() => getUserPrefs(user.id).dailyReminders);
  const [contestAlerts, setContestAlerts] = useState(() => getUserPrefs(user.id).contestAlerts);
  const [editorFontSize, setEditorFontSize] = useState(() => `${getSavedEditorFontSize()}px`);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    const prefs = getUserPrefs(user.id);
    setDailyReminders(prefs.dailyReminders);
    setContestAlerts(prefs.contestAlerts);
  }, [user.id, user.name, user.email]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (user.isDemo) {
      onUpdateUser({ name });
    } else {
      onUpdateUser({ name, email });
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleFontSizeChange = (value: string) => {
    setEditorFontSize(value);
    const parsed = parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      saveEditorFontSize(parsed);
    }
  };

  const handlePrefChange = (key: 'dailyReminders' | 'contestAlerts', checked: boolean) => {
    const next = {
      dailyReminders: key === 'dailyReminders' ? checked : dailyReminders,
      contestAlerts: key === 'contestAlerts' ? checked : contestAlerts,
    };
    setDailyReminders(next.dailyReminders);
    setContestAlerts(next.contestAlerts);
    saveUserPrefs(user.id, next);
  };

  return (
    <div className="py-6 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-6 sm:space-y-8">
      
      {/* Editorial Header */}
      <div className="space-y-2 border-b-2 border-[#171717] dark:border-[#383838] pb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-white tracking-tight">
            Account & Platform Settings
          </h1>
          {user.isDemo && (
            <span className="px-2.5 py-0.5 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-xs font-black uppercase">
              DEMO MODE
            </span>
          )}
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Manage your developer credentials, editor appearance, notifications, and security.
        </p>
      </div>

      {user.isDemo && (
        <div className="p-4 rounded-xl bg-[#FFF0B3] neo-border-sm text-xs font-bold text-[#171717]">
          🎓 Demo Mode Active: Changes made here apply to your temporary browser demo session only. Create and verify a real student account to save account settings and email updates to Supabase.
        </div>
      )}

      {saveSuccess && (
        <div role="status" aria-live="polite" className="p-4 rounded-xl bg-[#D8EEDC] neo-border-sm text-xs font-bold text-[#171717] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-800" aria-hidden="true" />
          <span>
            {user.isDemo
              ? 'Demo display name updated for this temporary session only (not saved to a backend account).'
              : 'Settings saved successfully!'}
          </span>
        </div>
      )}

      {/* 1. Personal Information Form */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-5 sm:space-y-6">
        <h2 className="text-base font-extrabold text-[#171717] dark:text-white flex items-center gap-2">
          <User className="w-4 h-4 text-[#9d2757] dark:text-[#F4A6C1]" aria-hidden="true" />
          <span>Personal Information</span>
        </h2>

        <form onSubmit={handleSave} className="space-y-4 text-xs font-bold">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-name" className="block text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider text-[11px]">
                Full Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="settings-email" className="block text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider text-[11px]">
                {user.isDemo ? 'Demo Email (Read-only in Demo Mode)' : 'Registered Email'}
              </label>
              <input
                id="settings-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={Boolean(user.isDemo)}
                className="w-full p-2.5 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-mono disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border-sm font-extrabold text-xs neo-btn"
            >
              {user.isDemo ? 'Update Demo Name' : 'Update Information'}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Theme & Workspace Appearance */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-5 sm:space-y-6">
        <h2 className="text-base font-extrabold text-[#171717] dark:text-white flex items-center gap-2">
          <Moon className="w-4 h-4 text-amber-700 dark:text-[#FFF0B3]" aria-hidden="true" />
          <span>Appearance & Editor Preferences</span>
        </h2>

        <div className="space-y-4 text-xs">
          <div>
            <span id="settings-theme-label" className="block font-bold text-gray-700 dark:text-gray-300 mb-2">
              Color Theme Mode
            </span>
            <div role="group" aria-labelledby="settings-theme-label" className="grid grid-cols-1 xs:grid-cols-2 gap-3 max-w-sm">
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => setTheme('light')}
                className={`p-3 rounded-xl neo-border-sm text-center font-bold flex items-center justify-center gap-2 ${
                  theme === 'light'
                    ? 'bg-[#FFF4E6] text-[#171717] neo-shadow'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>Light (Cream/White)</span>
              </button>

              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme('dark')}
                className={`p-3 rounded-xl neo-border-sm text-center font-bold flex items-center justify-center gap-2 ${
                  theme === 'dark'
                    ? 'bg-[#171717] text-white neo-shadow'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                <Moon className="w-4 h-4 text-purple-500" aria-hidden="true" />
                <span>Dark (#171717)</span>
              </button>
            </div>
          </div>

          <div className="pt-2">
            <label htmlFor="settings-font-size" className="block font-bold text-gray-700 dark:text-gray-300 mb-2">
              Default Code Editor Font Size
            </label>
            <select
              id="settings-font-size"
              value={editorFontSize}
              onChange={(e) => handleFontSizeChange(e.target.value)}
              className="p-2 rounded-xl neo-border-sm bg-white dark:bg-[#1a1a1a] text-xs font-bold text-[#171717] dark:text-white w-full sm:w-auto max-w-full"
            >
              <option value="12px">12px - Compact</option>
              <option value="13px">13px - Balanced Default</option>
              <option value="15px">15px - Large</option>
              <option value="16px">16px - High Legibility</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Notification Preferences */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-[#212121] neo-border neo-shadow space-y-4">
        <h2 className="text-base font-extrabold text-[#171717] dark:text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <span>Notification & Streak Alerts</span>
        </h2>

        <div className="space-y-3 text-xs">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={dailyReminders}
              onChange={(e) => handlePrefChange('dailyReminders', e.target.checked)}
              className="w-4 h-4 rounded text-[#F4A6C1]"
            />
            <span className="font-bold text-[#171717] dark:text-white">
              Daily Mission Reminder (Track daily practice goals)
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={contestAlerts}
              onChange={(e) => handlePrefChange('contestAlerts', e.target.checked)}
              className="w-4 h-4 rounded text-[#F4A6C1]"
            />
            <span className="font-bold text-[#171717] dark:text-white">
              Weekly Contest Schedule Preferences
            </span>
          </label>
        </div>
      </div>

      {/* 4. Session & Logout */}
      <div className="p-4 sm:p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/20 neo-border neo-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-rose-900 dark:text-rose-300">
            {user.isDemo ? 'Exit Demo Mode' : 'End Active Session'}
          </h2>
          <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
            {user.isDemo
              ? 'Clears only your temporary demo session and returns to login without affecting any real Supabase account.'
              : 'Signs out of your authenticated session on this device.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs neo-border-sm neo-btn flex items-center gap-1.5 shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{user.isDemo ? 'Exit Demo' : 'Sign Out'}</span>
        </button>
      </div>

    </div>
  );
};
