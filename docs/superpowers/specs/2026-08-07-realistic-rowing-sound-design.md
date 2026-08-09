# Spec: Engine de Som de Remar Físico e Realista (Web Audio API 100% Local)

## Visão Geral
Refatoração completa do som de remada em `src/engine/AudioSynthesizer.js` para substituir os osciladores sintetizados artificiais ("bips" senoidais/triangulares) por um modelo físico acústico de 4 camadas baseado na Web Audio API nativa do navegador.

O sistema opera 100% offline, localmente, sem depender de conexões à internet ou APIs pagas, otimizado para alto desempenho no tablet Samsung Galaxy Tab A7 Lite.

## Componentes da Remada Física

### 1. Entalhe e Impacto na Água (Plunge & Sub-Punch)
- **Filtro / Nó:** BufferSource com ruído marrom + Oscilador Sine de transição rápida (110Hz -> 35Hz).
- **Efeito:** Impacto grave e cavidade de ar criada pela lâmina entrando na água.

### 2. Arrasto da Água (Water Displacement Swish)
- **Filtro / Nó:** BiquadFilter (lowpass 250Hz -> 650Hz -> 200Hz) sobre ruído rosa.
- **Efeito:** O som da massa de água marinha sendo empurrada para trás pela remada.

### 3. Rangido da Toleteira de Madeira (Wood-Lock Friction)
- **Filtro / Nó:** BiquadFilter (bandpass ~600Hz, Q=4.0) com ruído e modulação tremolo em 35Hz.
- **Efeito:** Ruído seco de atrito orgânico ("chrrrk") de madeira contra madeira/metal, sem apitos eletrônicos.

### 4. Elevação e Pingos d'Água (Lift & Liquid Drops)
- **Filtro / Nó:** Multi-burst de 3 micro-osciladores senoidais amortecidos (1200Hz, 1750Hz, 2200Hz) com envelope exponencial rápido (~20ms) e atrasos aleatórios de 350ms a 500ms.
- **Efeito:** Pingos de água escorrendo da pá do remo de volta ao mar ao final da braçada.

## Desempenho e Compatibilidade
- Execução local no thread de áudio do Web Audio API (`window.AudioContext`).
- Consumo mínimo de memória e CPU.
- Compatibilidade 100% garantida com o navegador Chrome em Android / Tab A7 Lite.
