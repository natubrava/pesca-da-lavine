# Especificação de Design: Sons Ultra Realistas e Modos de Propulsão (Chave de Ignição & Modo Remo)

## Visão Geral
Esta especificação descreve a implementação de um novo sistema visual e auditivo de propulsão para o jogo de barco. Ele introduz dois modos distintos de navegação (**Motor a Combustão** e **Navegação a Remo**), controles de UI com uma chave física de ignição e um botão de remo estilizado, e um sintetizador de áudio ultra realista via Web Audio API ajustado para proporcionar conforto acústico sem fadiga sonora.

---

## Requisitos do Usuário & Ajustes Especiais
1. **Chave de Ignição para o Motor**: Botão estilo interruptor com animação de rotação da chave (0° para 45°) e LED indicador de ignição.
2. **Modo Remo**: Botão visual com remo de madeira. Ao ser acionado (tecla `R` ou clique no botão), desativa o motor e passa a utilizar propulsão por remadas com som característico de lâmina na água e rangido de madeira.
3. **Som Realista e Suave de Motor**: O som do motor deve ser extremamente fiel ao ronco marinho/diesel, porém ajustado com filtros passa-baixa e ganho controlado para não ser estridente ou incômodo durante partidas longas.
4. **Sem Arquivos Externos Quebrados**: Implementado via Web Audio API procedural, garantindo 100% de disponibilidade offline, latência zero e ajuste dinâmico com a velocidade do barco.
5. **Preservação do Jogo**: Nenhuma funcionalidade existente (âncora, peixes, colisão, boias, HUD) deve ser quebrada.

---

## Arquitetura e Componentes

### 1. `AudioSynthesizer.js` (Sintetizador Avançado)
- **Partida do Motor (`playIgnition`)**:
  - Som mecânico de encaixe/giro da chave (`click/clack`).
  - Motor de arranque com oscilador `sawtooth` e rampa de freqüência (starter crank: 60Hz -> 180Hz).
- **Ronco do Motor Diesel (`startEngine`, `setEngineSpeed`, `stopEngine`)**:
  - Filtro passa-baixa suave (`lowpass` em ~220Hz - 320Hz) que elimina agudos ásperos e foca em sub-graves quentes (45Hz + harmônicos suaves).
  - LFO suave de pulsação marinha (6 a 10 Hz) para simular o giro do hélice na água.
  - Mistura sutil de ruído branco filtrado para o spray de água do borrifo da proa.
- **Modo Remo (`playRowStroke`, `updateRowingAudio`)**:
  - Ciclo tritonal de remada:
    1. *Entrada*: Borrifo suave da pá de madeira entrando na água (ruído rosa com passa-faixa em 600Hz).
    2. *Tração/Empuxo*: Rangido característico de madeira/tolete (`creak`) e deslocamento da água.
    3. *Saída*: Gotejamento leve de água saindo da lâmina.

### 2. `Navigation.js` (Física & Modos de Navegação)
- **Modos de Propulsão**:
  - `PROPULSION_MODE.OFF` (Deriva / Parado)
  - `PROPULSION_MODE.ENGINE` (Motor Ligado - velocidade máx. 16, aceleração 2.8)
  - `PROPULSION_MODE.ROWING` (Remo Ativo - velocidade máx. 6.5, aceleração ritmada por remadas)
- **Ajuste de Teclas**:
  - `E` / `Enter`: Alterna motor (Chave de ignição).
  - `R`: Alterna modo remo.
  - `W` / `Up`: Acelera motor ou força a remada no modo remo.

### 3. `HUD.js` & `index.html` / `styles.css`
- **Botão Chave de Ignição**:
  - Cilindro metálico com chave de ignição e chave metálica que gira visualmente + LED verde/vermelho.
- **Botão Modo Remo**:
  - Ícone em relevo com remos de madeira cruzados e acabamento náutico em couro/madeira.
- **Feedback Visual de Ativação**:
  - Transição suave CSS com brilho e borda ativa.

---

## Verificação e Testes
- Testar alternância entre desligado, motor e remo.
- Verificar volume e resposta de freqüência do motor para assegurar audição agradável.
- Validar se o som do remo responde ao movimento do barco.
- Confirmar teclas de atalho no teclado (`E`, `R`, `W`, `S`, `Espaço`).
