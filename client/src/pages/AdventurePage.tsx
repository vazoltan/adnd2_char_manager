import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCharacter } from '../hooks/useCharacter';
import { getAdventureSocket } from '../services/adventureSocket';
import { api } from '../services/api';
import { useAdventureStore } from '../store/adventureStore';
import CharacterTabBar, { isSpellcaster } from '../components/CharacterTabBar';
import { RACE_NAMES, CLASS_NAMES, ALIGNMENT_NAMES, calculateSavingThrows, SAVE_KEYS, SAVE_LABELS } from '../rules/adnd2e';
import toast from 'react-hot-toast';
import type { AdventureLogEntry, AdventureMember } from '../store/adventureStore';

// Akció-típus → ikon + címke
const ACTION_META: Record<string, { icon: string; label: string; cls: string }> = {
  attack: { icon: '⚔️', label: 'Támadás', cls: 'border-red-400/40 bg-red-50 dark:bg-red-900/20' },
  damage: { icon: '💥', label: 'Sebzés', cls: 'border-orange-400/40 bg-orange-50 dark:bg-orange-900/20' },
  initiative: { icon: '⏱️', label: 'Kezdeményezés', cls: 'border-purple-400/40 bg-purple-50 dark:bg-purple-900/20' },
  saving: { icon: '🛡️', label: 'Mentődobás', cls: 'border-cyan-400/40 bg-cyan-50 dark:bg-cyan-900/20' },
  ability: { icon: '📊', label: 'Tulajdonságpróba', cls: 'border-emerald-400/40 bg-emerald-50 dark:bg-emerald-900/20' },
  nwp: { icon: '📚', label: 'Képzettségpróba', cls: 'border-blue-400/40 bg-blue-50 dark:bg-blue-900/20' },
  thief: { icon: '🎭', label: 'Tolvajképesség', cls: 'border-teal-400/40 bg-teal-50 dark:bg-teal-900/20' },
  custom: { icon: '🎲', label: 'Dobás', cls: 'border-gray-400/40 bg-gray-50 dark:bg-gray-800/50' },
};

function actionMeta(actionType: string) {
  return ACTION_META[actionType] || ACTION_META.custom;
}

