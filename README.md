# Jaleco Digital

Ferramenta de bolso **offline-first** para estudantes de Fisioterapia, estagiários, residentes e fisioterapeutas hospitalares e de UTI.

## Visão Geral

- **MVP (v1.0):** Splash/Termo Clínico, Autenticação (E-mail/Senha, Google OAuth + JWT), Início (Home), Módulos, Favoritos, Perfil (com exclusão de conta - LGPD), Calculadoras Clínicas (ventilação mecânica, gasometria arterial, índices preditivos) e Escalas Hospitalares (funcionais, neurológicas e respiratórias).
- **Evolução (v1.1 / v2.0):** POPs em mapas mentais, Guias de exames, Banco de questões e Assinaturas.

## Stack Tecnológica

- **Front-end:** React Native + TypeScript com Expo (Android, iOS e Web com base única).
- **Back-end:** Python + FastAPI (rotas versionadas `/api/v1`, `/health`, documentação Swagger).
- **Banco Principal:** PostgreSQL + SQLAlchemy + Alembic (migrations).
- **Offline-first:** SQLite local no dispositivo (leitura local-first + fila local de sincronização ao reconectar, com resolução *last-write-wins*).
- **Design System (60/30/10):** Base `#F4F8F5` / `#FFFFFF`, Verde Principal `#0E7A5F`, Verde Escuro `#0B3D2E`, Acento `#22C55E`, Âmbar `#F59E0B`.

## Estrutura do Repositório

```text
/
├── app/        # Projeto Expo (React Native + TypeScript + SQLite)
├── backend/    # API FastAPI, modelos SQLAlchemy, migrations Alembic e seeds
├── docs/       # Documentação técnica, arquitetura, fluxos e termo clínico
├── .gitignore
└── README.md
```

## Como Rodar (Estrutura Futura)

### 1. Back-end (`/backend`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

Após iniciar, a documentação interativa estará disponível em `http://localhost:8000/docs` e o health check em `http://localhost:8000/health`.

### 2. Front-end (`/app`)

```powershell
cd app
npm install
npx expo start
```

Use as opções do Expo CLI para abrir no Android, iOS ou Web.
