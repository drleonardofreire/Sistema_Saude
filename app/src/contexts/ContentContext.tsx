import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ContentItem,
  FavoriteRecord,
  ProgressRecord,
  contentService,
} from '../services/contentService';
import { useAuth } from './AuthContext';

interface LatestProgress {
  item: ContentItem;
  progress: ProgressRecord;
}

interface ContentContextValue {
  items: ContentItem[];
  favorites: FavoriteRecord[];
  progress: ProgressRecord[];
  latestProgress: LatestProgress | null;
  isLoading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  isFavorite: (contentItemId: string) => boolean;
  toggleFavorite: (contentItemId: string) => Promise<void>;
  recordProgress: (
    contentItemId: string,
    lastResult: Record<string, unknown> | null
  ) => Promise<void>;
}

const ContentContext = createContext<ContentContextValue | undefined>(
  undefined
);

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setFavorites([]);
      setProgress([]);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [loadedItems, loadedFavorites, loadedProgress] = await Promise.all([
        contentService.getContentItems({ is_mvp: true }),
        contentService.getFavorites(false),
        contentService.getProgress(),
      ]);
      setItems(loadedItems);
      setFavorites(loadedFavorites);
      setProgress(loadedProgress);
    } catch {
      setError('Não foi possível carregar os conteúdos clínicos.');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const favoriteIds = useMemo(
    () =>
      new Set(
        favorites.filter((f) => !f.is_deleted).map((f) => f.content_item_id)
      ),
    [favorites]
  );

  const isFavorite = useCallback(
    (contentItemId: string) => favoriteIds.has(contentItemId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (contentItemId: string) => {
      const currentlyFavorite = favoriteIds.has(contentItemId);
      const nextDeleted = currentlyFavorite;
      const now = new Date().toISOString();

      // Atualização otimista para resposta imediata na UI
      setFavorites((prev) => {
        const idx = prev.findIndex((f) => f.content_item_id === contentItemId);
        if (idx === -1) {
          return [
            {
              id: `temp-${contentItemId}`,
              user_id: 'me',
              content_item_id: contentItemId,
              is_deleted: nextDeleted,
              updated_at: now,
            },
            ...prev,
          ];
        }
        const clone = [...prev];
        clone[idx] = { ...clone[idx], is_deleted: nextDeleted, updated_at: now };
        return clone;
      });

      try {
        const saved = await contentService.toggleFavorite(
          contentItemId,
          nextDeleted
        );
        setFavorites((prev) => {
          const filtered = prev.filter(
            (f) => f.content_item_id !== contentItemId
          );
          return saved.is_deleted ? filtered : [saved, ...filtered];
        });
      } catch {
        // Reverte recarregando do servidor em caso de erro
        await refreshAll();
      }
    },
    [favoriteIds, refreshAll]
  );

  const recordProgress = useCallback(
    async (
      contentItemId: string,
      lastResult: Record<string, unknown> | null
    ) => {
      const now = new Date().toISOString();
      setProgress((prev) => {
        const without = prev.filter((p) => p.content_item_id !== contentItemId);
        return [
          {
            id: `temp-${contentItemId}`,
            user_id: 'me',
            content_item_id: contentItemId,
            last_result: lastResult,
            accessed_at: now,
            updated_at: now,
          },
          ...without,
        ];
      });

      try {
        const saved = await contentService.saveProgress(
          contentItemId,
          lastResult
        );
        setProgress((prev) => {
          const without = prev.filter(
            (p) => p.content_item_id !== contentItemId
          );
          return [saved, ...without];
        });
      } catch {
        // Mantém otimista localmente até próxima sincronização
      }
    },
    []
  );

  const latestProgress = useMemo<LatestProgress | null>(() => {
    if (progress.length === 0 || items.length === 0) return null;
    for (const p of progress) {
      const matched = items.find((i) => i.id === p.content_item_id);
      if (matched) {
        return { item: matched, progress: p };
      }
    }
    return null;
  }, [progress, items]);

  const value = useMemo<ContentContextValue>(
    () => ({
      items,
      favorites: favorites.filter((f) => !f.is_deleted),
      progress,
      latestProgress,
      isLoading,
      error,
      refreshAll,
      isFavorite,
      toggleFavorite,
      recordProgress,
    }),
    [
      items,
      favorites,
      progress,
      latestProgress,
      isLoading,
      error,
      refreshAll,
      isFavorite,
      toggleFavorite,
      recordProgress,
    ]
  );

  return (
    <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
  );
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useContent deve ser usado dentro de ContentProvider');
  }
  return ctx;
}
