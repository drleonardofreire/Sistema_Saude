import NetInfo from '@react-native-community/netinfo';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { localDb } from '../db/localDb';
import {
  ContentItem,
  FavoriteRecord,
  ProgressRecord,
  contentService,
} from '../services/contentService';
import { syncService } from '../services/syncService';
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
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  pendingSyncCount: number;
  error: string | null;
  refreshAll: () => Promise<void>;
  syncNow: () => Promise<void>;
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
  const { isAuthenticated, user } = useAuth();
  const [items, setItems] = useState<ContentItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const wasOnlineRef = useRef<boolean | null>(null);

  const loadFromLocal = useCallback(async () => {
    const [localItems, localFavs, localProg, syncedAt, pending] =
      await Promise.all([
        contentService.getContentItems({ is_mvp: true }),
        contentService.getFavorites(false),
        contentService.getProgress(),
        syncService.getLastSyncedAt(),
        syncService.getPendingCount(),
      ]);
    setItems(localItems);
    setFavorites(localFavs);
    setProgress(localProg);
    setLastSyncedAt(syncedAt);
    setPendingSyncCount(pending);
  }, []);

  const syncNow = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsSyncing(true);
    try {
      const res = await syncService.syncAll(true);
      setIsOnline(res.online);
      setLastSyncedAt(res.syncedAt);
      setPendingSyncCount(res.pendingCount);
      await loadFromLocal();
    } catch {
      // Mantém dados locais se a API estiver indisponível
    } finally {
      setIsSyncing(false);
    }
  }, [isAuthenticated, loadFromLocal]);

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated) {
      await localDb.clearUserLocalData();
      setItems([]);
      setFavorites([]);
      setProgress([]);
      setLastSyncedAt(null);
      setPendingSyncCount(0);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      // 1. Leitura local-first imediata
      await loadFromLocal();
      // 2. Sincronização em segundo plano (download incremental + flush da fila)
      syncService
        .syncAll(false)
        .then(async (res) => {
          setIsOnline(res.online);
          setLastSyncedAt(res.syncedAt);
          setPendingSyncCount(res.pendingCount);
          await loadFromLocal();
        })
        .catch(() => {});
    } catch {
      setError('Não foi possível carregar os dados locais.');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, loadFromLocal]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = Boolean(
        state.isConnected && state.isInternetReachable !== false
      );
      setIsOnline(online);

      if (online && wasOnlineRef.current === false && isAuthenticated) {
        syncNow();
      }
      wasOnlineRef.current = online;
    });

    return () => unsubscribe();
  }, [isAuthenticated, syncNow]);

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

      await contentService.toggleFavorite(
        contentItemId,
        nextDeleted,
        user?.id ?? 'me'
      );
      await loadFromLocal();
    },
    [favoriteIds, loadFromLocal, user?.id]
  );

  const recordProgress = useCallback(
    async (
      contentItemId: string,
      lastResult: Record<string, unknown> | null
    ) => {
      await contentService.saveProgress(
        contentItemId,
        lastResult,
        user?.id ?? 'me'
      );
      await loadFromLocal();
    },
    [loadFromLocal, user?.id]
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
      isOnline,
      isSyncing,
      lastSyncedAt,
      pendingSyncCount,
      error,
      refreshAll,
      syncNow,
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
      isOnline,
      isSyncing,
      lastSyncedAt,
      pendingSyncCount,
      error,
      refreshAll,
      syncNow,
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
