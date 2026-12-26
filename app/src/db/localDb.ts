import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type {
  ContentItem,
  ContentType,
  FavoriteRecord,
  ProgressRecord,
} from '../services/contentService';

export interface SyncQueueRecord {
  id: string;
  entity_type: 'favorite' | 'progress';
  entity_id: string;
  operation: 'upsert' | 'delete';
  payload: string;
  created_at: string;
  retry_count: number;
  last_error: string | null;
}

const WEB_STORAGE_KEY = 'jaleco_local_db_v1';

interface WebStore {
  content: ContentItem[];
  favorites: FavoriteRecord[];
  progress: ProgressRecord[];
  syncQueue: SyncQueueRecord[];
  meta: Record<string, string>;
}

const EMPTY_WEB_STORE: WebStore = {
  content: [],
  favorites: [],
  progress: [],
  syncQueue: [],
  meta: {},
};

let sqliteDbPromise: Promise<any> | null = null;
let initialized = false;

async function getNativeDb(): Promise<any> {
  if (!sqliteDbPromise) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const SQLite = require('expo-sqlite');
    sqliteDbPromise = SQLite.openDatabaseAsync('jaleco_digital.db');
  }
  const db = await sqliteDbPromise;
  if (!initialized) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS local_content (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        subtitle TEXT,
        payload TEXT NOT NULL,
        clinical_reference TEXT,
        version INTEGER NOT NULL DEFAULT 1,
        is_mvp INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_local_content_type ON local_content(type);
      CREATE INDEX IF NOT EXISTS idx_local_content_category ON local_content(category);

      CREATE TABLE IF NOT EXISTS local_favorites (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        content_item_id TEXT NOT NULL,
        is_deleted INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, content_item_id)
      );
      CREATE INDEX IF NOT EXISTS idx_local_favorites_user ON local_favorites(user_id);

      CREATE TABLE IF NOT EXISTS local_progress (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        content_item_id TEXT NOT NULL,
        last_result TEXT,
        accessed_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, content_item_id)
      );
      CREATE INDEX IF NOT EXISTS idx_local_progress_user_accessed
        ON local_progress(user_id, accessed_at DESC);

      CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        retry_count INTEGER NOT NULL DEFAULT 0,
        last_error TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_sync_queue_created_at ON sync_queue(created_at ASC);

      CREATE TABLE IF NOT EXISTS local_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
    initialized = true;
  }
  return db;
}

async function readWebStore(): Promise<WebStore> {
  const raw = await AsyncStorage.getItem(WEB_STORAGE_KEY);
  if (!raw) return { ...EMPTY_WEB_STORE, meta: {} };
  try {
    return JSON.parse(raw) as WebStore;
  } catch {
    return { ...EMPTY_WEB_STORE, meta: {} };
  }
}

async function writeWebStore(store: WebStore): Promise<void> {
  await AsyncStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(store));
}

const isWeb = Platform.OS === 'web';

function mapContentRow(row: any): ContentItem {
  return {
    id: row.id,
    slug: row.slug,
    type: row.type as ContentType,
    category: row.category,
    title: row.title,
    subtitle: row.subtitle ?? null,
    payload:
      typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
    clinical_reference: row.clinical_reference ?? null,
    version: Number(row.version),
    is_mvp: Boolean(row.is_mvp),
    is_active: Boolean(row.is_active),
    updated_at: row.updated_at,
  };
}

