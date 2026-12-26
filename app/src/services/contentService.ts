import { api } from './api';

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
    const { data } = await api.get<ContentItem[]>('/content/items', {
      params,
    });
    return data;
  },

  async getContentBySlug(slug: string): Promise<ContentItem> {
    const { data } = await api.get<ContentItem>(`/content/items/${slug}`);
    return data;
  },

  async getFavorites(includeDeleted = false): Promise<FavoriteRecord[]> {
    const { data } = await api.get<FavoriteRecord[]>('/user-data/favorites', {
      params: { include_deleted: includeDeleted },
    });
    return data;
  },

  async toggleFavorite(
    contentItemId: string,
    isDeleted: boolean
  ): Promise<FavoriteRecord> {
    const { data } = await api.put<FavoriteRecord>(
      `/user-data/favorites/${contentItemId}`,
      {
        is_deleted: isDeleted,
        updated_at: new Date().toISOString(),
      }
    );
    return data;
  },

  async getProgress(): Promise<ProgressRecord[]> {
    const { data } = await api.get<ProgressRecord[]>('/user-data/progress');
    return data;
  },

  async saveProgress(
    contentItemId: string,
    lastResult: Record<string, unknown> | null
  ): Promise<ProgressRecord> {
    const now = new Date().toISOString();
    const { data } = await api.put<ProgressRecord>(
      `/user-data/progress/${contentItemId}`,
      {
        last_result: lastResult,
        accessed_at: now,
        updated_at: now,
      }
    );
    return data;
  },
};