function formatTime(createdAt: string): string {
  // A szerver UTC 'YYYY-MM-DD HH:MM:SS' formátumot ad — lokális időre alakítjuk
  const iso = createdAt?.includes('T') ? createdAt : createdAt?.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return createdAt || '';
  return d.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function StatBox({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="stat-box text-center">
      <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{value}</div>
      <div className="text-xs font-cinzel text-black">{label}</div>
      {sub && <div className="text-[10px] font-crimson text-gray-400">{sub}</div>}
    </div>
  );
}

function colorForName(name: string): string {
  const colors = [
    'bg-red-500', 'bg-blue-500', 'bg-green-600', 'bg-purple-500',
    'bg-amber-500', 'bg-pink-500', 'bg-teal-500', 'bg-indigo-500',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return colors[hash % colors.length];
}

export default function AdventurePage() {
  const { id } = useParams<{ id: string }>();
  const isGmMode = !id;
  const navigate = useNavigate();
  const { character, loading } = isGmMode ? { character: null, loading: false } : useCharacter(id);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [userAtBottom, setUserAtBottom] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);

  // Karakterlap megtekintés (read-only modál) — bármely szobatag megnyithatja
  const [viewingMember, setViewingMember] = useState<AdventureMember | null>(null);
  const [memberSheet, setMemberSheet] = useState<any | null>(null);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  const openMemberSheet = async (member: AdventureMember) => {
    if (!member.characterId) return;
    setViewingMember(member);
    setMemberSheet(null);
    setSheetError(null);
    setLoadingSheet(true);
    try {
      const data = await api.getAdventureCharacter(member.characterId);
      setMemberSheet(data);
    } catch (e: any) {
      setSheetError(e?.message || 'Nem sikerült betölteni a karakterlapot');
    } finally {
      setLoadingSheet(false);
    }
  };

  // Görgetés követése: a user alul van-e (60px küszöb)
  const handleLogScroll = useCallback(() => {
    if (!logRef.current) return;
    const el = logRef.current;
    setUserAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
  }, []);

  const status = useAdventureStore((s) => s.status);
  const roomCode = useAdventureStore((s) => s.roomCode);
  const members = useAdventureStore((s) => s.members);
  const logs = useAdventureStore((s) => s.logs);
  const error = useAdventureStore((s) => s.error);
  const connect = useAdventureStore((s) => s.connect);
  const createRoom = useAdventureStore((s) => s.createRoom);
  const joinRoom = useAdventureStore((s) => s.joinRoom);
  const leaveRoom = useAdventureStore((s) => s.leaveRoom);
  const clearError = useAdventureStore((s) => s.clearError);

  // A socketet az App.tsx tartja fent globálisan (belépés után) — itt csak
  // biztosítjuk, hogy ha mégis lazán lenne csatlakoztatva, csatlakozzunk.
  useEffect(() => {
    connect();
  }, [connect]);

  // Ha már volt szoba (pl. visszanavigálás vagy újracsatlakozás után),
  // kérjük le a szervertől a friss állapotot (tagok + logok).
  useEffect(() => {
    if (!roomCode) return;
    const socket = getAdventureSocket();
    if (!socket.connected) {
      const onConnect = () => { socket.emit('adventure:sync'); socket.off('connect', onConnect); };
      socket.on('connect', onConnect);
      return () => { socket.off('connect', onConnect); };
    }
    socket.emit('adventure:sync');
  }, [roomCode]);

  // Új log érkezésekor görgessünk a végére — csak ha a felhasználó már alul volt
  useEffect(() => {
    if (userAtBottom && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs.length, userAtBottom]);

  // Hiba megjelenítése + eltüntetés pár másodperc után
  useEffect(() => {
    if (!error) return;
    toast.error(error);
    const t = setTimeout(clearError, 4000);
    return () => clearTimeout(t);
  }, [error, clearError]);

  const myCharacter = character?.name || '';
  const isInRoom = !!roomCode;

  const handleCreate = () => {
    if (isGmMode) {
      createRoom();
    } else if (id && character) {
      createRoom(id);
    }
  };

  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      toast.error('Add meg a kaland kódját');
      return;
    }
    if (isGmMode) {
      joinRoom(code);
    } else if (id && character) {
      joinRoom(code, id);
    }
  };

  const handleLeave = () => {
    leaveRoom();
    toast.success('Kiléptél a kalandból');
  };

  const handleCopy = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Nem sikerült másolni');
    }
  };

  if (loading && !character) return <div className="text-center py-12 font-crimson text-black">Betöltés...</div>;
  if (!isGmMode && !character) return null;

  return (      <div className={`flex flex-col gap-6 ${isInRoom ? 'h-[calc(100dvh-9rem)] overflow-hidden' : ''}`}>
      <style>{`@keyframes log-entry-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}.animate-log-entry{animation:log-entry-in .25s ease-out}`}</style>
      {!isGmMode ? (
        <div className="no-print shrink-0">
          <CharacterTabBar characterId={id!} characterName="🗺️ Kaland" canCastSpells={isSpellcaster(character?.class_name || '')} />
        </div>
      ) : (
        <div className="card-ornate shrink-0 text-center py-4">
          <h2 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold text-lg">🎭 Mesélő nézet</h2>
          <p className="text-sm font-crimson text-black dark:text-gray-400">
            Minden karakter dobásának élő naplója — karakter választása nélkül
          </p>
        </div>
      )}

      {/* Státusz + szobakezelés */}
      <div className={`card-ornate ${isInRoom ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 ${status === 'online' ? 'bg-green-500 animate-ping' : 'bg-gray-400'}`} />
              <span className={`relative inline-flex rounded-full h-3 w-3 ${status === 'online' ? 'bg-green-500' : status === 'connecting' ? 'bg-yellow-400' : 'bg-gray-500'}`} />
            </span>
            <span className="font-cinzel text-sm font-bold text-black">
              {status === 'online' ? 'Online' : status === 'connecting' ? 'Csatlakozás...' : 'Offline'}
            </span>
            {isInRoom && roomCode && (
              <button onClick={handleCopy}
                className="ml-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-adnd-gold/15 border border-adnd-gold/50 text-adnd-red dark:text-adnd-gold font-cinzel text-sm font-bold hover:bg-adnd-gold/25 transition-all cursor-pointer"
                title="Kód másolása">
                🔑 {roomCode} {copied ? '✓' : '📋'}
              </button>
            )}
            {isGmMode && isInRoom && (
              <span className="ml-2 text-xs font-crimson text-purple-500 dark:text-purple-400 font-semibold">🎭 Mesélő</span>
            )}
          </div>
          {isInRoom && (
            <button onClick={handleLeave} className="btn-danger text-sm">
              🚪 Kilépés a kalandból
            </button>
          )}
        </div>

        {!isInRoom ? (
          /* Létrehozás / csatlakozás */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded border-2 border-dashed border-adnd-gold/40 bg-parchment-50 dark:bg-gray-800 p-4 text-center">
              <div className="text-3xl mb-2">🏰</div>
              <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-1">Új kaland indítása</h3>
              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-3">
                {isGmMode
                  ? 'Szobát hozol létre mesélőként — a játékosok a kóddal csatlakozhatnak.'
                  : `Szobát hozol létre — a többi játékos a kóddal csatlakozhat (${myCharacter} karaktereddel).`}
              </p>
              <button onClick={handleCreate} disabled={status !== 'online'}
                className="btn-gold text-sm disabled:opacity-50">
                🎲 Kaland létrehozása
              </button>
            </div>
            <div className="rounded border-2 border-dashed border-parchment-400 dark:border-gray-600 bg-parchment-50 dark:bg-gray-800 p-4">
              <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-1">Csatlakozás kóddal</h3>
              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-3">
                Ha a mesélő (vagy egy másik játékos) már létrehozta a kalandot, add meg a kódot.
              </p>
              <div className="flex gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleJoin(); }}
                  placeholder="PL. ABC12"
                  maxLength={10}
                  className="input-field text-sm uppercase flex-1 tracking-[0.2em]"
                />
                <button onClick={handleJoin} disabled={status !== 'online'}
                  className="btn-primary text-sm disabled:opacity-50 whitespace-nowrap">
                  🔗 Csatlakozás
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Szoba nézet: tagok + chat-szerű log */
          <div className="flex flex-col gap-4 flex-1 min-h-0">
            {/* Tagok */}
            <div className="shrink-0">
              <h4 className="font-cinzel text-xs font-bold text-black dark:text-gray-400 mb-2 uppercase tracking-wider">
                🧑‍🤝‍🧑 Résztvevők ({members.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const isClickable = !m.isGM && !!m.characterId;
                  const chipCls = `inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-crimson transition-all ${
                    m.isGM
                      ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                      : m.characterId === id
                        ? 'border-adnd-gold bg-adnd-gold/20 text-adnd-red dark:text-adnd-gold'
                        : 'border-parchment-300 dark:border-gray-600 bg-white/60 dark:bg-gray-700/50 text-black dark:text-gray-300'
                  } ${isClickable ? 'hover:ring-2 hover:ring-adnd-gold/50 cursor-pointer' : ''}`;
                  return isClickable ? (
                    <button key={m.socketId} onClick={() => openMemberSheet(m)}
                      className={chipCls} title={`${m.characterName} karakterlapjának megnyitása`}>
                      <span>{m.isGM ? '🎭' : '👤'}</span>
                      <span className="font-semibold">{m.characterName}</span>
                      <span className="text-adnd-gold">📜</span>
                      {m.username && m.username !== m.characterName && (
                        <span className="text-gray-400">({m.username})</span>
                      )}
                    </button>
                  ) : (
                    <div key={m.socketId} className={chipCls}>
                      <span>{m.isGM ? '🎭' : '👤'}</span>
                      <span className="font-semibold">{m.characterName}</span>
                      {m.isGM ? (
                        <span className="text-[10px] text-purple-400">Mesélő</span>
                      ) : (
                        m.username && m.username !== m.characterName && (
                          <span className="text-gray-400">({m.username})</span>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dobás-log */}
            <div className="flex flex-col flex-1 min-h-0 relative">
              <h4 className="shrink-0 font-cinzel text-xs font-bold text-black dark:text-gray-400 mb-2 uppercase tracking-wider">
                🎲 Dobások — élő napló
              </h4>
              <div ref={logRef} onScroll={handleLogScroll}
                className="flex-1 min-h-0 overflow-y-auto rounded-lg border-2 border-parchment-300 dark:border-gray-600 bg-parchment-50 dark:bg-gray-800 p-3 space-y-2">
                {logs.length === 0 && (
                  <div className="text-center py-10 text-black dark:text-gray-400">
                    <div className="text-3xl mb-2">📜</div>
                    <p className="font-crimson text-sm">Még nincsenek dobások.<br />Amint a játékosok dobnak (támadás, sebzés, próba…), itt megjelenik mindenki számára.</p>
                  </div>
                )}
                {logs.map((entry: AdventureLogEntry) => {
                  const meta = actionMeta(entry.action_type);
                  const isMine = !isGmMode && entry.character_id === id;
                  return (
                    <div key={entry.id}
                      className={`animate-log-entry rounded-lg border px-3 py-2 ${meta.cls} ${isMine ? 'ring-1 ring-adnd-gold/40' : ''}`}>
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="inline-flex items-center gap-1.5 font-cinzel text-xs font-bold text-black dark:text-gray-200">
                          <span className={`w-3.5 h-3.5 rounded-full ${colorForName(entry.characterName)} inline-flex items-center justify-center text-[8px] text-white font-bold`}>
                            {entry.characterName?.[0]?.toUpperCase() || '?'}
                          </span>
                          {entry.characterName}
                          {isMine && <span className="text-adnd-gold text-[10px]">(te)</span>}
                          {entry.username && entry.username !== entry.characterName && (
                            <span className="text-gray-400 dark:text-gray-500 text-[10px] font-crimson font-normal">@{entry.username}</span>
                          )}
                        </span>
                        <span className="text-[10px] font-crimson text-gray-400 tabular-nums">{formatTime(entry.created_at)}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-sm leading-relaxed">{meta.icon}</span>
                        <div className="flex-1">
                          <span className="font-crimson text-xs font-semibold text-gray-500 dark:text-gray-400 mr-2">{meta.label}</span>
                          <span className="font-crimson text-sm text-black dark:text-gray-200">{entry.result || '—'}</span>
                          {entry.natural_roll !== undefined && entry.natural_roll !== null && (
                            <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-[10px] font-bold tabular-nums text-black dark:text-gray-200">
                              nyers: {entry.natural_roll}
                            </span>
                          )}
                          {entry.total !== undefined && entry.total !== null && (
                            <span className="ml-1 inline-block px-1.5 py-0.5 rounded bg-adnd-gold/20 border border-adnd-gold/40 text-[10px] font-bold tabular-nums text-adnd-red dark:text-adnd-gold">
                              össz: {entry.total}
                            </span>
                          )}
                          {entry.action_type !== 'attack' && entry.target !== undefined && entry.target !== null && entry.target !== '' && (
                            <span className="ml-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums border bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700">
                              cél: {entry.target}
                            </span>
                          )}
                          {entry.action_type === 'initiative' && entry.weapon_name && (
                            <span className="ml-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums border bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700" title="A kezdeményezéshez használt fegyver">
                              ⚔️ {entry.weapon_name}
                            </span>
                          )}
                          {entry.modifiers && (() => {
                            let mods: { name: string; value: number; source?: string }[] = [];
                            try { mods = JSON.parse(entry.modifiers); } catch { mods = []; }
                            if (!Array.isArray(mods) || mods.length === 0) return null;
                            const modSum = mods.reduce((acc, m) => acc + (typeof m.value === 'number' ? m.value : 0), 0);
                            return (
                              <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
                                <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums border bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700" title="Módosítók összege">
                                  mód: {modSum > 0 ? '+' : ''}{modSum}
                                </span>
                                {mods.map((m, i) => (
                                  <span key={i} title={m.source ? `${m.source}` : undefined} className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums border ${
                                    m.value > 0
                                      ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700'
                                      : m.value < 0
                                        ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700'
                                        : 'bg-gray-100 dark:bg-gray-700 text-black dark:text-gray-200 border-gray-300 dark:border-gray-600'
                                  }`}>
                                    {m.name}: {m.value > 0 ? '+' : ''}{m.value}
                                  </span>
                                ))}
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {!userAtBottom && logs.length > 0 && (
                <button onClick={() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); setUserAtBottom(true); }}
                  className="absolute bottom-2 right-2 z-10 px-3 py-1.5 rounded-full bg-adnd-gold text-white text-xs font-cinzel font-bold shadow-lg hover:bg-yellow-500 transition-all cursor-pointer animate-bounce">
                  ⬇ Új események
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Vissza */}
      <div className="no-print shrink-0">
        <button onClick={() => navigate(isGmMode ? '/dashboard' : `/characters/${id}`)}
          className="text-sm font-cinzel text-gray-400 hover:text-adnd-gold transition-colors cursor-pointer">
          ← {isGmMode ? 'Vissza a főoldalra' : 'Vissza a karakterlapra'}
        </button>
      </div>

      {/* Karakterlap megtekintés modál (read-only) */}
      {viewingMember && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => setViewingMember(null)}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-2xl w-full max-h-[85dvh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 bg-parchment-50 dark:bg-gray-800 border-b border-adnd-gold/30 px-5 py-3 flex items-center justify-between">
              <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold text-lg">
                📜 {viewingMember.characterName} — karakterlap
              </h3>
              <button onClick={() => setViewingMember(null)}
                className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 hover:bg-adnd-gold/30 text-black dark:text-gray-200 font-bold transition-all cursor-pointer"
                title="Bezárás">✕</button>
            </div>
            <div className="p-5">
              {loadingSheet && (
                <div className="text-center py-10 font-crimson text-gray-400">Betöltés...</div>
              )}
              {!loadingSheet && sheetError && (
                <div className="text-center py-10 font-crimson text-red-500">{sheetError}</div>
              )}
              {!loadingSheet && memberSheet && (() => {
                const c = memberSheet;
                const savingThrows = calculateSavingThrows(c.level, c.class_name as any, c.wisdom || 10, c.race);
                const abilities = [
                  { label: 'STR', val: c.strength, extra: c.strength === 18 && c.strength_exceptional ? `18/${String(c.strength_exceptional).padStart(2, '0')}` : '' },
                  { label: 'DEX', val: c.dexterity, extra: '' },
                  { label: 'CON', val: c.constitution, extra: '' },
                  { label: 'INT', val: c.intelligence, extra: '' },
                  { label: 'WIS', val: c.wisdom, extra: '' },
                  { label: 'CHA', val: c.charisma, extra: '' },
                ];
                const equipped = (memberSheet.equipment || []).filter((e: any) => e.is_equipped);
                const unequipped = (memberSheet.equipment || []).filter((e: any) => !e.is_equipped);
                return (
                  <div className="space-y-4">
                    {/* Alap adatok */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <StatBox label="Faj" value={RACE_NAMES[c.race as keyof typeof RACE_NAMES] || c.race || '—'} />
                      <StatBox label="Kaszt" value={CLASS_NAMES[c.class_name as keyof typeof CLASS_NAMES] || c.class_name || '—'} />
                      <StatBox label="Szint" value={c.level ?? '—'} />
                      <StatBox label="Jellem" value={ALIGNMENT_NAMES[c.alignment as keyof typeof ALIGNMENT_NAMES] || c.alignment || '—'} />
                    </div>
                    {c.kit && (
                      <div className="text-xs font-crimson text-black dark:text-gray-300">
                        <span className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold">Kit:</span> {c.kit}
                      </div>
                    )}

                    {/* Életerő + harci értékek */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                      <StatBox label="ÉP" value={`${c.current_hit_points}/${c.max_hit_points}`} />
                      <StatBox label="THAC0" value={c.thac0 ?? '—'} />
                      <StatBox label="AC" value={c.armor_class ?? '—'} />
                      <StatBox label="Mozgás" value={c.movement ?? '—'} />
                      <StatBox label="XP" value={(c.experience_points || 0).toLocaleString()} />
                    </div>

                    {/* Tulajdonságok */}
                    <div>
                      <h4 className="section-title mb-2">📊 Tulajdonságok</h4>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                        {abilities.map((a) => (
                          <StatBox key={a.label} label={a.label} value={a.extra || a.val} sub={a.extra ? 'exceptional' : undefined} />
                        ))}
                      </div>
                    </div>

                    {/* Mentődobások */}
                    <div>
                      <h4 className="section-title mb-2">🎲 Mentődobások</h4>
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                        {SAVE_KEYS.map((key) => (
                          <StatBox key={key} label={SAVE_LABELS[key]} value={savingThrows[key]} />
                        ))}
                      </div>
                    </div>

                    {/* Képzettségek */}
                    <div>
                      <h4 className="section-title mb-2">🎯 Képzettségek</h4>
                      {(memberSheet.proficiencies || []).length === 0 ? (
                        <p className="font-crimson text-xs text-gray-400">Nincs képzettség.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {memberSheet.proficiencies.map((p: any) => (
                            <span key={p.id}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-crimson border ${
                                p.type === 'weapon'
                                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                                  : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                              }`}>
                              {p.type === 'weapon' ? '⚔️' : '📚'} {p.name}
                              {p.type === 'weapon' && (
                                <span className="font-bold"> ({p.proficiency_level || 1}. szint)</span>
                              )}
                              {p.type !== 'weapon' && p.ability && (
                                <span className="opacity-70"> ({String(p.ability).toUpperCase()})</span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Felszerelés */}
                    <div>
                      <h4 className="section-title mb-2">🎒 Felszerelés</h4>
                      {(memberSheet.equipment || []).length === 0 ? (
                        <p className="font-crimson text-xs text-gray-400">Nincs felszerelés.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {equipped.map((e: any) => (
                            <span key={e.id} className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-crimson bg-adnd-gold/20 border border-adnd-gold/50 text-adnd-red dark:text-adnd-gold">
                              ⭐ {e.name}{e.quantity > 1 ? ` ×${e.quantity}` : ''}
                            </span>
                          ))}
                          {unequipped.map((e: any) => (
                            <span key={e.id} className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-crimson bg-gray-100 dark:bg-gray-700/50 border border-parchment-300 dark:border-gray-600 text-gray-700 dark:text-gray-300">
                              {e.name}{e.quantity > 1 ? ` ×${e.quantity}` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
