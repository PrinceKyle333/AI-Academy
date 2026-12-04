import type { ByteMood } from "@/types/game";

const OUTLINE = "#14183a";
const EYE = "#5ef2ff";

/** BYTE, the floating robot companion. viewBox 80x84. */
export function byteSvg(mood: ByteMood = "idle", size = 160, opts: { shadow?: boolean } = {}): string {
  const asleep = mood === "sleep";
  const armsUp = mood === "excited" || mood === "happy";
  const eye = asleep ? "#5d6aa8" : EYE;

  const arms = armsUp
    ? `<rect x="3" y="26" width="9" height="17" rx="4.5" transform="rotate(-28 7.5 34.5)"/><rect x="68" y="26" width="9" height="17" rx="4.5" transform="rotate(28 72.5 34.5)"/>`
    : `<rect x="4" y="40" width="9" height="17" rx="4.5" transform="rotate(18 8.5 48.5)"/><rect x="67" y="40" width="9" height="17" rx="4.5" transform="rotate(-18 71.5 48.5)"/>`;

  let eyes = "";
  let mouth = "";
  let extra = "";
  switch (mood) {
    case "idle":
      eyes = `<rect x="27" y="27.5" width="7" height="11" rx="3.5" fill="${eye}"/><rect x="46" y="27.5" width="7" height="11" rx="3.5" fill="${eye}"/>`;
      mouth = `<path d="M37 41 Q40 42.8 43 41" stroke="${eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      break;
    case "happy":
      eyes = `<path d="M26.5 35.5 Q30.5 27.5 34.5 35.5 M45.5 35.5 Q49.5 27.5 53.5 35.5" stroke="${eye}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
      mouth = `<path d="M35.5 39.5 Q40 45.5 44.5 39.5 Z" fill="${eye}"/>`;
      break;
    case "excited":
      eyes = `<circle cx="30.5" cy="32.5" r="5.5" fill="${eye}"/><circle cx="49.5" cy="32.5" r="5.5" fill="${eye}"/>
        <circle cx="32.3" cy="30.5" r="1.8" fill="#fff"/><circle cx="51.3" cy="30.5" r="1.8" fill="#fff"/>`;
      mouth = `<path d="M35 39.5 Q40 46.5 45 39.5 Z" fill="${eye}"/>`;
      extra = `<path d="M70 10 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6z" fill="#ffc857"/>`;
      break;
    case "confused":
      eyes = `<rect x="27" y="28.5" width="7" height="10" rx="3.5" fill="${eye}"/><path d="M45 34 L54 31.5" stroke="${eye}" stroke-width="3" stroke-linecap="round"/>`;
      mouth = `<path d="M36 42 Q38 40 40 42 Q42 44 44 42" stroke="${eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      extra = `<text x="64" y="17" font-family="sans-serif" font-weight="700" font-size="15" fill="#ffc857">?</text>`;
      break;
    case "sad":
      eyes = `<rect x="27" y="31" width="7" height="7" rx="3.5" fill="${eye}"/><rect x="46" y="31" width="7" height="7" rx="3.5" fill="${eye}"/>
        <path d="M26 27.5 L34 29.5 M54 27.5 L46 29.5" stroke="${eye}" stroke-width="1.8" stroke-linecap="round"/>`;
      mouth = `<path d="M37 43 Q40 40.8 43 43" stroke="${eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      extra = `<path d="M29 41 Q27.5 44 29 45 Q30.5 44 29 41 Z" fill="${EYE}" opacity=".8"/>`;
      break;
    case "sleep":
      eyes = `<path d="M27 34 L34 34 M46 34 L53 34" stroke="${eye}" stroke-width="2.6" stroke-linecap="round"/>`;
      extra = `<text x="62" y="18" font-family="sans-serif" font-weight="700" font-size="11" fill="#8f9bd0">z</text><text x="69" y="10" font-family="sans-serif" font-weight="700" font-size="8" fill="#8f9bd0">z</text>`;
      break;
  }

  const core = asleep ? "#3a4a8a" : "#5ef2ff";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${(size * 84) / 80}" viewBox="0 0 80 84">
  <defs>
    <radialGradient id="b" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#dfe4ff"/><stop offset="1" stop-color="#9aa6e6"/></radialGradient>
    <radialGradient id="c"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${core}"/><stop offset="1" stop-color="${core}" stop-opacity="0"/></radialGradient>
  </defs>
  ${opts.shadow ? `<ellipse cx="40" cy="80" rx="14" ry="3" fill="#000" opacity=".25"/>` : ""}
  <g fill="#c9d0ff" stroke="${OUTLINE}" stroke-width="1.6">${arms}</g>
  <line x1="40" y1="12" x2="40" y2="4" stroke="#8f9bd0" stroke-width="2.2"/>
  <circle cx="40" cy="4" r="3.4" fill="${asleep ? "#8f9bd0" : "#ffc857"}" stroke="${OUTLINE}" stroke-width="1.2"/>
  <path d="M40 10 C60 10 66 26 66 40 C66 58 54 67 40 67 C26 67 14 58 14 40 C14 26 20 10 40 10 Z" fill="url(#b)" stroke="${OUTLINE}" stroke-width="1.8"/>
  <path d="M19 52 Q40 60 61 52" stroke="#aab3e8" stroke-width="1.4" fill="none"/>
  <rect x="19" y="21" width="42" height="25" rx="11" fill="#0b1030" stroke="${OUTLINE}" stroke-width="1.4"/>
  <path d="M24 25 Q30 23 36 23.5" stroke="#fff" stroke-width="1.2" opacity=".25" fill="none" stroke-linecap="round"/>
  ${eyes}${mouth}
  <circle cx="40" cy="57.5" r="8" fill="url(#c)" opacity=".7"/>
  <circle cx="40" cy="57.5" r="4" fill="${core}" stroke="${OUTLINE}" stroke-width="1.2"/>
  ${extra}
</svg>`;
}

/** ORION's fragmented emblem, used as its dialogue portrait. */
export function orionSvg(size = 96): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48">
  <rect width="48" height="48" fill="#0b0f2a"/>
  <circle cx="24" cy="24" r="16" fill="none" stroke="#ff5e7a" stroke-width="2.5" stroke-dasharray="14 5 6 9 18 4" opacity=".9"/>
  <circle cx="24" cy="24" r="10" fill="none" stroke="#a78bfa" stroke-width="1.5" stroke-dasharray="4 3"/>
  <circle cx="24" cy="24" r="4.5" fill="#ff5e7a"/>
  <rect x="6" y="20" width="14" height="2" fill="#5ef2ff" opacity=".6"/><rect x="30" y="29" width="12" height="1.6" fill="#5ef2ff" opacity=".5"/>
</svg>`;
}
