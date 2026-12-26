# Qualidade, Testes e Deploy — Jaleco Digital

## 1. Testes Automatizados

### Back-end (`/backend`)
Cobre health check, registro/JWT, LGPD (`DELETE /api/v1/users/me`), catálogo de conteúdo e resolução de conflito *last-write-wins* (`POST /api/v1/sync`):

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -v
```

### Front-end (`/app`)
Cobre tipagem TypeScript (`tsc --noEmit`), fórmulas clínicas (Gasometria Arterial, Peso Predito/ARDSNet, Índice de Tobin, Escalas) e validação matemática de contraste **WCAG AA (≥ 4,5:1)** para os modos **Claro** e **Escuro**:

```powershell
cd app
npm run typecheck
npm test
```

---

## 2. Monitoramento e Observabilidade

- **Health Check:** `GET /api/v1/health` retorna status operacional, versão e ambiente ativo (para *liveness/readiness probes*).
- **Banco e Migrations:** Sempre executar `alembic upgrade head` antes de iniciar a API em produção, seguido de `python -m app.db.seed_content` (idempotente).

---

## 3. Checklist de Produção e Lojas (Android / iOS / Web)

- [ ] Definir `ENVIRONMENT=production` no servidor e restringir `CORS_ORIGINS`.
- [ ] Gerar `JWT_SECRET_KEY` criptograficamente forte (nunca reutilizar chave de dev).
- [ ] Configurar `GOOGLE_CLIENT_ID` real para habilitar o botão **"Continuar com Google"**.
- [ ] Configurar `EXPO_PUBLIC_API_URL` com domínio HTTPS público no build de produção (`eas build`).
- [ ] Confirmar Termo de Responsabilidade Clínica no primeiro acesso e opção **Excluir conta (LGPD)** funcional na aba Perfil.
