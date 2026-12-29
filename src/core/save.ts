const BEST_KEY = 'lastcharge.best'; // same key as the prototype; joins the full save in M1

export function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(metres: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(metres));
  } catch {
    // Storage is unavailable: the best distance lasts for this visit only.
  }
}
