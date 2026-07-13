import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function AuthPage() {
  const navigate = useNavigate();
  const login = useStore((s) => s.login);
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setLoading(true);
    try {
      if (tab === 'register') {
        const data = await api.register(username.trim(), password);
        login(data.token, data.user);
        toast.success('✅ Sikeres regisztráció!');
      } else {
        const data = await api.login(username.trim(), password);
        login(data.token, data.user);
        toast.success('✅ Sikeres bejelentkezés!');
      }
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      toast.error(err.message || 'Hiba történt');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="card-ornate border-2 border-adnd-gold/40 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">⚔️</div>
            <h1 className="text-2xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
              AD&D 2E Karakterkezelő
            </h1>
            <p className="font-crimson text-sm text-gray-600 dark:text-gray-400 mt-2">
              Hozd létre és kezeld karaktereidet böngészőben!
            </p>
          </div>

          {/* Tabs */}
          <div className="flex mb-6 border-b border-adnd-gold/30">
            <button
              onClick={() => setTab('login')}
              className={`flex-1 pb-2 text-sm font-cinzel font-bold transition-all border-b-2 ${
                tab === 'login'
                  ? 'text-adnd-red dark:text-adnd-gold border-adnd-gold'
                  : 'text-black dark:text-gray-400 border-transparent hover:text-adnd-red dark:hover:text-adnd-gold'
              }`}
            >
              🔑 Bejelentkezés
            </button>
            <button
              onClick={() => setTab('register')}
              className={`flex-1 pb-2 text-sm font-cinzel font-bold transition-all border-b-2 ${
                tab === 'register'
                  ? 'text-adnd-red dark:text-adnd-gold border-adnd-gold'
                  : 'text-black dark:text-gray-400 border-transparent hover:text-adnd-red dark:hover:text-adnd-gold'
              }`}
            >
              📝 Regisztráció
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-cinzel mb-1 text-gray-600 dark:text-gray-400">
                Felhasználónév
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field text-sm w-full"
                placeholder="Felhasználónév (min. 3 karakter)"
                minLength={3}
                maxLength={50}
                required
                autoFocus
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-xs font-cinzel mb-1 text-gray-600 dark:text-gray-400">
                Jelszó
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field text-sm w-full"
                placeholder={tab === 'register' ? 'Jelszó (min. 6 karakter)' : 'Jelszó'}
                minLength={6}
                required
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !username.trim() || password.length < (tab === 'register' ? 6 : 1)}
              className="btn-primary w-full text-sm disabled:opacity-50"
            >
              {loading ? '⏳ Folyamatban...' : tab === 'register' ? '📝 Regisztráció' : '🔑 Bejelentkezés'}
            </button>
          </form>

          {/* Info */}
          <div className="mt-6 pt-4 border-t border-parchment-300 dark:border-gray-600">
            <p className="text-xs font-crimson text-gray-400 dark:text-gray-500 text-center">
              {tab === 'register'
                ? 'Regisztráció után azonnal belépsz és elérheted a karaktereidet.'
                : 'Még nincs fiókod? Válts a Regisztráció fülre!'}
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center mt-4 text-xs font-crimson text-gray-400 dark:text-gray-500">
          AD&D 2E Karakterkezelő v{import.meta.env.VITE_APP_VERSION || '0.9.6'} &copy; 2026
        </p>
      </div>
    </div>
  );
}
