import type { PersistStorage } from "zustand/middleware";

/**
 * localStorage for every store. Damaged data is put aside and the app starts
 * fresh. When the browser blocks storage, the game still works without saving.
 * Because setItem says if it worked, setState of a store does so too.
 */
export function browserStorage<T>(): PersistStorage<T, boolean | void> {
  return {
    getItem(name) {
      const text = read(name);
      if (text === null) return null;
      try {
        return JSON.parse(text);
      } catch {
        write(`${name}:damaged`, text);
        return null;
      }
    },
    setItem: (name, value) => write(name, JSON.stringify(value)),
    removeItem: (name) => localStorage.removeItem(name),
  };
}

function read(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

function write(name: string, text: string): boolean {
  try {
    localStorage.setItem(name, text);
    return true;
  } catch (error) {
    console.warn("This browser could not save your data.", error);
    return false;
  }
}
