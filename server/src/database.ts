import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'adnd.db');

let db: Database.Database;

export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initializeDatabase(): void {
  const database = getDatabase();

  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      name TEXT NOT NULL,
      race TEXT NOT NULL,
      class_name TEXT NOT NULL,
      sub_class TEXT,
      kit TEXT,
      gender TEXT,
      age INTEGER,
      height TEXT,
      weight REAL,
      alignment TEXT,
      origin TEXT,
      backstory TEXT,
      experience_points INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      hit_points INTEGER DEFAULT 6,
      current_hit_points INTEGER DEFAULT 6,
      max_hit_points INTEGER DEFAULT 6,
      
      -- Ability Scores
      strength INTEGER DEFAULT 10,
      strength_exceptional INTEGER,
      intelligence INTEGER DEFAULT 10,
      wisdom INTEGER DEFAULT 10,
      dexterity INTEGER DEFAULT 10,
      constitution INTEGER DEFAULT 10,
      charisma INTEGER DEFAULT 10,
      
      -- Combat
      thac0 INTEGER DEFAULT 20,
      armor_class INTEGER DEFAULT 10,
      initiative INTEGER DEFAULT 0,
      
      -- Movement
      movement INTEGER DEFAULT 12,
      
      -- Currency
      gold INTEGER DEFAULT 0,
      silver INTEGER DEFAULT 0,
      copper INTEGER DEFAULT 0,
      
      -- Spell slots
      wizard_spell_slots TEXT DEFAULT '{}',
      priest_spell_slots TEXT DEFAULT '{}',
      
      -- Proficiencies
      weapon_slots INTEGER DEFAULT 4,
      non_weapon_slots INTEGER DEFAULT 4,
      
      -- Favorites
      favorite_weapons TEXT DEFAULT '[]',
      
      -- Meta
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      is_active INTEGER DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS character_proficiencies (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('weapon', 'non_weapon')),
      proficiency_level INTEGER DEFAULT 1,
      ability TEXT,
      modifiers TEXT DEFAULT '{}',
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS character_equipment (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      name TEXT NOT NULL,
      weight REAL DEFAULT 0,
      quantity INTEGER DEFAULT 1,
      value INTEGER DEFAULT 0,
      damage_s_m TEXT,
      damage_l TEXT,
      speed_factor INTEGER,
      armor_class_bonus INTEGER DEFAULT 0,
      is_equipped INTEGER DEFAULT 0,
      description TEXT,
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS character_spells (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      spell_type TEXT NOT NULL CHECK(spell_type IN ('wizard', 'priest', 'druid')),
      name TEXT NOT NULL,
      school TEXT,
      level INTEGER NOT NULL,
      components TEXT,
      casting_time TEXT,
      range TEXT,
      duration TEXT,
      area TEXT,
      save TEXT,
      description TEXT,
      is_memorized INTEGER DEFAULT 0,
      is_in_spellbook INTEGER DEFAULT 1,
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS combat_log (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      action_type TEXT NOT NULL,
      roll_type TEXT NOT NULL,
      natural_roll INTEGER,
      modifiers TEXT DEFAULT '[]',
      total INTEGER,
      damage INTEGER,
      target TEXT,
      weapon_name TEXT,
      result TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS saving_throws (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      paralyzation INTEGER,
      rod_staff_wand INTEGER,
      petrification INTEGER,
      breath_weapon INTEGER,
      spell INTEGER,
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hp_history (
      id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL,
      previous_hp INTEGER NOT NULL,
      new_hp INTEGER NOT NULL,
      max_hp INTEGER NOT NULL,
      change INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_characters_name ON characters(name);
    CREATE INDEX IF NOT EXISTS idx_characters_race ON characters(race);
    CREATE INDEX IF NOT EXISTS idx_characters_class ON characters(class_name);
    CREATE INDEX IF NOT EXISTS idx_characters_level ON characters(level);
    CREATE INDEX IF NOT EXISTS idx_characters_active ON characters(is_active);
    CREATE INDEX IF NOT EXISTS idx_proficiencies_character ON character_proficiencies(character_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_character ON character_equipment(character_id);
    CREATE INDEX IF NOT EXISTS idx_spells_character ON character_spells(character_id);
    CREATE INDEX IF NOT EXISTS idx_combat_log_character ON combat_log(character_id);
    CREATE INDEX IF NOT EXISTS idx_saving_throws_character ON saving_throws(character_id);
    CREATE INDEX IF NOT EXISTS idx_hp_history_character ON hp_history(character_id);
    CREATE INDEX IF NOT EXISTS idx_hp_history_created ON hp_history(created_at);

  `);

  // Add index for user_id lookups
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_characters_user_id ON characters(user_id);
  `);

  // ========================================================================
  // 2. Schema migrations (changes after initial table creation)
  // ========================================================================
  const MIGRATIONS: { version: number; name: string; up: string }[] = [
    {
      version: 2,
      name: 'add_favorite_weapons',
      up: "ALTER TABLE characters ADD COLUMN favorite_weapons TEXT DEFAULT '[]'",
    },
    {
      version: 3,
      name: 'rename_weapons',
      up: `
        -- Fegyvernevek átírása a fegyver adatbázis refaktor után
        -- character_equipment
        UPDATE character_equipment SET name = 'Gyalogos cséphadaró' WHERE name = 'Cséphadaró';
        UPDATE character_equipment SET name = 'Gyalogos buzogány' WHERE name = 'Buzogány';
        UPDATE character_equipment SET name = 'Glaive' WHERE name = 'Alabárd';
        UPDATE character_equipment SET name = 'Alabárd' WHERE name = 'Félalabárd';
        UPDATE character_equipment SET name = 'Kétkezes kard' WHERE name = 'Széles kard';
        UPDATE character_equipment SET name = 'Nagy fejsze' WHERE name = 'Kétkezes fejsze';
        UPDATE character_equipment SET name = 'Kézi balta' WHERE name = 'Kis balta';
        UPDATE character_equipment SET name = 'Háborús kalapács' WHERE name = 'H. kalapács';
        UPDATE character_equipment SET name = 'Handzsár' WHERE name = 'Kard';
        -- combat_log
        UPDATE combat_log SET weapon_name = 'Gyalogos cséphadaró' WHERE weapon_name = 'Cséphadaró';
        UPDATE combat_log SET weapon_name = 'Gyalogos buzogány' WHERE weapon_name = 'Buzogány';
        UPDATE combat_log SET weapon_name = 'Glaive' WHERE weapon_name = 'Alabárd';
        UPDATE combat_log SET weapon_name = 'Alabárd' WHERE weapon_name = 'Félalabárd';
        UPDATE combat_log SET weapon_name = 'Kétkezes kard' WHERE weapon_name = 'Széles kard';
        UPDATE combat_log SET weapon_name = 'Nagy fejsze' WHERE weapon_name = 'Kétkezes fejsze';
        UPDATE combat_log SET weapon_name = 'Kézi balta' WHERE weapon_name = 'Kis balta';
        UPDATE combat_log SET weapon_name = 'Háborús kalapács' WHERE weapon_name = 'H. kalapács';
        UPDATE combat_log SET weapon_name = 'Handzsár' WHERE weapon_name = 'Kard';
        -- character_proficiencies
        UPDATE character_proficiencies SET name = 'Gyalogos cséphadaró' WHERE name = 'Cséphadaró' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Gyalogos buzogány' WHERE name = 'Buzogány' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Glaive' WHERE name = 'Alabárd' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Alabárd' WHERE name = 'Félalabárd' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Kétkezes kard' WHERE name = 'Széles kard' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Nagy fejsze' WHERE name = 'Kétkezes fejsze' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Kézi balta' WHERE name = 'Kis balta' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Háborús kalapács' WHERE name = 'H. kalapács' AND type = 'weapon';
        UPDATE character_proficiencies SET name = 'Handzsár' WHERE name = 'Kard' AND type = 'weapon';
      `,
    },
    {
      version: 4,
      name: 'fix_thac0',
      up: `
        -- THAC0 újraszámolása a helyes AD&D 2E DMG Table 37 & 38 képletekkel
        -- Warrior (fighter/paladin/ranger): THAC0 = 21 - level
        -- Rogue (rogue/bard): THAC0 = 20 - floor((level-1)/2)
        -- Priest (priest/druid): THAC0 = 20 - 2*floor((level-1)/3)
        -- Wizard (mage): THAC0 = 20 - floor((level-1)/3)
        UPDATE characters SET thac0 =
          CASE
            WHEN class_name IN ('fighter', 'paladin', 'ranger') THEN 21 - level
            WHEN class_name IN ('rogue', 'bard') THEN 20 - ((level - 1) / 2)
            WHEN class_name IN ('priest', 'druid') THEN 20 - 2 * ((level - 1) / 3)
            WHEN class_name = 'mage' THEN 20 - ((level - 1) / 3)
            ELSE 20
          END
        WHERE class_name IS NOT NULL AND level IS NOT NULL;
      `,
    },
    {
      version: 5,
      name: 'add_thief_skill_points',
      up: "ALTER TABLE characters ADD COLUMN thief_skill_points TEXT DEFAULT '{}'",
    },
    {
      version: 6,
      name: 'add_hp_history',
      up: `
        CREATE TABLE IF NOT EXISTS hp_history (
          id TEXT PRIMARY KEY,
          character_id TEXT NOT NULL,
          previous_hp INTEGER NOT NULL,
          new_hp INTEGER NOT NULL,
          max_hp INTEGER NOT NULL,
          change INTEGER NOT NULL,
          source TEXT NOT NULL DEFAULT 'manual',
          notes TEXT,
          created_at TEXT DEFAULT (datetime('now')),
          FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_hp_history_character ON hp_history(character_id);
        CREATE INDEX IF NOT EXISTS idx_hp_history_created ON hp_history(created_at);
      `,
    },
    {
      version: 7,
      name: 'add_gemstones',
      up: "ALTER TABLE characters ADD COLUMN gemstones INTEGER DEFAULT 0",
    },
  ];

  // 3. Apply pending migrations
  const appliedRows = database.prepare(
    'SELECT version FROM schema_migrations ORDER BY version'
  ).all() as { version: number }[];

  const appliedVersions = new Set(appliedRows.map(r => r.version));

  for (const m of MIGRATIONS) {
    if (appliedVersions.has(m.version)) continue;

    // For ALTER TABLE ADD COLUMN migrations, check if the column already exists
    const alterMatch = m.up.match(/ALTER TABLE (\w+) ADD COLUMN (\w+)/);
    if (alterMatch) {
      const [, tableName, colName] = alterMatch;
      const columns = database.pragma(`table_info(${tableName})`) as any[];
      if (columns.some((c: any) => c.name === colName)) {
        // Column already exists — mark migration as applied without running it
        database.prepare(
          'INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)'
        ).run(m.version, m.name);
        continue;
      }
    }

    try {
      database.exec(m.up);
      database.prepare(
        'INSERT INTO schema_migrations (version, name) VALUES (?, ?)'
      ).run(m.version, m.name);
      console.log(`✅ Database migration ${m.version}: ${m.name} applied`);
    } catch (err: any) {
      console.error(`❌ Database migration ${m.version}: ${m.name} failed: ${err.message}`);
      throw err;
    }
  }
}
