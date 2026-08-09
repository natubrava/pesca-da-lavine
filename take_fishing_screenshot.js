import puppeteer from 'puppeteer';

(async () => {
  try {
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-cmd-decoder=validating']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });
    
    await page.waitForSelector('#btn-start-game');
    await page.click('#btn-start-game');

    // Position boat at angle looking at fishing buoy (x: -50, z: -70)
    await page.evaluate(() => {
      const modal = document.getElementById('modal-overlay');
      if (modal) modal.style.display = 'none';

      const banner = document.getElementById('event-banner');
      if (banner) banner.style.display = 'none';

      if (window.gameApp && window.gameApp.nav && window.gameApp.fishingSpots) {
        window.gameApp.nav.x = -45;
        window.gameApp.nav.z = -58;
        window.gameApp.nav.heading = -0.22; // Point camera slightly left so buoy & fish jump are in clear open water

        // Freeze silver fish at arc apex jumping over open water right next to the buoy
        window.gameApp.fishingSpots.update = function() {
          const fish = this.fishItems[0];
          if (fish) {
            fish.mesh.position.set(-44.0, 1.1, -68.0);
            fish.mesh.rotation.set(-0.25, Math.PI * 0.7, 0.05);
          }
        };
        window.gameApp.fishingSpots.triggerSplash(-44.0, -68.0);
      }
    });

    // Wait 250ms for render frame
    await new Promise(r => setTimeout(r, 250));
    
    const outPath = 'C:/Users/User/.gemini/antigravity/brain/67a6a1e1-2d49-4ec4-90ae-ffd09eed7cce/screenshot_fish.png';
    await page.screenshot({ path: outPath });
    await browser.close();
    console.log('SUCCESS: Screenshot saved to ' + outPath);
  } catch (err) {
    console.error('ERROR:', err);
    process.exit(1);
  }
})();
