# Plano de Implementação: Som de Remada Realista (Web Audio API)

> **For agentic workers:** REQUIRED: Use superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Substituir o som artificial de remada por um motor acústico físico realista em 4 camadas usando a Web Audio API nativa, 100% offline e sem impacto no desempenho do Tab A7 Lite.

**Architecture:** Refatorar o método `playRowStroke()` em `AudioSynthesizer.js` aplicando síntese de som orgânica: 1) Impacto grave de entrada na água (sub-sine + ruído marrom), 2) Turbulência de deslocamento d'água (ruído rosa com sweep de filtro passa-baixa), 3) Atrito da toleteira de madeira (ruído passa-faixa modulado em amplitude "chrrrk"), e 4) Pingos e respingos (micro-pulsos senoidais amortecidos com dispersão temporal).

**Tech Stack:** JavaScript (ES6 Modules), Web Audio API (`AudioContext`, `BiquadFilterNode`, `GainNode`, `BufferSource`, `OscillatorNode`).

---

### Task 1: Refatorar `playRowStroke` em `AudioSynthesizer.js`

**Files:**
- Modify: `src/engine/AudioSynthesizer.js:209-274`

- [ ] **Step 1: Substituir a função `playRowStroke()` com o novo sintetizador físico em 4 camadas**

Substituir o conteúdo atual de `playRowStroke()` por:
```javascript
  // --- Rowing / Oar Water Stroke Sound (Physical Acoustics Engine) ---
  playRowStroke() {
    this.init();
    const now = this.ctx.currentTime;

    // Debounce de segurança (0.60s para bater com o ritmo da remada)
    if (now - this.lastRowTime < 0.60) return;
    this.lastRowTime = now;

    // CAMADA 1: Entalhe da Pá e Sub-Grave na Água (Plunge & Sub-Punch)
    const plungeSub = this.ctx.createOscillator();
    const plungeGain = this.ctx.createGain();
    plungeSub.type = 'sine';
    plungeSub.frequency.setValueAtTime(110, now);
    plungeSub.frequency.exponentialRampToValueAtTime(36, now + 0.18);

    plungeGain.gain.setValueAtTime(0.001, now);
    plungeGain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    plungeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.20);

    plungeSub.connect(plungeGain);
    plungeGain.connect(this.ctx.destination);
    plungeSub.start(now);
    plungeSub.stop(now + 0.22);

    // CAMADA 2: Arrasto e Turbulência da Água Puxada (Water Displacement Swish)
    const swishSize = Math.floor(this.ctx.sampleRate * 0.35);
    const swishBuffer = this.ctx.createBuffer(1, swishSize, this.ctx.sampleRate);
    const swishData = swishBuffer.getChannelData(0);
    for (let i = 0; i < swishSize; i++) {
      // Ruído com decaimento suave
      swishData[i] = (Math.random() * 2 - 1) * (1 - i / swishSize);
    }
    const swishSource = this.ctx.createBufferSource();
    swishSource.buffer = swishBuffer;

    const swishFilter = this.ctx.createBiquadFilter();
    swishFilter.type = 'lowpass';
    swishFilter.frequency.setValueAtTime(250, now);
    swishFilter.frequency.exponentialRampToValueAtTime(650, now + 0.15);
    swishFilter.frequency.exponentialRampToValueAtTime(180, now + 0.35);

    const swishGain = this.ctx.createGain();
    swishGain.gain.setValueAtTime(0.001, now);
    swishGain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    swishGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    swishSource.connect(swishFilter);
    swishFilter.connect(swishGain);
    swishGain.connect(this.ctx.destination);
    swishSource.start(now);

    // CAMADA 3: Atrito Seco da Toleteira de Madeira (Wood Oarlock Creak)
    const creakSize = Math.floor(this.ctx.sampleRate * 0.25);
    const creakBuffer = this.ctx.createBuffer(1, creakSize, this.ctx.sampleRate);
    const creakData = creakBuffer.getChannelData(0);
    for (let i = 0; i < creakSize; i++) {
      // Modulação de ruído (ruído granulado de atrito de madeira)
      const t = i / this.ctx.sampleRate;
      const grain = Math.sin(t * 220) > 0 ? 1 : -0.4;
      creakData[i] = (Math.random() * 2 - 1) * grain;
    }
    const creakSource = this.ctx.createBufferSource();
    creakSource.buffer = creakBuffer;

    const creakFilter = this.ctx.createBiquadFilter();
    creakFilter.type = 'bandpass';
    creakFilter.frequency.setValueAtTime(580, now + 0.05);
    creakFilter.Q.setValueAtTime(4.5, now + 0.05);

    const creakGain = this.ctx.createGain();
    creakGain.gain.setValueAtTime(0.001, now + 0.05);
    creakGain.gain.linearRampToValueAtTime(0.045, now + 0.12);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    creakSource.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(this.ctx.destination);
    creakSource.start(now + 0.05);

    // CAMADA 4: Elevação e Pingos d'Água (Water Droplet Cascade)
    const dropFreqs = [1400, 1850, 2100];
    const dropDelays = [0.32, 0.40, 0.46];

    dropFreqs.forEach((freq, idx) => {
      const dropTime = now + dropDelays[idx];
      const dropOsc = this.ctx.createOscillator();
      const dropGain = this.ctx.createGain();

      dropOsc.type = 'sine';
      dropOsc.frequency.setValueAtTime(freq, dropTime);
      dropOsc.frequency.exponentialRampToValueAtTime(freq * 1.3, dropTime + 0.02);

      dropGain.gain.setValueAtTime(0.025, dropTime);
      dropGain.gain.exponentialRampToValueAtTime(0.001, dropTime + 0.035);

      dropOsc.connect(dropGain);
      dropGain.connect(this.ctx.destination);

      dropOsc.start(dropTime);
      dropOsc.stop(dropTime + 0.04);
    });
  }
```

- [ ] **Step 2: Verificar sintaxe e execução**

Testar inicialização e chamadas do `AudioSynthesizer` sem erros no console.

---

### Task 2: Validação Integrada

- [ ] **Step 1: Testar remo ativo no jogo**
- [ ] **Step 2: Confirmar física de som no Tablet A7 Lite e navegador**
