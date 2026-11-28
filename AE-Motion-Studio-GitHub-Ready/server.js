const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');
const { chromium } = require('playwright');
const ffmpegPath = process.env.FFMPEG_PATH || require('ffmpeg-static');

const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  next();
}, express.static(path.join(__dirname, 'node_modules', 'animejs', 'dist', 'modules')));

// Entrega o módulo ES do Anime.js v4 para o navegador e para o Playwright
app.get('/vendor/anime.esm.js', (req, res) => {
  const animeRoot = path.dirname(require.resolve('animejs/package.json'));
  const targetFile = path.join(animeRoot, 'dist', 'modules', 'index.js');
  if (!fs.existsSync(targetFile)) {
    res.status(500).send('Anime.js ES module not found');
    return;
  }
  res.type('application/javascript');
  res.sendFile(targetFile);
});

app.post('/render', async (req, res) => {
  const { html, width = 1080, height = 1920, fps = 30, duration = 2 } = req.body;
  const totalFrames = Math.round(fps * duration);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ae-render-'));
  const outputPath = path.join(tempDir, 'animacao_alpha.mov');

  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({
      viewport: { width: Number(width), height: Number(height) }
    });

    const renderHtml = html.replaceAll('http://localhost:3000/vendor/', `http://127.0.0.1:${port}/vendor/`);
    await page.setContent(renderHtml, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => window.AnimeV4 && typeof window.AnimeV4.createTimeline === 'function',
      null,
      { timeout: 15000 }
    );

    for (let i = 0; i < totalFrames; i++) {
      await page.evaluate(({ frame, fps }) => {
        if (typeof window.renderFrame === 'function') {
          return window.renderFrame(frame, fps);
        }
      }, { frame: i, fps: Number(fps) });

      const frameName = `frame_${String(i).padStart(5, '0')}.png`;
      await page.screenshot({
        path: path.join(tempDir, frameName),
        omitBackground: true
      });
    }

    await browser.close();
    browser = null;

    await new Promise((resolve, reject) => {
      const args = [
        '-y',
        '-framerate', String(fps),
        '-i', path.join(tempDir, 'frame_%05d.png'),
        '-c:v', 'prores_ks',
        '-profile:v', '4',
        '-pix_fmt', 'yuva444p10le',
        outputPath
      ];
      execFile(ffmpegPath, args, (err) => (err ? reject(err) : resolve()));
    });

    res.download(outputPath, `animacao_${fps}fps_alpha.mov`, () => {
      fs.rmSync(tempDir, { recursive: true, force: true });
    });
  } catch (error) {
    if (browser) await browser.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
    res.status(500).json({ error: error.message });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => {
  console.log(`AE Motion Studio rodando em http://localhost:${port}`);
});
