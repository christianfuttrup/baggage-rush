const STORAGE_KEY = "baggage-rush.highscore";

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function parseHighscore(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw.trim() === "") {
    return 0;
  }
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function loadHighscore(): number {
  try {
    return parseHighscore(storage()?.getItem(STORAGE_KEY));
  } catch {
    return 0;
  }
}

export function saveHighscore(highscore: number): void {
  try {
    storage()?.setItem(STORAGE_KEY, String(highscore));
  } catch {
    return;
  }
}
