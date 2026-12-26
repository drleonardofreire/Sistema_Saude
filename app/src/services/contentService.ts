import { localDb } from '../db/localDb';
import { api } from './api';
import { isDeviceOnline, syncService } from './syncService';

export type ContentType = 'calculator' | 'scale' | 'pop' | 'exam';

export interface ContentItem {
  id: string;
  slug: string;
  type: ContentType;
  category: string;
  title: string;
  subtitle: string | null;
  payload: Record<string, any>;
  clinical_reference: string | null;
  version: number;
  is_mvp: boolean;
  is_active: boolean;
  updated_at: string;
}

export interface FavoriteRecord {
  id: string;
  user_id: string;
  content_item_id: string;
  is_deleted: boolean;
  updated_at: string;
}

export interface ProgressRecord {
  id: string;
  user_id: string;
  content_item_id: string;
  last_result: Record<string, unknown> | null;
  accessed_at: string;
  updated_at: string;
}

export const contentService = {
  async getContentItems(params?: {
    type?: ContentType;
    category?: string;
    is_mvp?: boolean;
  }): Promise<ContentItem[]> {
    await localDb.init();
    const cached = await localDb.getAllContent(params);
    if (cached.length > 0) {
      return cached;
    }

    const online = await isDeviceOnline();
    if (!online) {
      return [];
    }

    await syncService.downloadInitialContent(true);
    return localDb.getAllContent(params);
  },

  async getContentBySlug(slug: string): Promise<ContentItem> {
    await localDb.init();
    const localItem = await localDb.getContentBySlug(slug);
    if (localItem) {
      return localItem;
    }

    const { data } = await api.get<ContentItem>(`/content/items/${slug}`);
    await localDb.upsertContentItems([data]);
    return data;
  },

  async getFavorites(includeDeleted = false): Promise<FavoriteRecord[]> {
    await localDb.init();
    return localDb.getFavorites(includeDeleted);
  },

  async toggleFavorite(
    contentItemId: string,
    isDeleted: boolean,
    userId = 'me'
  ): Promise<FavoriteRecord> {
    await localDb.init();
    const now = new Date().toISOString();
    const record: FavoriteRecord = {
      id: `local-fav-${contentItemId}`,
      user_id: userId,
      content_item_id: contentItemId,
      is_deleted: isDeleted,
      updated_at: now,
    };

    await localDb.upsertFavoriteLWW(record);
    await syncService.enqueueAction(
      'favorite',
      contentItemId,
      isDeleted ? 'delete' : 'upsert',
      { is_deleted: isDeleted, updated_at: now }
    );

    if (await isDeviceOnline()) {
      syncService.flushSyncQueue().catch(() => {});
    }

    return record;
  },

  async getProgress(): Promise<ProgressRecord[]> {
    await localDb.init();
    return localDb.getProgress();
  },

  async saveProgress(
    contentItemId: string,
    lastResult: Record<string, unknown> | null,
    userId = 'me'
  ): Promise<ProgressRecord> {
    await localDb.init();
    const now = new Date().toISOString();
    const record: ProgressRecord = {
      id: `local-prog-${contentItemId}`,
      user_id: userId,
      content_item_id: contentItemId,
      last_result: lastResult,
      accessed_at: now,
      updated_at: now,
    };

    await localDb.upsertProgressLWW(record);
    await syncService.enqueueAction('progress', contentItemId, 'upsert', {
      last_result: lastResult,
      accessed_at: now,
      updated_at: now,
    });

    if (await isDeviceOnline()) {
      syncService.flushSyncQueue().catch(() => {});
    }

    return record;
  },
};
