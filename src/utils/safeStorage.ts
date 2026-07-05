/**
 * Exception-safe wrapper around localStorage for sandboxed environments.
 * If the iframe blocks access to localStorage, it falls back gracefully to in-memory storage.
 */
class SafeLocalStorage {
  private inMemoryStorage: Record<string, string> = {};
  private _isAvailable: boolean | null = null;

  private isLocalStorageAvailable(): boolean {
    if (this._isAvailable !== null) {
      return this._isAvailable;
    }
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        this._isAvailable = false;
        return false;
      }
      const testKey = '__volta_storage_test__';
      window.localStorage.setItem(testKey, testKey);
      window.localStorage.removeItem(testKey);
      this._isAvailable = true;
      return true;
    } catch (e) {
      this._isAvailable = false;
      return false;
    }
  }

  getItem(key: string): string | null {
    if (this.isLocalStorageAvailable()) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        console.warn(`[SafeStorage] Error getting property "${key}" from localStorage`, e);
      }
    }
    return key in this.inMemoryStorage ? this.inMemoryStorage[key] : null;
  }

  setItem(key: string, value: string): void {
    if (this.isLocalStorageAvailable()) {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch (e) {
        console.warn(`[SafeStorage] Error setting property "${key}" to localStorage`, e);
      }
    }
    this.inMemoryStorage[key] = value;
  }

  removeItem(key: string): void {
    if (this.isLocalStorageAvailable()) {
      try {
        window.localStorage.removeItem(key);
        return;
      } catch (e) {
        console.warn(`[SafeStorage] Error removing property "${key}" from localStorage`, e);
      }
    }
    delete this.inMemoryStorage[key];
  }

  clear(): void {
    if (this.isLocalStorageAvailable()) {
      try {
        window.localStorage.clear();
        return;
      } catch (e) {
        console.warn('[SafeStorage] Error clearing localStorage', e);
      }
    }
    this.inMemoryStorage = {};
  }
}

export const safeLocalStorage = new SafeLocalStorage();
