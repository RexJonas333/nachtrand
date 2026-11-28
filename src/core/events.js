// Minimaler Ereignis-Bus
export class Events {
  constructor() { this.h = new Map(); }
  on(name, fn) {
    if (!this.h.has(name)) this.h.set(name, new Set());
    this.h.get(name).add(fn);
    return () => this.h.get(name).delete(fn);
  }
  emit(name, data) {
    const set = this.h.get(name);
    if (set) for (const fn of set) fn(data);
  }
}
