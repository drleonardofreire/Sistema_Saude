# Deploy do Back-end — Jaleco Digital

Guia de implantação da API FastAPI + PostgreSQL usando o [Dockerfile](file:///c:/Users/Leonardo/Desktop/Sistema_Saude/backend/Dockerfile) (compatível com **Render**, **Railway**, **Fly.io** ou **VPS** com Docker).

---

## 1. Variáveis de Ambiente Obrigatórias em Produção

Configure no painel da plataforma (nunca versione segredos no Git):

```env
ENVIRONMENT=production
DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@HOST:5432/jaleco_digital
JWT_SECRET_KEY=<chave-aleatoria-forte-min-32-bytes>
GOOGLE_CLIENT_ID=<seu-client-id-google-oauth>
ALLOWED_ORIGINS=https://app.jalecodigital.com.br
SENTRY_DSN=<sua-dsn-sentry-opcional>
ENABLE_DOCS=false
```

> **Dica:** Para gerar uma `JWT_SECRET_KEY` forte no PowerShell:
> `python -c "import secrets; print(secrets.token_urlsafe(48))"`

---

## 2. Build e Inicialização via Docker

O `Dockerfile` executa com usuário não-root (`appuser`) e escuta automaticamente em `0.0.0.0:$PORT`:

- **Root Directory (Render/Railway):** `backend`
- **Dockerfile Path:** `backend/Dockerfile`
- **Health Check Path:** `/api/v1/health`

---

## 3. Migrations e Seed em Produção

Após o primeiro deploy (ou a cada nova migration), execute no shell do serviço ou localmente apontando para o banco de produção:

```powershell
# Aplicar todas as migrations no PostgreSQL gerenciado
alembic upgrade head

# Popular/atualizar o catálogo clínico do MVP (idempotente)
python -m app.db.seed_content
```

---

## 4. Checklist de Segurança, HTTPS e Backup Diário

- [ ] **HTTPS obrigatório:** Ativar TLS/SSL automático na plataforma (Render/Railway/Nginx+Certbot) e usar `https://` em `EXPO_PUBLIC_API_URL`.
- [ ] **CORS restrito:** Confirmar `ENVIRONMENT=production` e `ALLOWED_ORIGINS` contendo apenas o domínio oficial do app Web.
- [ ] **Swagger:** Definir `ENABLE_DOCS=false` se desejar ocultar `/docs` e `/openapi.json` em produção.
- [ ] **Backup diário automático:** Habilitar snapshots diários automatizados no PostgreSQL gerenciado (retenção mínima de 7 a 30 dias) e testar restauração periódica.
- [ ] **Monitoramento:** Validar recebimento de eventos no Sentry (`SENTRY_DSN`) e alertas de indisponibilidade em `/api/v1/health`.
