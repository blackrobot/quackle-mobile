import type { GameState, SavedGame, AppSettings } from "@quackle/shared";

const SAVED_GAMES_KEY = "quackle:saved-games";
const SETTINGS_KEY = "quackle:settings";
const AUTOSAVE_KEY = "quackle:autosave";

function safeGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`[quackle] Failed to parse stored data for key "${key}":`, err);
    return null;
  }
}

function safeSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[quackle] Failed to save data for key "${key}":`, err);
  }
}

// --- Saved games ---

export function getSavedGames(): SavedGame[] {
  return safeGet<SavedGame[]>(SAVED_GAMES_KEY) ?? [];
}

export function saveGame(name: string, state: GameState): SavedGame {
  const games = getSavedGames();
  const saved: SavedGame = {
    id: `game-${Date.now()}`,
    name,
    state,
    savedAt: Date.now(),
  };
  games.push(saved);
  safeSet(SAVED_GAMES_KEY, games);
  return saved;
}

export function deleteSavedGame(id: string): void {
  const games = getSavedGames().filter((g) => g.id !== id);
  safeSet(SAVED_GAMES_KEY, games);
}

// --- Auto-save ---

export function autoSave(state: GameState): void {
  safeSet(AUTOSAVE_KEY, state);
}

export function getAutoSave(): GameState | null {
  return safeGet<GameState>(AUTOSAVE_KEY);
}

export function clearAutoSave(): void {
  localStorage.removeItem(AUTOSAVE_KEY);
}

// --- Settings ---

const DEFAULT_SETTINGS: AppSettings = {
  lexiconId: "NWL23",
  playerNames: ["Player 1", "Player 2"],
};

export function getSettings(): AppSettings {
  return safeGet<AppSettings>(SETTINGS_KEY) ?? DEFAULT_SETTINGS;
}

export function saveSettings(settings: AppSettings): void {
  safeSet(SETTINGS_KEY, settings);
}
