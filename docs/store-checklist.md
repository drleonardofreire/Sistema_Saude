# Checklist de Publicação nas Lojas — Jaleco Digital

Lista de materiais e conformidades exigidos antes de submeter para **Google Play Console** e **App Store Connect (TestFlight / Produção)**.

---

## 1. Identidade e Ativos Visuais

- [ ] **Ícone do App (`1024x1024` px):** PNG sem transparência (exigência da Apple), fundo `#0E7A5F` ou `#FFFFFF`, salvo em `app/assets/icon.png` e referenciado em `app.json`.
- [ ] **Ícone Adaptativo Android (`adaptive-icon.png`):** Foreground `1024x1024` com margem segura e `backgroundColor: "#0E7A5F"`.
- [ ] **Splash Screen:** Fundo `#0E7A5F` com logotipo centralizado (`app/assets/splash-icon.png`).
- [ ] **Capturas de Tela (Screenshots):**
  - **Android (Telefone):** mínimo 2 a 8 telas (1080x1920 ou 1080x2400).
  - **iOS (iPhone 6.7" e 6.5"):** mínimo 3 telas em português (Home, Gasometria Arterial com resultado, Escala de Glasgow/MRC, Modo Escuro).
  - **Gráfico de Recurso Google Play:** `1024x500` px.

---

## 2. Textos e Metadados

- [ ] **Nome do App:** Jaleco Digital
- [ ] **Subtítulo / Descrição Curta (até 80 caracteres):**
  > *Calculadoras e escalas offline para Fisioterapia Hospitalar e UTI.*
- [ ] **Descrição Longa:** Destacar funcionamento 100% offline-first (SQLite), calculadoras clínicas (Gasometria Arterial, Peso Predito ARDSNet, Índice de Tobin) e escalas hospitalares (Glasgow, MRC, Borg CR10), com referências bibliográficas.
- [ ] **Palavras-chave / Categoria:** Medicina / Saúde e Fitness / Educação.

---

## 3. Privacidade, LGPD e Conformidade Clínica

- [ ] **Link público da Política de Privacidade (LGPD):** URL HTTPS acessível sem login detalhando coleta de nome, e-mail, perfil profissional, armazenamento local e direito de exclusão.
- [ ] **Exclusão de Conta dentro do App (obrigatório Apple e Google Play):** Já implementada na aba **Perfil → Excluir conta (LGPD)** chamando `DELETE /api/v1/users/me`.
- [ ] **Declaração de Uso Clínico / Saúde (App Review):**
  - Informar nas notas de revisão e na descrição que o **Jaleco Digital** é uma **ferramenta de apoio educacional e consulta rápida** para estudantes e profissionais de Fisioterapia, com referências bibliográficas explícitas e **Termo de Responsabilidade Clínica** obrigatório no primeiro acesso — não realizando diagnóstico médico automatizado nem substituindo avaliação profissional.
- [ ] **Classificação Etária:** Livre / 12+ (conteúdo educacional de saúde, sem violência ou dados sensíveis públicos).
- [ ] **Conta de Teste para Revisores:** Criar um e-mail/senha de demonstração (ex.: `revisor@jalecodigital.com.br`) e informar nas notas da Apple App Review e Google Play.
