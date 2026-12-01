// Line icons (24px grid, 1.8 stroke), flags and landmark drawings. All original artwork.
const P = {
  path: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13v4H6a2 2 0 0 1-2-2Z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  flame: '<path d="M12 22c4.4 0 7-2.9 7-6.6 0-3.4-2.4-5.6-4-7.9-.6 2-1.6 3-3 3.5.4-3.4-1.3-6.6-4.5-9 0 3.6-2.5 5.5-3.6 8.4A7.6 7.6 0 0 0 5 15.4C5 19.1 7.6 22 12 22Z" fill="currentColor" stroke="none"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',
  keyboard: '<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>',
  puzzle: '<rect x="3" y="7" width="5" height="10" rx="1.5"/><rect x="10" y="7" width="5" height="10" rx="1.5" stroke-dasharray="2 2"/><rect x="17" y="7" width="4" height="10" rx="1.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
  ruler: '<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  medal: '<circle cx="12" cy="14" r="6"/><path d="M9 3h6l-1.5 5h-3L9 3Z"/><path d="m12 11.5.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3.9-1.8Z" fill="currentColor" stroke="none"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
};
export function icon(name) {
  return `<svg class="ic" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;
}

export function flag(side) {
  if (side === "us") {
    let stripes = "";
    for (let i = 0; i < 7; i++) stripes += `<rect y="${i * 2 * (20 / 13)}" width="30" height="${20 / 13}" fill="var(--us-red)"/>`;
    return `<svg class="flag" viewBox="0 0 30 20" role="img" aria-label="United States flag"><rect width="30" height="20" fill="#fff"/>${stripes}<rect width="12" height="${(20 / 13) * 7}" fill="var(--us-blue)"/></svg>`;
  }
  return `<svg class="flag" viewBox="0 0 60 40" role="img" aria-label="United Kingdom flag"><rect width="60" height="40" fill="var(--uk-blue)"/>
    <path d="M0 0l60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0l60 40M60 0 0 40" stroke="var(--uk-red)" stroke-width="3"/>
    <path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="12"/><path d="M30 0v40M0 20h60" stroke="var(--uk-red)" stroke-width="7"/></svg>`;
}

// Simplified line drawings: Statue of Liberty (New York) and the Elizabeth Tower (London).
export function landmark(side) {
  if (side === "us") {
    return `<svg class="landmark" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Statue of Liberty">
      <path d="M38 6l2 4 4-1-2 4"/><path d="M40 10v12"/><path d="M27 17l2-4 2 3 2-4 1 5"/><circle cx="31" cy="20" r="3.5"/>
      <path d="M28 24c-2 4-3 10-3 16h12c0-6-1-11-3-15"/><path d="M34 25l6-3"/><path d="M27 30l-3 2"/>
      <path d="M22 40h20l2 6H20l2-6Z"/><path d="M18 46h28v12H18z"/><path d="M24 50v4M32 50v4M40 50v4"/></svg>`;
  }
  return `<svg class="landmark" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Elizabeth Tower, London">
    <path d="M32 3v5"/><path d="M27 16l5-8 5 8"/><path d="M26 16h12v6H26z"/><path d="M25 22h14v14H25z"/>
    <circle cx="32" cy="29" r="4.5"/><path d="M32 29v-2.5M32 29l2 1"/><path d="M26 36h12v22H26z"/><path d="M29 41v13M35 41v13"/><path d="M20 58h24"/></svg>`;
}
