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

    // Position boat right at the warning threshold to show buoys, line & HUD banner
    await page.evaluate(() => {
      const modal = document.getElementById('modal-overlay');
      if (modal) modal.style.display = 'none';

      if (window.gameApp && window.gameApp.nav) {
        window.gameApp.nav.x = 0;
        window.gameApp.nav.z = -545;
        window.gameApp.nav.heading = 0; // Face north directly towards boundary line
      }
    });

    // Wait 500ms for WebGL render frame & banner update
    await new Promise(r => setTimeout(r, 500));
    
    const outPath = 'C:/Users/User/.gemini/antigravity/brain/7f0883a5-a924-4ddd-8979-3dd4805e40e1/screenshot_boundary.png';
    await page.screenshot({ path: outPath });
    await browser.close();
    console.log('SUCCESS: Screenshot saved to ' + outPath);
  } catch (err) {
    console.error('ERROR:', err);
    process.exit(1);
  }
})();
