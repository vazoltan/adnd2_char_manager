import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { Toaster } from 'react-hot-toast';
import { api } from '../services/api';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Főoldal', icon: '🏠' },
  { path: '/characters', label: 'Karakterek', icon: '⚔️' },
  { path: '/characters/new', label: 'Új Karakter', icon: '➕' },
  { path: '/adventure', label: 'Kaland', icon: '🗺️' },
];

const EXPORT_FORMAT_VERSION = '1.1';

export default function Layout() {
  const { theme, toggleTheme, user, logout } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [serverVersion, setServerVersion] = useState<string | null>(null);

  useEffect(() => {
    api.getHealth().then(h => setServerVersion(h.version)).catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen parchment-bg dark:bg-gray-900 transition-colors duration-300">
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />

      {/* Header */}
      <header className="bg-gradient-to-r from-adnd-red to-red-900 dark:from-gray-800 dark:to-gray-900 shadow-lg border-b-2 border-adnd-gold">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Link to="/dashboard" className="flex items-center space-x-3 no-underline">
              <span className="text-3xl">⚔️</span>
              <div>
                <h1 className="text-xl md:text-2xl font-cinzel font-bold text-adnd-gold tracking-wider">
                  AD&D 2E
                </h1>
                <p className="text-xs text-parchment-200 dark:text-gray-400 font-crimson">
                  Karakterkezelő
                </p>
              </div>
            </Link>

            <nav className="hidden md:flex items-center space-x-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2 rounded font-cinzel text-sm no-underline transition-all duration-200 ${
                    location.pathname === item.path
                      ? 'bg-adnd-gold/20 text-adnd-gold border border-adnd-gold/40'
                      : 'text-parchment-200 hover:bg-white/10'
                  }`}
                >
                  <span className="mr-1">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              {/* User info */}
              {user && (
                <div className="hidden sm:flex items-center gap-2 text-xs font-crimson text-parchment-200">
                  <span className="text-adnd-gold">👤</span>
                  <span>{user.username}</span>
                </div>
              )}
              <button
                onClick={handleLogout}
                className="px-2 py-1 rounded text-xs font-cinzel text-parchment-200 hover:bg-white/10 border border-parchment-200/30 transition-all"
                title="Kijelentkezés"
              >
                🚪 Kilépés
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-white/10 transition-colors text-xl"
                title={theme === 'dark' ? 'Világos mód' : 'Sötét mód'}
              >
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <nav className="md:hidden flex justify-center space-x-2 pb-2">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-1 rounded text-xs font-cinzel no-underline transition-all ${
                location.pathname === item.path
                  ? 'bg-adnd-gold/20 text-adnd-gold'
                  : 'text-parchment-200 hover:bg-white/10'
              }`}
            >
              {item.icon} {item.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-black border-t border-adnd-gold/20">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-black dark:text-black font-crimson">
            <span className="flex items-center gap-1">
              <span className="text-adnd-gold">⚙️</span>
              Verzió:
              {serverVersion ? (
                <span className="font-mono text-gray-400 dark:text-gray-400">{serverVersion}</span>
              ) : (
                <span className="italic text-black">kapcsolódás...</span>
              )}
            </span>
            <span className="flex items-center gap-1">
              <span className="text-adnd-gold">📦</span>
              Export: <span className="font-mono text-gray-400 dark:text-gray-400">{EXPORT_FORMAT_VERSION}</span>
            </span>
            <span className="hidden sm:inline text-black dark:text-black">&bull;</span>
            <span className="text-black dark:text-black">
              AD&D 2E &copy; {new Date().getFullYear()} &mdash; TSR, Inc.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
