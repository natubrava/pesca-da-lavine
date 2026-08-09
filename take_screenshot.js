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
    
    // Wait for the start button to appear
    await page.waitForSelector('#btn-start-game');
    // Click the start button to dismiss overlay and begin sailing
    await page.click('#btn-start-game');
    
    // Wait 2 seconds for WebGL render frame to settle
    await new Promise(r => setTimeout(r, 2000));
    
    const outPath = 'C:/Users/User/.gemini/antigravity/brain/7eb69344-f5fd-48fc-9d97-03038231c685/screenshot_unobstructed_anchor.png';
    await page.screenshot({ path: outPath });
    await browser.close();
    console.log('SUCCESS: Screenshot saved to ' + outPath);
  } catch (err) {
    console.error('ERROR:', err);
    process.exit(1);
  }
})();
