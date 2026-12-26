# Schema SQLite Local e Sincronização Offline-First

O aplicativo **Jaleco Digital** utiliza **SQLite** no dispositivo (via `expo-sqlite`) para garantir funcionamento 100% offline em hospitais e UTIs. A leitura das telas é sempre **local-first**, e as mutações do usuário são enviadas em segundo plano quando há conectividade.

---

## 1. Tabelas Locais (SQLite)

### `local_content`
Espelho local da tabela `content_items` do PostgreSQL, populado via download inicial e atualizações incrementais controladas por `content_versions`.

```sql
CREATE TABLE IF NOT EXISTS local_content (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,              -- 'calculator' | 'scale' | 'pop' | 'exam'
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT,
    payload TEXT NOT NULL,           -- JSON serializado (campos, opções, fórmulas)
    clinical_reference TEXT,
    version INTEGER NOT NULL DEFAULT 1,
    is_mvp INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL         -- ISO-8601 em UTC (ex: '2026-12-25T22:30:00Z')
);

CREATE INDEX IF NOT EXISTS idx_local_content_type ON local_content(type);
CREATE INDEX IF NOT EXISTS idx_local_content_category ON local_content(category);
```

### `local_favorites`
Espelho local da tabela `favorites`. Usa `is_deleted` (*soft delete*) para permitir que remoções feitas offline sejam propagadas corretamente ao servidor sem perder o histórico de conflito.

```sql
CREATE TABLE IF NOT EXISTS local_favorites (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    content_item_id TEXT NOT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0, -- 0 = ativo, 1 = removido (soft delete)
    updated_at TEXT NOT NULL,              -- ISO-8601 em UTC
    UNIQUE (user_id, content_item_id)
);

CREATE INDEX IF NOT EXISTS idx_local_favorites_user ON local_favorites(user_id);
```

### `local_progress`
Espelho local da tabela `user_progress`, armazenando os itens acessados recentemente e o último resultado calculado para o card **"Continue de onde parou"**.

```sql
CREATE TABLE IF NOT EXISTS local_progress (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    content_item_id TEXT NOT NULL,
    last_result TEXT,                -- JSON serializado (nullable)
    accessed_at TEXT NOT NULL,       -- ISO-8601 em UTC
    updated_at TEXT NOT NULL,        -- ISO-8601 em UTC
    UNIQUE (user_id, content_item_id)
);

CREATE INDEX IF NOT EXISTS idx_local_progress_user_accessed
    ON local_progress(user_id, accessed_at DESC);
```

### `sync_queue`
Fila persistente de operações pendentes realizadas offline, processada em ordem cronológica assim que o aparelho recupera conexão com a API.

```sql
CREATE TABLE IF NOT EXISTS sync_queue (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL,       -- 'favorite' | 'progress'
    entity_id TEXT NOT NULL,         -- ID do registro local afetado
    operation TEXT NOT NULL,         -- 'upsert' | 'delete'
    payload TEXT NOT NULL,           -- JSON com os dados + updated_at em UTC
    created_at TEXT NOT NULL,        -- ISO-8601 em UTC
    retry_count INTEGER NOT NULL DEFAULT 0,
    last_error TEXT
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_created_at ON sync_queue(created_at ASC);
```

---

## 2. Regra de Sincronização (`last-write-wins`)

1. **Timestamps em UTC:** Toda criação, alteração ou remoção lógica grava `updated_at` em UTC no formato ISO-8601.
2. **Escrita Offline:**
   - Ao favoritar/desfavoritar ou concluir uma calculadora/escala, o app atualiza imediatamente `local_favorites` ou `local_progress` e enfileira um evento na `sync_queue`.
   - Ao desfavoritar offline, o registro **não é apagado fisicamente** do SQLite: ele recebe `is_deleted = 1` e novo `updated_at`.
3. **Envio (Push) ao Reconectar:**
   - O cliente envia o lote da `sync_queue` para a API FastAPI.
   - No servidor (PostgreSQL), para cada registro `(user_id, content_item_id)`, compara-se o `updated_at` recebido com o `updated_at` já persistido:
     - Se `incoming.updated_at >= server.updated_at`, o registro do servidor é atualizado (incluindo `is_deleted`).
     - Se `incoming.updated_at < server.updated_at`, prevalece o registro mais recente do servidor (regra *last-write-wins*).
4. **Atualização de Conteúdo (Pull):**
   - O app consulta versões por `module_type` (`content_versions`) e baixa apenas os registros de `content_items` com `version` ou `updated_at` superiores ao cache local em `local_content`.
