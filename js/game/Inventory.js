export class Inventory {
  constructor() {
    this.items = [];
    this.open = false;
  }
  add(item) { this.items.push(item); }
  toggle() { this.open = !this.open; }
}
