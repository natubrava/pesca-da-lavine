export class CalibrationOverlay {
  constructor(onStart) {
    this.modal = document.getElementById('modal-overlay');
    this.btnStart = document.getElementById('btn-start-game');

    let starting = false;
    const handleStart = async () => {
      if (starting) return;
      starting = true;

      const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
      if (isTouchDevice && document.fullscreenEnabled && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
          if (screen.orientation?.lock) {
            await screen.orientation.lock('landscape').catch(() => {});
          }
        } catch (_) {
          // Fullscreen is an enhancement; the game remains playable without it.
        }
      }

      await onStart();
      this.hide();
      starting = false;
    };

    this.btnStart.addEventListener('click', handleStart);

    // Press any key on PC to dismiss modal and start sailing
    window.addEventListener('keydown', (e) => {
      if (!this.modal.classList.contains('modal-hidden')) {
        handleStart();
      }
    });
  }

  hide() {
    this.modal.classList.add('modal-hidden');
  }

  show() {
    this.modal.classList.remove('modal-hidden');
  }
}
