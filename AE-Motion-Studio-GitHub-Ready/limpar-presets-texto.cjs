const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, 'public', 'index.html');
const original = fs.readFileSync(file, 'utf8');
let html = original.replace(/\r\n/g, '\n');

if (html.includes('const TITLE_MOTION_PRESETS =')) {
  console.log('Os presets de títulos já estão instalados.');
  process.exit(0);
}

function change(before, after) {
  if (!html.includes(before)) {
    throw new Error('Trecho não encontrado. Aplique primeiro a limpeza da biblioteca de Texto.');
  }
  html = html.replace(before, () => after);
}

change('    let textLibraryPresets = [];', `    const TITLE_MOTION_PRESETS = [
      { id: 'title-reveal', name: 'Split Reveal', mode: 'split', splitBy: 'words',
        duration: 0.55, stagger: 0.07, offsetY: 26, blurStart: 8, opacityStart: 0 },
      { id: 'title-rotate', name: 'Rotating Words', mode: 'rotateWords', splitBy: 'words',
        duration: 0.9, stagger: 0, words: 'ideias | histórias | marcas' },
      { id: 'title-highlight', name: 'Scroll Highlight', mode: 'highlight', splitBy: 'words',
        duration: 0.22, stagger: 0.15, opacityStart: 0.25, offsetY: 0 },
      { id: 'title-scramble', name: 'Scramble Text', mode: 'scramble', splitBy: 'chars',
        duration: 0.8, stagger: 0, offsetY: 0, opacityStart: 1 },
      { id: 'title-marquee', name: 'Velocity Marquee', mode: 'marquee', splitBy: 'words',
        duration: 3, stagger: 0, offsetX: -1, offsetY: 0 }
    ].map(preset => ({ offsetX: 0, offsetY: 0, blurStart: 0, opacityStart: 1, ...preset }));
    let textLibraryPresets = [...TITLE_MOTION_PRESETS];`);

change(
  '      selectedLibraryPresetId = textLibraryPresets[0]?.id ?? null;\n      closeInlineTextEditor',
  `      const installedIds = new Set(TITLE_MOTION_PRESETS.map(preset => preset.id));
      textLibraryPresets = [...TITLE_MOTION_PRESETS, ...textLibraryPresets.filter(preset => !installedIds.has(preset.id))];
      selectedLibraryPresetId = textLibraryPresets[0]?.id ?? null;
      closeInlineTextEditor`
);

change('        <label>Nome do Preset', `        <label id="libRotatingWordsRow" hidden style="display:none">Palavras alternadas (separe com |)
          <input id="libRotatingWords" type="text" placeholder="ideias | histórias | marcas" />
        </label>
        <label>Nome do Preset`);

change(
  "        if (sEl) sEl.disabled = activePreset.mode === 'scramble';",
  `        if (sEl) sEl.disabled = Boolean(activePreset.mode && activePreset.mode !== 'split');
        const wordsField = document.getElementById('libRotatingWords');
        wordsField.parentElement.style.display = activePreset.mode === 'rotateWords' ? 'flex' : 'none';
        if (document.activeElement !== wordsField) wordsField.value = activePreset.words || '';`
);

change(
  '      const existingPreset = textLibraryPresets.find(p => p.id === selectedLibraryPresetId) || {};',
  `      const [target] = filterOutNested(getSelectedElements());
      const existingPreset = (target && textLayerLibraryConfigs[target.dataset.aeUid])
        || textLibraryPresets.find(p => p.id === selectedLibraryPresetId) || {};`
);
change(
  "        mode: existingPreset.mode || 'split',",
  `        mode: existingPreset.mode || 'split',
        words: document.getElementById('libRotatingWords').value.trim(),`
);
change("    ['libPresetName', 'libSplitBy',", "    ['libRotatingWords', 'libPresetName', 'libSplitBy',");

change(
  'function applyTextLibraryAnimationToTimeline(tl, el, libCfg, clipStart, totalDur)',
  'function applyTextLibraryAnimationToTimeline(tl, el, libCfg, clipStart, totalDur, clipEnd = totalDur)'
);
change(
  'textLayerLibraryConfigs[uid], cfg.start, totalDuration);',
  'textLayerLibraryConfigs[uid], cfg.start, totalDuration, cfg.end);'
);
change(
  'textLayerLibraryConfigs[uid], cfg.start, totalDur);',
  'textLayerLibraryConfigs[uid], cfg.start, totalDur, cfg.end);'
);

