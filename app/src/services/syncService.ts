import NetInfo from '@react-native-community/netinfo';

import { localDb } from '../db/localDb';
import { api } from './api';
import type {
  ContentItem,
  FavoriteRecord,
  ProgressRecord,
} from './contentService';

interface ContentVersionDTO {
  id: number;
  module_type: string;
  version: number;
  updated_at: string;
}

interface SyncResponseDTO {
  server_time: string;
  favorites: FavoriteRecord[];
  progress: ProgressRecord[];
}

const META_KEYS = {
  MODULE_VERSIONS: 'module_versions',
  LAST_SYNCED_AT: 'last_synced_at',
} as const;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function isDeviceOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected && state.isInternetReachable !== false);
}

export const syncService = {
  async downloadInitialContent(force = false): Promise<boolean> {
    const online = await isDeviceOnline();
    if (!online) return false;

    const [localItems, rawStoredVersions, serverVersionsRes] =
      await Promise.all([
        localDb.getAllContent({ is_mvp: true }),
        localDb.getMeta(META_KEYS.MODULE_VERSIONS),
        api.get<ContentVersionDTO[]>('/content/versions'),
      ]);

    const storedVersions: Record<string, number> = rawStoredVersions
      ? JSON.parse(rawStoredVersions)
      : {};

    const hasNewVersion = serverVersionsRes.data.some(
      (v) => (storedVersions[v.module_type] ?? 0) < v.version
    );

    if (!force && localItems.length > 0 && !hasNewVersion) {
      return false;
    }

    const { data: items } = await api.get<ContentItem[]>('/content/items', {
      params: { is_mvp: true },
    });
    await localDb.upsertContentItems(items);

    const nextVersions: Record<string, number> = {};
    serverVersionsRes.data.forEach((v) => {
      nextVersions[v.module_type] = v.version;
    });
    await localDb.setMeta(
      META_KEYS.MODULE_VERSIONS,
      JSON.stringify(nextVersions)
    );
    return true;
  },

  async enqueueAction(
    entityType: 'favorite' | 'progress',
    entityId: string,
    operation: 'upsert' | 'delete',
    payload: Record<string, unknown>
  ): Promise<void> {
    await localDb.enqueueSync({
      id: makeId(entityType),
      entity_type: entityType,
      entity_id: entityId,
      operation,
      payload: JSON.stringify(payload),
      created_at: new Date().toISOString(),
      retry_count: 0,
      last_error: null,
    });
  },

  async flushSyncQueue(): Promise<{
    syncedAt: string | null;
    pendingCount: number;
  }> {
    const online = await isDeviceOnline();
    const queue = await localDb.getPendingSyncQueue();
    if (!online) {
      return { syncedAt: null, pendingCount: queue.length };
    }

    const favMap = new Map<
      string,
      { content_item_id: string; is_deleted: boolean; updated_at: string }
    >();
    const progMap = new Map<
      string,
      {
        content_item_id: string;
        last_result: Record<string, unknown> | null;
        accessed_at: string;
        updated_at: string;
      }
    >();

    for (const q of queue) {
      const parsed = JSON.parse(q.payload);
      if (q.entity_type === 'favorite') {
        const prev = favMap.get(q.entity_id);
        if (!prev || parsed.updated_at >= prev.updated_at) {
          favMap.set(q.entity_id, {
            content_item_id: q.entity_id,
            is_deleted: Boolean(parsed.is_deleted),
            updated_at: parsed.updated_at,
          });
        }
      } else if (q.entity_type === 'progress') {
        const prev = progMap.get(q.entity_id);
        if (!prev || parsed.updated_at >= prev.updated_at) {
          progMap.set(q.entity_id, {
            content_item_id: q.entity_id,
            last_result: parsed.last_result ?? null,
            accessed_at: parsed.accessed_at,
            updated_at: parsed.updated_at,
          });
        }
      }
    }

    const lastSyncedAt = await localDb.getMeta(META_KEYS.LAST_SYNCED_AT);
    const { data } = await api.post<SyncResponseDTO>('/sync', {
      favorites: Array.from(favMap.values()),
      progress: Array.from(progMap.values()),
      last_synced_at: lastSyncedAt,
    });

    for (const fav of data.favorites) {
      await localDb.upsertFavoriteLWW(fav);
    }
    for (const prog of data.progress) {
      await localDb.upsertProgressLWW(prog);
    }

    if (queue.length > 0) {
      await localDb.removeSyncQueueItems(queue.map((q) => q.id));
    }
    await localDb.setMeta(META_KEYS.LAST_SYNCED_AT, data.server_time);

    return { syncedAt: data.server_time, pendingCount: 0 };
  },

  async syncAll(forceContent = false): Promise<{
    syncedAt: string | null;
    pendingCount: number;
    online: boolean;
  }> {
    const online = await isDeviceOnline();
    if (!online) {
      const pending = await localDb.getPendingSyncQueue();
      return {
        syncedAt: await localDb.getMeta(META_KEYS.LAST_SYNCED_AT),
        pendingCount: pending.length,
        online: false,
      };
    }

    await this.downloadInitialContent(forceContent);
    const { syncedAt, pendingCount } = await this.flushSyncQueue();
    return { syncedAt, pendingCount, online: true };
  },

  async getLastSyncedAt(): Promise<string | null> {
    return localDb.getMeta(META_KEYS.LAST_SYNCED_AT);
  },

  async getPendingCount(): Promise<number> {
    const queue = await localDb.getPendingSyncQueue();
    return queue.length;
  },
};
