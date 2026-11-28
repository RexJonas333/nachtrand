// Tinten-Übergang: Das Bild löst sich auf wie Tinte in Wasser (ca. 1,5 Sekunden).
export class Transition {
  constructor(post, sfx) {
    this.post = post;
    this.sfx = sfx;
    this.t = 0;
    this.dur = 0;
    this.onMid = null;
    this.midDone = false;
    this.busy = false;
  }
  run(onMid, dur = 1.5) {
    if (this.busy) return false;
    this.busy = true;
    this.t = 0;
    this.dur = dur;
    this.onMid = onMid;
    this.midDone = false;
    this.sfx.ink();
    return true;
  }
  update(dt) {
    if (!this.busy) return;
    this.t += dt;
    const half = this.dur / 2;
    if (this.t < half) {
      this.post.params.ink = this.t / half;
    } else {
      if (!this.midDone) {
        this.midDone = true;
        this.post.params.ink = 1;
        if (this.onMid) this.onMid();
        // Nach dem Szenenwechsel ist dt oft groß; Übergang hier fortsetzen
        this.t = half;
        return;
      }
      this.post.params.ink = Math.max(0, 1 - (this.t - half) / half);
      if (this.t >= this.dur) {
        this.post.params.ink = 0;
        this.busy = false;
      }
    }
  }
}