change(
  "      if (libCfg.mode === 'scramble' && typeof Anime.scrambleText === 'function') {",
  `      if (['rotateWords', 'marquee'].includes(libCfg.mode)) {
        const availableMs = Math.max(1, (Math.min(totalDur, Number(clipEnd) || totalDur) - startAt) * 1000);
        if (libCfg.mode === 'rotateWords') {
          const words = String(libCfg.words || '').split('|').map(word => word.trim()).filter(Boolean);
          const match = rawText.match(/^(.*?)([^\\s]+)(\\s*)$/s);
          const word = document.createElement('span');
          word.style.cssText = 'display:inline-block;padding:0 .28em;border-radius:.26em;background:rgba(128,128,128,.22);white-space:nowrap;vertical-align:baseline';
          targetDiv.replaceChildren(document.createTextNode(match?.[1] || ''), word);
          const choices = [match?.[2] || rawText, ...words];
          const canvas = document.createElement('canvas').getContext('2d');
          canvas.font = fontWeight + ' ' + fontSize + 'px ' + fontFamily;
          const widths = choices.map(choice => canvas.measureText(choice).width);
          let time = 0;
          const proxy = {
            get time() { return time; },
            set time(value) {
              time = value;
              const index = Math.floor(value / durMs) % choices.length;
              const blend = Math.min(1, (value % durMs) / Math.min(220, durMs / 2));
              const previous = value < durMs ? index : (index + choices.length - 1) % choices.length;
              word.textContent = choices[index];
              word.style.width = Math.ceil(widths[previous] + (widths[index] - widths[previous]) * blend) + 'px';
              word.style.overflow = 'hidden';
              word.style.textAlign = 'center';
              word.style.opacity = value < durMs ? '1' : String(0.28 + blend * 0.72);
              word.style.transform = 'translateY(' + (value < durMs ? 0 : (1 - blend) * 0.28) + 'em)';
            }
          };
          proxy.time = 0;
          tl.add(proxy, { time: [0, availableMs], duration: availableMs, ease: 'linear' }, startAt * 1000);
        } else {
          targetDiv.textContent = '';
          targetDiv.style.cssText = 'width:100%;min-width:0;overflow:hidden;white-space:nowrap';
          const track = document.createElement('div');
          track.style.cssText = 'width:max-content;display:flex;align-items:center;text-align:left';
          const tile = document.createElement('span');
          tile.style.paddingRight = '1.5em';
          tile.textContent = rawText.replace(/\\s+/g, ' ').trim() + '   ✦';
          track.append(tile);
          targetDiv.append(track);
          const width = tile.getBoundingClientRect().width
            / (targetDiv.getBoundingClientRect().width || 1) * targetDiv.clientWidth;
          const tileWidth = width || tile.offsetWidth || 1;
          const copies = Math.min(128, Math.ceil(targetDiv.clientWidth / tileWidth) + 2);
          for (let i = 1; i < copies; i++) {
            const copy = tile.cloneNode(true);
            copy.setAttribute('aria-hidden', 'true');
            track.append(copy);
          }
          let time = 0;
          const proxy = {
            get time() { return time; },
            set time(value) {
              time = value;
              const cycle = (value % durMs) / durMs;
              const speedRamp = cycle - Math.sin(cycle * Math.PI * 2) * 0.1;
              const offset = (offsetX > 0 ? speedRamp - 1 : -speedRamp) * tileWidth;
              track.style.transform = 'translateX(' + offset + 'px)';
            }
          };
          proxy.time = 0;
          tl.add(proxy, { time: [0, availableMs], duration: availableMs, ease: 'linear' }, startAt * 1000);
        }
        if (clipEnd < totalDur) tl.set(fo, { opacity: 0 }, Number(clipEnd) * 1000);
        return;
      }

      if (libCfg.mode === 'scramble' && typeof Anime.scrambleText === 'function') {`
);

fs.copyFileSync(file, file + '.pre-titulos.bak', fs.constants.COPYFILE_EXCL);
fs.writeFileSync(file, original.includes('\r\n') ? html.replace(/\n/g, '\r\n') : html);
console.log('Cinco presets de títulos adicionados.');