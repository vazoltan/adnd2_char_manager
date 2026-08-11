import { Link, useLocation } from 'react-router-dom';
import { useAdventureStore } from '../store/adventureStore';

// Module-level set to persist prefetch tracking across renders
const prefetched = new Set<string>();

const TABS = [
  { path: (id: string) => `/characters/${id}`, label: '📜 Karakterlap', key: 'karakterlap', lazyImport: () => import('../pages/CharacterSheet') },
  { path: (id: string) => `/characters/${id}/combat`, label: '⚔️ Harc', key: 'harc', lazyImport: () => import('../pages/CombatPage') },
  { path: (id: string) => `/characters/${id}/spells`, label: '🧙 Varázslatok', key: 'varazslatok', lazyImport: () => import('../pages/SpellsPage') },
  { path: (id: string) => `/characters/${id}/equipment`, label: '🛡️ Felszerelés', key: 'felszereles', lazyImport: () => import('../pages/EquipmentPage') },
  { path: (id: string) => `/characters/${id}/proficiencies`, label: '🏷️ Képzettségek', key: 'kepzettsegek', lazyImport: () => import('../pages/ProficienciesPage') },
  { path: (id: string) => `/characters/${id}/adventure`, label: '🗺️ Kaland', key: 'kaland', lazyImport: () => import('../pages/AdventurePage') },
];

const TAB_MATCHERS: Record<string, RegExp> = {
  karakterlap: /^\/characters\/([^/]+)$/,
  harc: /^\/characters\/([^/]+)\/combat/,
  varazslatok: /^\/characters\/([^/]+)\/spells/,
  felszereles: /^\/characters\/([^/]+)\/equipment/,
  kepzettsegek: /^\/characters\/([^/]+)\/proficiencies/,
  kaland: /^\/characters\/([^/]+)\/adventure/,
};

interface Props {
  characterId: string;
  characterName?: string;
  canCastSpells?: boolean;
}

const SPELLCASTING_CLASSES = ['mage', 'bard', 'priest', 'paladin', 'ranger', 'druid'];

function isSpellcaster(className: string): boolean {
  return SPELLCASTING_CLASSES.includes(className);
}

export { isSpellcaster };

export default function CharacterTabBar({ characterId, characterName, canCastSpells }: Props) {
  const location = useLocation();
  // Kaland-fül online/offline jelzője (globálisan elérhető a socket státuszból)
  const adventureStatus = useAdventureStore((s) => s.status);
  const inRoom = useAdventureStore((s) => !!s.roomCode);

  const handlePrefetch = (tabKey: string) => {
    if (prefetched.has(tabKey)) return;
    prefetched.add(tabKey);
    const tab = TABS.find(t => t.key === tabKey);
    if (tab) {
      // Start loading the lazy chunk in the background
      tab.lazyImport().catch(() => {});
    }
  };

  const visibleTabs = canCastSpells === false
    ? TABS.filter(t => t.key !== 'varazslatok')
    : TABS;

  const activeTab = TABS.find((t) => TAB_MATCHERS[t.key]?.test(location.pathname))?.key || '';

  return (
    <div className="sticky top-0 z-30 bg-parchment-50 dark:bg-gray-900 pb-2 mb-4">
      {characterName && (
        <h1 className="text-2xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-3 pt-2">
          {characterName}
        </h1>
      )}
      <div className="flex flex-wrap gap-1 border-b border-adnd-gold/30 pb-0.5">
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              to={tab.path(characterId)}
              onMouseEnter={() => handlePrefetch(tab.key)}
              onTouchStart={() => handlePrefetch(tab.key)}
              className={`px-4 py-2 rounded-t-lg text-xs font-cinzel font-bold no-underline transition-all duration-200 border-b-2 inline-flex items-center gap-1.5 ${
                isActive
                  ? 'bg-adnd-gold/15 text-adnd-red dark:text-adnd-gold border-adnd-gold shadow-sm -mb-[1px]'
                  : 'text-black dark:text-gray-400 border-transparent hover:text-adnd-red dark:hover:text-adnd-gold hover:border-adnd-gold/50 hover:bg-adnd-gold/5'
              }`}
            >
              {tab.label}
              {tab.key === 'kaland' && (
                <span className="relative flex h-2 w-2" title={adventureStatus === 'online' ? (inRoom ? 'Kalandban — online' : 'Online') : 'Offline'}>
                  <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 ${adventureStatus === 'online' ? 'bg-green-500 animate-ping' : 'bg-gray-400'}`} />
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${adventureStatus === 'online' ? 'bg-green-500' : 'bg-gray-500'}`} />
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
