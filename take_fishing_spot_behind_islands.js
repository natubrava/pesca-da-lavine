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

    // Position boat behind island 1 looking at fishing spot buoy & jumping fish
    await page.evaluate(() => {
      const modal = document.getElementById('modal-overlay');
      if (modal) modal.style.display = 'none';

      if (window.gameApp && window.gameApp.nav) {
        // Position boat near fishing spot 4 behind island 1 (-270, -380)
        window.gameApp.nav.x = -265;
        window.gameApp.nav.z = -365;
        window.gameApp.nav.heading = -0.3; // Point toward buoy (-270, -380)
      }
    });

    // Wait 500ms for WebGL render frame to settle
    await new Promise(r => setTimeout(r, 500));
    
    const outPath = 'C:/Users/User/.gemini/antigravity/brain/7f0883a5-a924-4ddd-8979-3dd4805e40e1/screenshot_fishing_behind_island.png';
    await page.screenshot({ path: outPath });
    await browser.close();
    console.log('SUCCESS: Screenshot saved to ' + outPath);
  } catch (err) {
    console.error('ERROR:', err);
    process.exit(1);
  }
})();
