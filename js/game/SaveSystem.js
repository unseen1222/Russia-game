export class SaveSystem {
  static key = 'russia_through_ages_save_v1';
  static save(data) { try { localStorage.setItem(SaveSystem.key, JSON.stringify(data)); return true; } catch (e) { return false; } }
  static load() { try { const raw = localStorage.getItem(SaveSystem.key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  static hasSave() { return !!localStorage.getItem(SaveSystem.key); }
  static clear() { localStorage.removeItem(SaveSystem.key); }
}
