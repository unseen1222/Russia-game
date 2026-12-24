export class Inventory {
  constructor() {
    this.items = []; this.open = false;
    this.panel = document.getElementById('inventory-panel'); this.grid = document.getElementById('inventory-grid');
    document.getElementById('btn-close-inv').onclick = () => this.toggle();
  }
  add(item) { this.items.push(item); this.render(); }
  toggle() { this.open = !this.open; this.panel.classList.toggle('hidden', !this.open); if (this.open) this.render(); }
  render() {
    this.grid.innerHTML = '';
    if (this.items.length === 0) { const empty = document.createElement('div'); empty.textContent = 'Пусто'; empty.style.color = '#8a6d3b'; this.grid.appendChild(empty); return; }
    for (const it of this.items) {
      const el = document.createElement('div'); el.className = 'inv-item';
      el.innerHTML = `<div>${it.icon}</div><div class="inv-name">${it.name}</div>`;
      el.title = it.desc || it.name; this.grid.appendChild(el);
    }
  }
}
