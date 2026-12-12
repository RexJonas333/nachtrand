// Fundbüro: Datenbank aller Fundstücke und Lore-Fragmente.
export class ItemDB {
  constructor(itemsData, loreData) {
    this.list = itemsData.finds || itemsData.items;
    this.byId = new Map(this.list.map((i) => [i.id, i]));
    for (const i of this.list) if (i.alias) this.byId.set(i.alias, i);
    this.lore = new Map(loreData.fragments.map((f) => [f.id, f]));
  }
  get(id) { return this.byId.get(id); }
  byRoom(room) { return this.list.filter((i) => i.room === room); }
  rooms() { return [...new Set(this.list.map((i) => i.room))].sort((a, b) => a - b); }
  count(save) { return this.list.filter((i) => save.items[i.id]).length; }
  ofKind(kind) { return this.list.filter((i) => i.kind === kind); }
  total() { return this.list.length; }
  // Hebt ein Fundstück auf; liefert das Fundstück oder null
  collect(save, id) {
    const it = this.get(id);
    if (!it || save.items[it.id]) return null;
    save.items[it.id] = Date.now();
    if (it.loreId) save.lore[it.loreId] = true;
    return it;
  }
}
