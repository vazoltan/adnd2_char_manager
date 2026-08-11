import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import { useStore } from './store/useStore';
import { useAdventureStore } from './store/adventureStore';
import Layout from './components/Layout';
import AuthGuard from './components/AuthGuard';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const CharacterList = lazy(() => import('./pages/CharacterList'));
const CharacterCreate = lazy(() => import('./pages/CharacterCreate'));
const CharacterSheet = lazy(() => import('./pages/CharacterSheet'));
const CombatPage = lazy(() => import('./pages/CombatPage'));
const SpellsPage = lazy(() => import('./pages/SpellsPage'));
const EquipmentPage = lazy(() => import('./pages/EquipmentPage'));
const ProficienciesPage = lazy(() => import('./pages/ProficienciesPage'));
const AdventurePage = lazy(() => import('./pages/AdventurePage'));

const PageLoader = () => (
  <div className="flex items-center justify-center py-24">
    <div className="text-center">
      <div className="text-4xl mb-4 animate-pulse">⚔️</div>
      <p className="font-crimson text-gray-400">Betöltés...</p>
    </div>
  </div>
);

export default function App() {
  const theme = useStore((s) => s.theme);
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const connectAdventure = useAdventureStore((s) => s.connect);
  const disconnectAdventure = useAdventureStore((s) => s.disconnect);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  // Kaland-socket élettartama: belépve globálisan fent tartjuk, hogy a Harc/
  // Képzettségek fülön végzett dobások is broadcastolódjanak a szobába.
  useEffect(() => {
    if (isAuthenticated) {
      connectAdventure();
    } else {
      disconnectAdventure();
    }
  }, [isAuthenticated, connectAdventure, disconnectAdventure]);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public landing page — login/register */}
          <Route path="/" element={<AuthPage />} />

          {/* Protected routes with Layout */}
          <Route path="/dashboard" element={<AuthGuard><Layout /></AuthGuard>}>
            <Route index element={<Dashboard />} />
          </Route>

          {/* Character routes (protected) */}
          <Route path="/characters" element={<AuthGuard><Layout /></AuthGuard>}>
            <Route index element={<CharacterList />} />
            <Route path="new" element={<CharacterCreate />} />
            <Route path=":id" element={<CharacterSheet />} />
            <Route path=":id/combat" element={<CombatPage />} />
            <Route path=":id/spells" element={<SpellsPage />} />
            <Route path=":id/equipment" element={<EquipmentPage />} />
            <Route path=":id/proficiencies" element={<ProficienciesPage />} />
            <Route path=":id/adventure" element={<AdventurePage />} />
          </Route>

          {/* Mesélő nézet - karakter nélküli kaland megfigyelés */}
          <Route path="/adventure" element={<AuthGuard><Layout /></AuthGuard>}>
            <Route index element={<AdventurePage />} />
          </Route>

          {/* Redirect old root to dashboard or landing */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
