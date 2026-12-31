// Browser only.

// iPads call themselves Macs, but no Mac has a touch screen.
export function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

// Opened from its home screen icon rather than in the browser.
export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches;
}
