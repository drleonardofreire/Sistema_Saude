# Arquitetura — Jaleco Digital

## 1. Stack Tecnológica

| Camada | Tecnologia | Observações |
| :--- | :--- | :--- |
| **Front-end** | React Native + TypeScript (Expo) | Código único para Android, iOS e Web |
| **Back-end** | Python + FastAPI | Rotas versionadas (`/api/v1`), `/health` e Swagger (`/docs`) |
| **Banco Principal** | PostgreSQL + SQLAlchemy + Alembic | Persistência central e controle de migrations |
| **Offline-first** | SQLite local | Leitura local-first + fila de sincronização ao reconectar (*last-write-wins*) |
| **Autenticação** | E-mail/Senha + Google OAuth + JWT | Controle de sessão e conformidade LGPD (exclusão de conta) |

---

## 2. As 12 Telas do MVP (v1.0)

1. **Splash / Termo Clínico:** Tela inicial com verificação de sessão local e aceite obrigatório do termo de responsabilidade clínica (apoio à decisão, sem substituir julgamento profissional).
2. **Login:** Autenticação por e-mail/senha e login social via Google OAuth (emissão de JWT).
3. **Cadastro:** Criação de conta com perfil básico (estudante, estagiário, residente ou fisioterapeuta).
4. **Início (Home):** Busca rápida global, atalhos para calculadoras/escalas mais usadas e histórico recente.
5. **Módulos:** Catálogo organizado por especialidades e ferramentas clínicas do MVP.
6. **Favoritos:** Lista de calculadoras e escalas favoritadas, com leitura 100% offline e sincronização em fila.
7. **Perfil:** Dados da conta, status de sincronização offline/online e opção de **Excluir Conta** (LGPD).
8. **Lista de Calculadoras Clínicas:** Índice filtrável das calculadoras disponíveis no MVP.
9. **Calculadora de Ventilação Mecânica:** Parâmetros iniciais, peso predito, volume corrente, *driving pressure* e ajustes protetores.
10. **Calculadora de Gasometria Arterial:** Interpretação de distúrbio ácido-base, compensação esperada e relação $\text{PaO}_2/\text{FiO}_2$.
11. **Calculadora de Índices Preditivos:** Índices de desmame e mecânica respiratória (ex.: IRRS/Tobin, NIF/PImáx).
12. **Escalas Hospitalares:** Listagem e aplicação interativa com cálculo automático de escore nas categorias funcionais, neurológicas e respiratórias.

---

## 3. Design System — Paleta 60/30/10

| Proporção | Papel | Cor | Hex | Uso Principal |
| :--- | :--- | :--- | :--- | :--- |
| **60%** | Base / Fundo | Off-white Esverdeado / Branco | `#F4F8F5` / `#FFFFFF` | Fundos de tela, cards e superfícies de leitura |
| **30%** | Identidade / Estrutura | Verde Principal / Verde Escuro | `#0E7A5F` / `#0B3D2E` | Cabeçalhos, navegação, títulos e destaques institucionais |
| **10%** | Acento / Alerta | Verde Acento / Âmbar | `#22C55E` / `#F59E0B` | Botões primários, barras de progresso (`#22C55E`), alertas clínicos e selos (`#F59E0B`) |