export const localDb = {
  async init(): Promise<void> {
    if (isWeb) return;
    await getNativeDb();
  },

  async getAllContent(params?: {
    type?: ContentType;
    category?: string;
    is_mvp?: boolean;
  }): Promise<ContentItem[]> {
    if (isWeb) {
      const store = await readWebStore();
      return store.content
        .filter((c) => {
          if (!c.is_active) return false;
          if (params?.type && c.type !== params.type) return false;
          if (params?.category && c.category !== params.category) return false;
          if (params?.is_mvp !== undefined && c.is_mvp !== params.is_mvp) {
            return false;
          }
          return true;
        })
        .sort((a, b) => a.title.localeCompare(b.title));
    }

    const db = await getNativeDb();
    const clauses: string[] = ['is_active = 1'];
    const args: any[] = [];
    if (params?.type) {
      clauses.push('type = ?');
      args.push(params.type);
    }
    if (params?.category) {
      clauses.push('category = ?');
      args.push(params.category);
    }
    if (params?.is_mvp !== undefined) {
      clauses.push('is_mvp = ?');
      args.push(params.is_mvp ? 1 : 0);
    }
    const rows = await db.getAllAsync(
      `SELECT * FROM local_content WHERE ${clauses.join(' AND ')} ORDER BY title ASC`,
      args
    );
    return rows.map(mapContentRow);
  },

  async getContentBySlug(slug: string): Promise<ContentItem | null> {
    if (isWeb) {
      const store = await readWebStore();
      return (
        store.content.find((c) => c.slug === slug && c.is_active) ?? null
      );
    }

    const db = await getNativeDb();
    const row = await db.getFirstAsync(
      'SELECT * FROM local_content WHERE slug = ? AND is_active = 1',
      [slug]
    );
    return row ? mapContentRow(row) : null;
  },

  async upsertContentItems(items: ContentItem[]): Promise<void> {
    if (items.length === 0) return;

    if (isWeb) {
      const store = await readWebStore();
      const map = new Map(store.content.map((c) => [c.id, c]));
      items.forEach((item) => map.set(item.id, item));
      store.content = Array.from(map.values());
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO local_content (
          id, slug, type, category, title, subtitle, payload,
          clinical_reference, version, is_mvp, is_active, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          slug = excluded.slug,
          type = excluded.type,
          category = excluded.category,
          title = excluded.title,
          subtitle = excluded.subtitle,
          payload = excluded.payload,
          clinical_reference = excluded.clinical_reference,
          version = excluded.version,
          is_mvp = excluded.is_mvp,
          is_active = excluded.is_active,
          updated_at = excluded.updated_at`,
        [
          item.id,
          item.slug,
          item.type,
          item.category,
          item.title,
          item.subtitle,
          JSON.stringify(item.payload),
          item.clinical_reference,
          item.version,
          item.is_mvp ? 1 : 0,
          item.is_active ? 1 : 0,
          item.updated_at,
        ]
      );
    }
  },

  async getFavorites(includeDeleted = false): Promise<FavoriteRecord[]> {
    if (isWeb) {
      const store = await readWebStore();
      return store.favorites
        .filter((f) => includeDeleted || !f.is_deleted)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    }

    const db = await getNativeDb();
    const sql = includeDeleted
      ? 'SELECT * FROM local_favorites ORDER BY updated_at DESC'
      : 'SELECT * FROM local_favorites WHERE is_deleted = 0 ORDER BY updated_at DESC';
    const rows = await db.getAllAsync(sql);
    return rows.map((r: any) => ({
      id: r.id,
      user_id: r.user_id,
      content_item_id: r.content_item_id,
      is_deleted: Boolean(r.is_deleted),
      updated_at: r.updated_at,
    }));
  },

  async upsertFavoriteLWW(fav: FavoriteRecord): Promise<void> {
    if (isWeb) {
      const store = await readWebStore();
      const idx = store.favorites.findIndex(
        (f) => f.content_item_id === fav.content_item_id
      );
      if (idx === -1) {
        store.favorites.push(fav);
      } else if (fav.updated_at >= store.favorites[idx].updated_at) {
        store.favorites[idx] = fav;
      }
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    const existing = await db.getFirstAsync(
      'SELECT updated_at FROM local_favorites WHERE user_id = ? AND content_item_id = ?',
      [fav.user_id, fav.content_item_id]
    );
    if (existing && fav.updated_at < existing.updated_at) {
      return;
    }
    await db.runAsync(
      `INSERT INTO local_favorites (id, user_id, content_item_id, is_deleted, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, content_item_id) DO UPDATE SET
         id = excluded.id,
         is_deleted = excluded.is_deleted,
         updated_at = excluded.updated_at`,
      [
        fav.id,
        fav.user_id,
        fav.content_item_id,
        fav.is_deleted ? 1 : 0,
        fav.updated_at,
      ]
    );
  },

  async getProgress(): Promise<ProgressRecord[]> {
    if (isWeb) {
      const store = await readWebStore();
      return [...store.progress].sort((a, b) =>
        b.accessed_at.localeCompare(a.accessed_at)
      );
    }

    const db = await getNativeDb();
    const rows = await db.getAllAsync(
      'SELECT * FROM local_progress ORDER BY accessed_at DESC'
    );
    return rows.map((r: any) => ({
      id: r.id,
      user_id: r.user_id,
      content_item_id: r.content_item_id,
      last_result: r.last_result ? JSON.parse(r.last_result) : null,
      accessed_at: r.accessed_at,
      updated_at: r.updated_at,
    }));
  },

  async upsertProgressLWW(prog: ProgressRecord): Promise<void> {
    if (isWeb) {
      const store = await readWebStore();
      const idx = store.progress.findIndex(
        (p) => p.content_item_id === prog.content_item_id
      );
      if (idx === -1) {
        store.progress.push(prog);
      } else if (prog.updated_at >= store.progress[idx].updated_at) {
        store.progress[idx] = prog;
      }
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    const existing = await db.getFirstAsync(
      'SELECT updated_at FROM local_progress WHERE user_id = ? AND content_item_id = ?',
      [prog.user_id, prog.content_item_id]
    );
    if (existing && prog.updated_at < existing.updated_at) {
      return;
    }
    await db.runAsync(
      `INSERT INTO local_progress (id, user_id, content_item_id, last_result, accessed_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, content_item_id) DO UPDATE SET
         id = excluded.id,
         last_result = excluded.last_result,
         accessed_at = excluded.accessed_at,
         updated_at = excluded.updated_at`,
      [
        prog.id,
        prog.user_id,
        prog.content_item_id,
        prog.last_result ? JSON.stringify(prog.last_result) : null,
        prog.accessed_at,
        prog.updated_at,
      ]
    );
  },

  async enqueueSync(item: SyncQueueRecord): Promise<void> {
    if (isWeb) {
      const store = await readWebStore();
      store.syncQueue.push(item);
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    await db.runAsync(
      `INSERT INTO sync_queue (id, entity_type, entity_id, operation, payload, created_at, retry_count, last_error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.entity_type,
        item.entity_id,
        item.operation,
        item.payload,
        item.created_at,
        item.retry_count,
        item.last_error,
      ]
    );
  },

  async getPendingSyncQueue(): Promise<SyncQueueRecord[]> {
    if (isWeb) {
      const store = await readWebStore();
      return [...store.syncQueue].sort((a, b) =>
        a.created_at.localeCompare(b.created_at)
      );
    }

    const db = await getNativeDb();
    return db.getAllAsync(
      'SELECT * FROM sync_queue ORDER BY created_at ASC'
    );
  },

  async removeSyncQueueItems(ids: string[]): Promise<void> {
    if (ids.length === 0) return;

    if (isWeb) {
      const store = await readWebStore();
      const idSet = new Set(ids);
      store.syncQueue = store.syncQueue.filter((q) => !idSet.has(q.id));
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    const placeholders = ids.map(() => '?').join(', ');
    await db.runAsync(
      `DELETE FROM sync_queue WHERE id IN (${placeholders})`,
      ids
    );
  },

  async getMeta(key: string): Promise<string | null> {
    if (isWeb) {
      const store = await readWebStore();
      return store.meta[key] ?? null;
    }

    const db = await getNativeDb();
    const row = await db.getFirstAsync(
      'SELECT value FROM local_meta WHERE key = ?',
      [key]
    );
    return row?.value ?? null;
  },

  async setMeta(key: string, value: string): Promise<void> {
    if (isWeb) {
      const store = await readWebStore();
      store.meta[key] = value;
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    await db.runAsync(
      `INSERT INTO local_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value]
    );
  },

  async clearUserLocalData(): Promise<void> {
    if (isWeb) {
      const store = await readWebStore();
      store.favorites = [];
      store.progress = [];
      store.syncQueue = [];
      delete store.meta.last_synced_at;
      await writeWebStore(store);
      return;
    }

    const db = await getNativeDb();
    await db.execAsync(`
      DELETE FROM local_favorites;
      DELETE FROM local_progress;
      DELETE FROM sync_queue;
      DELETE FROM local_meta WHERE key = 'last_synced_at';
    `);
  },
};
