const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const q = await b.newPage({ viewport: { width: 512, height: 512 } });
  await q.goto('http://localhost:8840/iconmake.html'); await q.waitForFunction(() => window.done); await q.waitForTimeout(300);
  for (const s of [512, 192]) { const d = await q.evaluate(s => { const t = document.createElement('canvas'); t.width = t.height = s; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(document.getElementById('c'), 0, 0, s, s); return t.toDataURL('image/png'); }, s);
    require('fs').writeFileSync(`/home/claude/arena/src/icon-${s}.png`, Buffer.from(d.split(',')[1], 'base64')); }
  await b.close(); console.log('icone ok'); })();
