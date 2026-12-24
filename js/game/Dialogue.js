export class DialogueSystem {
  constructor() {
    this.box = document.getElementById('dialogue-box');
    this.speakerEl = this.box.querySelector('.dialogue-speaker');
    this.textEl = this.box.querySelector('.dialogue-text');
    this.choicesEl = this.box.querySelector('.dialogue-choices');
    this.active = false; this.current = null; this.onComplete = null;
    this.box.addEventListener('click', () => this.advance());
  }
  open(npc, onComplete) { this.active = true; this.current = npc; this.onComplete = onComplete || null; this.box.classList.remove('hidden'); this.showLine(); }
  showLine() {
    const npc = this.current; if (!npc) return;
    const line = npc.dialogue[npc.currentLine];
    this.speakerEl.textContent = npc.title ? `${npc.name} — ${npc.title}` : npc.name;
    this.textEl.textContent = line.text; this.choicesEl.innerHTML = '';
    if (npc.currentLine >= npc.dialogue.length - 1) {
      const btn = document.createElement('button'); btn.textContent = 'Завершить разговор'; btn.onclick = (e) => { e.stopPropagation(); this.close(); }; this.choicesEl.appendChild(btn);
    } else {
      const btn = document.createElement('button'); btn.textContent = 'Далее ▸'; btn.onclick = (e) => { e.stopPropagation(); this.advance(); }; this.choicesEl.appendChild(btn);
    }
  }
  advance() { if (!this.current) return; this.current.currentLine++; if (this.current.currentLine >= this.current.dialogue.length) this.close(); else this.showLine(); }
  close() { this.box.classList.add('hidden'); this.active = false; const cb = this.onComplete; this.current = null; this.onComplete = null; if (cb) cb(); }
}
