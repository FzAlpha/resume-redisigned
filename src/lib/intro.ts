// Resolves when the preloader has lifted (or immediately if it was skipped),
// so the hero's entrance plays after the curtain rather than behind it. The value says whether the loader
// played: its name sits exactly over the hero's, so the hero's must already be in place when it opens.

let resolveIntro: (played: boolean) => void;
export const introDone = new Promise<boolean>((r) => (resolveIntro = r));
export const finishIntro = (played: boolean) => resolveIntro(played);

const SEEN_KEY = 'intro-seen';

export function shouldPlayIntro() {
  if (!document.documentElement.classList.contains('js-anim')) return false;
  if (window.location.pathname !== '/') return false;
  if (new URLSearchParams(window.location.search).has('intro')) return true; // ?intro forces it (dev)
  try {
    return !sessionStorage.getItem(SEEN_KEY);
  } catch {
    return true;
  }
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* ignore */
  }
}
