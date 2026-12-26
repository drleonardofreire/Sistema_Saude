# Checklist de QA, Contraste e Teste Manual no Plantão — Jaleco Digital

## 1. Revisão de Contraste e Legibilidade (WCAG AA)

| Componente / Elemento | Primeiro Plano | Fundo | Resultado |
| :--- | :--- | :--- | :--- |
| **Botão Primário (`PrimaryButton`)** | `#0B3D2E` (negrito) | `#22C55E` | Aprovado ($\ge 4{,}5:1$) |
| **Selo de Alerta Âmbar (`AlertBadge`) — Claro** | `#78350F` | `#F59E0B` suave (`18%`) sobre `#FFFFFF` / `#F4F8F5` | Aprovado (ajustado na Etapa 10 para texto escuro legível) |
| **Selo de Alerta Âmbar (`AlertBadge`) — Escuro** | `#FDE68A` | `#F59E0B` suave (`22%`) sobre `#0E2920` | Aprovado ($\ge 4{,}5:1$) |
| **Cabeçalho Curvo (`CurvedHeader`)** | `#FFFFFF` | `#0E7A5F` | Aprovado ($\ge 4{,}5:1$) |
| **Texto Secundário / Rótulos** | `#5B6B62` (claro) / `#94B3A4` (escuro) | `#FFFFFF` / `#0E2920` | Legível em cards e subtítulos |
| **Campos Numéricos com Unidade (`NumericInput`)** | `flex: 1, minWidth: 0` no `TextInput` | Unidade fixa à direita (`mmHg`, `mEq/L`, `%`) | Evita corte ou quebra de linha em telas pequenas |

---

## 2. Roteiro Rápido de Teste Manual no Plantão

### Cenário A — Com Internet (Primeira Carga)
1. Abrir o app, aceitar o **Termo Clínico** e realizar **Login** (ou **Criar Conta**).
2. Confirmar que a Home carrega as calculadoras e escalas e que `GET /content/versions` baixa o conteúdo para o SQLite local.
3. Abrir **Gasometria Arterial**, testar valores normais e alterados (e tentar `pH = 12` para confirmar o bloqueio fisiológico em vermelho `#DC2626`).
4. Favoritar uma calculadora e verificar atualização imediata na aba **Favoritos**.

### Cenário B — Em Modo Avião (UTI / Subsolo sem sinal)
1. Ativar o **Modo Avião** no aparelho.
2. Confirmar o banner discreto na Home/Perfil: *"Modo offline — usando dados salvos"*.
3. Abrir **Calculadoras** e **Escalas** (Glasgow, MRC, Borg) e calcular — todas devem responder instantaneamente via SQLite local.
4. Marcar/desmarcar um favorito e concluir uma escala; confirmar na aba **Perfil** que há alterações pendentes na `sync_queue`.

### Cenário C — Alternando de Sinal (Reconexão)
1. Desativar o **Modo Avião** (retornar ao Wi-Fi/4G).
2. Confirmar que o `NetInfo` dispara a sincronização automática (ou tocar em **"Sincronizar agora"** na aba **Perfil**).
3. Validar que o banner atualiza para *"Sincronizado às HH:MM"* e que os favoritos/progresso permanecem consistentes após reabrir o app.
