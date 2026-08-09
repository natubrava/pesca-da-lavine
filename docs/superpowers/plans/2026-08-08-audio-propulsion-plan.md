# Plan de Implementação: Sons Ultra Realistas e Modos de Propulsão (Chave de Ignição & Modo Remo)

> **For agentic workers:** REQUIRED: Use superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar botões de Chave de Ignição e Remo, modos de propulsão (Motor vs Remo) e síntese de áudio ultra realista em alta fidelidade com volume e filtros adequados para audição contínua agradável.

**Architecture:** Atualizar `AudioSynthesizer.js` com síntese rica em áudio Web Audio API (partida a chave, motor diesel suave, remo aquático ritmado, marulho do casco na água), atualizar `Navigation.js` para gerenciar modos de propulsão e físicas relativas, e estilizar novos botões na UI (`index.html`, `HUD.js`, `styles.css`).

**Tech Stack:** JavaScript (ES Modules), Web Audio API, Vanilla HTML5/CSS3, Three.js (no canvas existente).

---

## Chunk 1: Atualização do Sintetizador de Áudio e Sons Realistas

### Task 1: Atualizar `AudioSynthesizer.js` para sons ultra realistas e confortáveis

**Files:**
- Modify: `src/engine/AudioSynthesizer.js`

- [ ] **Step 1: Adicionar geradores de partida de chave, ronco diesel suave, sons de remada e marulho da água**
  - Implementar `playIgnitionKey()` com sons mecânicos de giro da chave e motor de arranque.
  - Ajustar `startEngine()` e `setEngineSpeed()` com filtro passa-baixa suave (220Hz-300Hz), oscilador sub-grave (45Hz) e LFO para ronco diesel realista e agradável aos ouvidos.
  - Implementar `playRowStroke()` com ciclo trifásico de som de remada (lâmina entra na água, tração da madeira e gotejamento).
  - Implementar `setWaterWashSpeed(speedRatio)` para som de marulho de água cortada pelo casco.

- [ ] **Step 2: Verificar sintaxe e métodos exportados em `AudioSynthesizer.js`**
  - Garantir que todos os métodos necessários (`startEngine`, `stopEngine`, `setEngineSpeed`, `playRowStroke`, `setWaterWashSpeed`) funcionem sem causar erros no console.

---

## Chunk 2: Lógica de Propulsão e Navegação

### Task 2: Atualizar `Navigation.js` com Modos de Propulsão (Motor vs Remo)

**Files:**
- Modify: `src/engine/Navigation.js`

- [ ] **Step 1: Adicionar estado de propulsão (`PROPULSION_MODE`) e controle por Teclas (`E` e `R`)**
  - Definir estados: `OFF`, `ENGINE`, `ROWING`.
  - Método `toggleEngine()`: Alterna entre `ENGINE` e `OFF` (ou de `ROWING` para `ENGINE`).
  - Método `toggleRowing()`: Alterna entre `ROWING` e `OFF` (ou de `ENGINE` para `ROWING`).
  - Atualizar a função `update(delta)` para aplicar aceleração e velocidade máxima adequadas a cada modo (Motor = 16 max, Remo = 6.5 max).
  - Disparar `audio.playRowStroke()` ritmadamente conforme a velocidade no modo remo.
  - Atualizar `audio.setWaterWashSpeed()` e `audio.setEngineSpeed()`.

---

## Chunk 3: Interface do Usuário (HUD, HTML e CSS)

### Task 3: Atualizar HTML e Estilos CSS para Chave de Ignição e Botão Remo

**Files:**
- Modify: `index.html`
- Modify: `src/styles.css`
- Modify: `src/ui/HUD.js`
- Modify: `src/main.js`

- [ ] **Step 1: Adicionar novos botões no `index.html`**
  - Substituir o botão antigo `#btn-ignition` por um painel de ignição a chave com LED indicador de status.
  - Adicionar o novo botão `#btn-rowing` estilizado com ícone de remo de madeira.
  - Atualizar as dicas de atalho para teclado (com teclas `[E]` Motor e `[R]` Remo).

- [ ] **Step 2: Estilizar os botões com CSS3 premium em `src/styles.css`**
  - Criar estilos para o cilindro da chave metálica com animação de rotação `transform: rotate(45deg)`.
  - Estilizar o LED verde neon para ligado e vermelho para desligado.
  - Estilizar o botão do remo com bordas em couro e madeira e efeito hover/active.

- [ ] **Step 3: Conectar eventos no `HUD.js` e em `src/main.js`**
  - Registrar handlers de evento para o botão de chave de ignição e para o botão de remo.
  - Garantir atualização da interface conforme o modo ativo.

---

## Chunk 4: Verificação Final e Testes de Integração

### Task 4: Validar funcionamento no jogo

- [ ] **Step 1: Testar partida por chave, modo remo e áudio**
  - Testar a alternância entre motor desligado, motor ligado e modo remo.
  - Confirmar se o som do motor está rico, realista e super confortável ao ouvir.
  - Confirmar se o som do remo responde à aceleração.
  - Testar no navegador se não há erros no console.
