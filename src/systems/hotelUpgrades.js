// Hotel-Ausbau: Schlafsand gegen sichtbare Veränderungen in der Lobby.
export class HotelUpgrades {
  constructor(data) {
    this.list = data.upgrades;
  }
  has(save, id) { return !!(save.upgrades && save.upgrades[id]); }
  get(id) { return this.list.find((u) => u.id === id); }
  canBuy(save, id) {
    const u = this.get(id);
    return !!u && !this.has(save, id) && save.sand >= u.cost;
  }
  buy(save, id) {
    if (!this.canBuy(save, id)) return null;
    const u = this.get(id);
    save.sand -= u.cost;
    save.upgrades[id] = Date.now();
    return u;
  }
  // Auswirkungen auf die Klarheit
  clarityMax(save) { return 100 + (this.has(save, 'kissen') ? 20 : 0); }
  clarityDrainMul(save) { return this.has(save, 'sanduhr') ? 0.85 : 1; }
}
