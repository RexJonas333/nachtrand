// Zugriff auf die Dialogdaten. Zufallszeilen ohne direkte Wiederholung.
export class DialogueBook {
  constructor(data) {
    this.d = data;
    this.last = new Map();
  }
  get(path) {
    return path.split('.').reduce((o, k) => (o ? o[k] : undefined), this.d);
  }
  fill(text, vars = {}) {
    return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  }
  // Liefert eine zufällige Variante aus einer Liste von Zeilen-Listen
  pickVariant(path) {
    const list = this.get(path);
    if (!Array.isArray(list) || !list.length) return [];
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.last.get(path)) i = (i + 1) % list.length;
    this.last.set(path, i);
    const v = list[i];
    return Array.isArray(v) ? v : [v];
  }
}
