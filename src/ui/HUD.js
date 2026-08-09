/**
 * HUD - UI Manager for Score, Ignition, Anchor and Banners
 */
export class HUD {
  constructor(onIgnitionToggle, onRowingToggle, onAnchorToggle, onTouchSteer, onRecenter) {
    this.scoreVal = document.getElementById('score-value');
    this.btnIgnition = document.getElementById('btn-ignition');
    this.ignitionLed = document.getElementById('ignition-led');
    this.btnRowing = document.getElementById('btn-rowing');
    this.btnAnchor = document.getElementById('btn-anchor');
    this.btnRecenter = document.getElementById('btn-recenter');
    this.steeringStatus = document.getElementById('steering-status');
    this.steeringStatusText = document.getElementById('steering-status-text');

    this.banner = document.getElementById('event-banner');
    this.bannerTitle = document.getElementById('banner-title');
    this.bannerSubtitle = document.getElementById('banner-subtitle');

    this.steerLeft = document.getElementById('steer-left');
    this.steerRight = document.getElementById('steer-right');

    this.initEvents(onIgnitionToggle, onRowingToggle, onAnchorToggle, onTouchSteer, onRecenter);
  }

  initEvents(onIgnitionToggle, onRowingToggle, onAnchorToggle, onTouchSteer, onRecenter) {
    this.btnIgnition.addEventListener('click', () => {
      const mode = onIgnitionToggle();
      this.updatePropulsionUI(mode);
    });

    this.btnRowing.addEventListener('click', () => {
      const mode = onRowingToggle();
      this.updatePropulsionUI(mode);
    });

    this.btnAnchor.addEventListener('click', () => {
      const isDropped = onAnchorToggle();
      this.updateAnchorUI(isDropped);
    });

    this.btnRecenter.addEventListener('click', () => {
      onRecenter();
      this.btnRecenter.classList.add('recenter-ok');
      this.steeringStatusText.textContent = 'DIREÇÃO CENTRALIZADA';
      window.setTimeout(() => this.btnRecenter.classList.remove('recenter-ok'), 850);
    });

    // Touch steer buttons
    const startLeft = (e) => { e.preventDefault(); onTouchSteer(1); };
    const startRight = (e) => { e.preventDefault(); onTouchSteer(-1); };
    const stopSteer = (e) => { e.preventDefault(); onTouchSteer(0); };

    this.steerLeft.addEventListener('pointerdown', startLeft);
    this.steerLeft.addEventListener('pointerup', stopSteer);
    this.steerLeft.addEventListener('pointerleave', stopSteer);
    this.steerLeft.addEventListener('pointercancel', stopSteer);

    this.steerRight.addEventListener('pointerdown', startRight);
    this.steerRight.addEventListener('pointerup', stopSteer);
    this.steerRight.addEventListener('pointerleave', stopSteer);
    this.steerRight.addEventListener('pointercancel', stopSteer);
  }

  updateSensorStatus(status) {
    if (status === 'ready') {
      this.steeringStatus.classList.add('sensor-ready');
      this.steeringStatusText.textContent = 'INCLINAÇÃO ATIVA';
      return;
    }

    this.steeringStatus.classList.remove('sensor-ready');
    this.steeringStatusText.textContent = status === 'blocked'
      ? 'USE AS SETAS PARA DIRIGIR'
      : 'INCLINE PARA DIRIGIR';
  }

  updatePropulsionUI(mode) {
    this.btnIgnition.setAttribute('aria-pressed', mode === 'engine' ? 'true' : 'false');
    this.btnRowing.setAttribute('aria-pressed', mode === 'rowing' ? 'true' : 'false');
    if (mode === 'engine') {
      this.btnIgnition.classList.remove('engine-off');
      this.btnIgnition.classList.add('engine-on');
      this.ignitionLed.classList.remove('led-off');
      this.ignitionLed.classList.add('led-on');

      this.btnRowing.classList.remove('oar-on');
      this.btnRowing.classList.add('oar-off');
    } else if (mode === 'rowing') {
      this.btnIgnition.classList.remove('engine-on');
      this.btnIgnition.classList.add('engine-off');
      this.ignitionLed.classList.remove('led-on');
      this.ignitionLed.classList.add('led-off');

      this.btnRowing.classList.remove('oar-off');
      this.btnRowing.classList.add('oar-on');
    } else {
      this.btnIgnition.classList.remove('engine-on');
      this.btnIgnition.classList.add('engine-off');
      this.ignitionLed.classList.remove('led-on');
      this.ignitionLed.classList.add('led-off');

      this.btnRowing.classList.remove('oar-on');
      this.btnRowing.classList.add('oar-off');
    }
  }

  updateAnchorUI(isDropped) {
    this.btnAnchor.classList.toggle('anchor-dropped', isDropped);
    this.btnAnchor.setAttribute('aria-pressed', isDropped ? 'true' : 'false');
  }

  setScore(points) {
    this.scoreVal.innerText = points;
  }

  showBanner(title, subtitle) {
    this.bannerTitle.innerText = title;
    this.bannerSubtitle.innerText = subtitle;
    this.banner.classList.remove('banner-hidden');
  }

  hideBanner() {
    this.banner.classList.add('banner-hidden');
  }
}
