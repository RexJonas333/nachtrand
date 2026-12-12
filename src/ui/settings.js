// Einstellungen: Empfindlichkeit, Sichtfeld, Lautstärke, Weniger Bewegung, Grusel, Blitzschutz, Grafikqualität.
export function buildSettings(container, settings, onChange) {
  container.innerHTML = `
    <label>Mausempfindlichkeit <input type="range" data-k="sens" min="0.2" max="2.5" step="0.05"><output></output></label>
    <label>Sichtfeld <input type="range" data-k="fov" min="70" max="100" step="1"><output></output></label>
    <label>Musik <input type="range" data-k="music" min="0" max="1" step="0.05"><output></output></label>
    <label>Effekte <input type="range" data-k="sfx" min="0" max="1" step="0.05"><output></output></label>
    <label class="row">Weniger Bewegung <input type="checkbox" data-k="reduceMotion"></label>
    <label>Grusel
      <select data-k="grusel">
        <option value="sanft">sanft</option>
        <option value="normal">normal</option>
        <option value="voll">volle Nacht</option>
      </select>
    </label>
    <label class="row">Schutz vor Lichtblitzen <input type="checkbox" data-k="flashProtect"></label>
    <label>Grafikqualität
      <select data-k="quality">
        <option value="niedrig">niedrig</option>
        <option value="mittel">mittel</option>
        <option value="hoch">hoch</option>
      </select>
    </label>`;
  const fmt = (k, v) => (k === 'fov' ? `${v}°` : k === 'sens' ? Number(v).toFixed(2) : `${Math.round(v * 100)} %`);
  container.querySelectorAll('[data-k]').forEach((el) => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') el.checked = !!settings[k];
    else el.value = settings[k];
    const out = el.parentElement.querySelector('output');
    if (out) out.textContent = fmt(k, settings[k]);
    const handler = () => {
      let v = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : Number(el.value);
      settings[k] = v;
      if (out) out.textContent = fmt(k, v);
      onChange(settings);
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => e.stopPropagation());
  });
}
