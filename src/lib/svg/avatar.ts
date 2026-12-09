import type { Appearance } from "@/types/game";
import { shade } from "./color";

const OUTLINE = "#14183a";

/**
 * Builds the chibi character used everywhere: React previews, portraits and Phaser textures.
 * Full body uses a 64x96 viewBox; portrait crops to the head.
 */
export function avatarSvg(a: Appearance, opts: { portrait?: boolean; scale?: number } = {}): string {
  const s = opts.scale ?? 2;
  const [vbX, vbY, vw, vh] = opts.portrait ? [8, 3, 48, 48] : [0, 0, 64, 96];
  const hair = a.hairColor;
  const hairDark = shade(hair, -0.25);
  const hairLight = shade(hair, 0.35);
  const oc = a.outfitColor;
  const ocDark = shade(oc, -0.3);
  const skin = a.skinTone;
  const skinDark = shade(skin, -0.15);
  const acc = a.accentColor;

  const parts: string[] = [];
  const add = (svg: string) => parts.push(svg);

  if (!opts.portrait) add(`<ellipse cx="32" cy="91" rx="15" ry="3.5" fill="#000" opacity=".28"/>`);

  // Back hair
  if (a.hairStyle === "long") add(`<path d="M11 28 Q11 7 32 7 Q53 7 53 28 L55 64 Q48 68 44 58 L20 58 Q16 68 9 64 Z" fill="${hairDark}" stroke="${OUTLINE}" stroke-width="1.5"/>`);
  if (a.hairStyle === "bob") add(`<path d="M11 30 Q11 8 32 8 Q53 8 53 30 L54 47 Q49 51 45 46 L19 46 Q15 51 10 47 Z" fill="${hairDark}" stroke="${OUTLINE}" stroke-width="1.5"/>`);
  if (a.hairStyle === "ponytail") add(`<path d="M42 13 Q61 16 58 42 Q57 54 49 53 Q55 36 44 24 Z" fill="${hairDark}" stroke="${OUTLINE}" stroke-width="1.5" stroke-linejoin="round"/>`);
  if (a.hairStyle === "buns") add(`<circle cx="14" cy="13" r="7.5" fill="${hair}" stroke="${OUTLINE}" stroke-width="1.5"/><circle cx="50" cy="13" r="7.5" fill="${hair}" stroke="${OUTLINE}" stroke-width="1.5"/>`);

  // Legs + shoes
  add(`<g stroke="${OUTLINE}" stroke-width="1.5" stroke-linejoin="round">
    <rect x="24" y="73" width="7" height="14" rx="2" fill="#232a52"/>
    <rect x="33" y="73" width="7" height="14" rx="2" fill="#232a52"/>
    <rect x="22" y="85" width="10" height="5.5" rx="2.6" fill="#e8ecff"/>
    <rect x="32" y="85" width="10" height="5.5" rx="2.6" fill="#e8ecff"/>
  </g>`);

  // Torso by outfit
  const armColor = a.outfit === "labcoat" ? "#e8ecff" : a.outfit === "ranger" ? "#e8dcc0" : a.outfit === "overalls" ? acc : oc;
  const g = (inner: string) => `<g stroke="${OUTLINE}" stroke-width="1.5" stroke-linejoin="round">${inner}</g>`;
  switch (a.outfit) {
    case "academy":
      add(g(`<path d="M19 56 Q19 49 26 49 L38 49 Q45 49 45 56 L45 76 L19 76 Z" fill="${oc}"/>
        <path d="M26 49 L32 58 L38 49 Z" fill="#e8ecff"/>
        <path d="M31 55 L33 55 L34.5 64 L32 67 L29.5 64 Z" fill="${acc}"/>
        <rect x="19" y="70" width="26" height="3.5" fill="${ocDark}"/>`));
      add(`<circle cx="40" cy="60" r="2" fill="#ffc857"/>`);
      break;
    case "jacket":
      add(g(`<path d="M19 56 Q19 49 26 49 L38 49 Q45 49 45 56 L45 77 L19 77 Z" fill="${oc}"/>
        <path d="M27 49 L37 49 L36 77 L28 77 Z" fill="#2b335f"/>`));
      add(`<rect x="28" y="60" width="8" height="3" fill="${acc}"/><path d="M27 49 L24 60 M37 49 L40 60" stroke="${ocDark}" stroke-width="1.5"/>`);
      break;
    case "hoodie":
      add(g(`<path d="M18 57 Q18 49 26 49 L38 49 Q46 49 46 57 L45 76 L19 76 Z" fill="${oc}"/>
        <path d="M22 50 Q32 43 42 50 Q32 55 22 50 Z" fill="${ocDark}"/>
        <path d="M24 64 L40 64 L38 72 L26 72 Z" fill="${ocDark}"/>`));
      add(`<path d="M29.5 53 L29 60 M34.5 53 L35 60" stroke="#e8ecff" stroke-width="1.2" stroke-linecap="round"/>`);
      break;
    case "ranger":
      add(g(`<path d="M19 56 Q19 49 26 49 L38 49 Q45 49 45 56 L45 76 L19 76 Z" fill="#e8dcc0"/>
        <path d="M19 56 Q19 49 26 49 L29.5 49 L31 76 L19 76 Z" fill="${oc}"/>
        <path d="M45 56 Q45 49 38 49 L34.5 49 L33 76 L45 76 Z" fill="${oc}"/>
        <rect x="21" y="61" width="6.5" height="5.5" rx="1" fill="${ocDark}"/>
        <rect x="36.5" y="61" width="6.5" height="5.5" rx="1" fill="${ocDark}"/>`));
      add(`<path d="M24 54 Q26 51 28 54 Q26 57 24 54 Z" fill="${acc}"/><rect x="19" y="71" width="26" height="3" fill="#6b4e38"/>`);
      break;
    case "trench":
      add(g(`<path d="M18 56 Q18 49 26 49 L38 49 Q46 49 46 56 L48 81 L16 81 Z" fill="${oc}"/>
        <path d="M26 49 L32 60 L38 49 Z" fill="#141838"/>
        <path d="M32 60 L32 81" stroke="${ocDark}" stroke-width="1.5"/>`));
      add(`<path d="M26 49 L22 62 L28 58 Z M38 49 L42 62 L36 58 Z" fill="${ocDark}"/>
        <path d="M18 68 L46 68" stroke="${acc}" stroke-width="2.2"/>
        <path d="M26.5 49.5 L32 59.5 L37.5 49.5" stroke="${acc}" stroke-width="1.2" fill="none" opacity=".9"/>
        <circle cx="35" cy="64" r="1.1" fill="${acc}"/><circle cx="35" cy="73" r="1.1" fill="${acc}"/>`);
      break;
    case "overalls":
      add(g(`<path d="M19 56 Q19 49 26 49 L38 49 Q45 49 45 56 L45 76 L19 76 Z" fill="${acc}"/>
        <path d="M23 59 L41 59 L42 76 L22 76 Z" fill="${oc}"/>
        <path d="M24 49.5 L26 59 M40 49.5 L38 59" stroke="${oc}" stroke-width="3"/>`));
      add(`<circle cx="26" cy="60.5" r="1.3" fill="#ffc857"/><circle cx="38" cy="60.5" r="1.3" fill="#ffc857"/>
        <rect x="28.5" y="63" width="7" height="5" rx="1" fill="${ocDark}"/>
        <path d="M22 72 L42 72" stroke="${ocDark}" stroke-width="1" stroke-dasharray="2 1.5"/>`);
      break;
    case "labcoat":
      add(g(`<path d="M18 56 Q18 49 26 49 L38 49 Q46 49 46 56 L47 80 L17 80 Z" fill="#e8ecff"/>
        <path d="M28 49 L36 49 L34 67 L30 67 Z" fill="${oc}"/>`));
      add(`<path d="M28 49 L25 60 M36 49 L39 60 M32 67 L32 80" stroke="#b9c1e6" stroke-width="1.3"/>
        <rect x="38" y="62" width="5" height="5" rx="1" fill="none" stroke="#b9c1e6" stroke-width="1.2"/>
        <rect x="39.5" y="59.5" width="1.4" height="4" fill="${acc}"/>`);
      break;
  }

  // Arms + hands
  add(g(`<rect x="12.5" y="51" width="7" height="20" rx="3.5" fill="${armColor}"/>
    <rect x="44.5" y="51" width="7" height="20" rx="3.5" fill="${armColor}"/>
    <circle cx="16" cy="72.5" r="3.5" fill="${skin}"/>
    <circle cx="48" cy="72.5" r="3.5" fill="${skin}"/>`));

  // Scarf sits on the shoulders, under the head
  if (a.accessory === "scarf") {
    add(g(`<path d="M19 46 Q32 53 45 46 L45 53 Q32 59 19 53 Z" fill="${acc}"/>
      <path d="M36 54 L41 53 L43 65 L38 64 Z" fill="${shade(acc, -0.15)}"/>`));
  }

  // Neck, ears, head
  add(`<rect x="29" y="45" width="6" height="6" fill="${skinDark}"/>`);
  add(g(`<circle cx="13.5" cy="32" r="3.5" fill="${skin}"/><circle cx="50.5" cy="32" r="3.5" fill="${skin}"/>
    <circle cx="32" cy="30" r="19" fill="${skin}"/>`));

  // Face
  add(`<ellipse cx="25" cy="33.5" rx="2.6" ry="3.4" fill="#1a1530"/><ellipse cx="39" cy="33.5" rx="2.6" ry="3.4" fill="#1a1530"/>
    <circle cx="25.9" cy="32.3" r="1" fill="#fff"/><circle cx="39.9" cy="32.3" r="1" fill="#fff"/>
    <ellipse cx="21" cy="38.8" rx="2.6" ry="1.4" fill="#ff8aa0" opacity=".45"/><ellipse cx="43" cy="38.8" rx="2.6" ry="1.4" fill="#ff8aa0" opacity=".45"/>
    <path d="M29.5 40 Q32 42.4 34.5 40" stroke="#5a2a3a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    <path d="M22.5 28 Q25 26.8 27.5 28 M36.5 28 Q39 26.8 41.5 28" stroke="${hairDark}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);

  // Front hair
  const front: Record<Appearance["hairStyle"], string> = {
    crop: "M13 31 Q12 10 32 10 Q52 10 51 31 Q49 22 43 19 Q36 24 27 21 Q19 22 13 31 Z",
    spiky: "M12 33 L13 17 L19 20 L20 8 L27 15 L32 4 L37 14 L44 7 L45 19 L51 16 L52 33 Q48 22 40 21 Q32 24 24 21 Q16 23 12 33 Z",
    long: "M13 31 Q13 9 32 9 Q51 9 51 31 Q46 20 36 19 L33 23 L30 19 Q20 20 13 31 Z",
    bob: "M13 30 Q13 9 32 9 Q51 9 51 30 L50 25 Q32 28 14 25 Z",
    buns: "M13 31 Q12 10 32 10 Q52 10 51 31 Q46 21 33 20 L32 23 L31 20 Q18 21 13 31 Z",
    ponytail: "M13 31 Q12 9 32 9 Q52 9 51 31 Q48 21 40 18 Q30 22 21 21 Q15 24 13 31 Z",
    mohawk: "M13 30 Q13 14 32 12 Q51 14 51 30 Q47 22 32 21 Q17 22 13 30 Z",
  };
  if (a.hairStyle === "mohawk") {
    add(`<path d="${front.mohawk}" fill="${hair}" opacity=".45"/>`);
    add(`<path d="M27 22 Q25 7 32 1 Q39 7 37 22 Z" fill="${hair}" stroke="${OUTLINE}" stroke-width="1.5"/>`);
  } else {
    add(`<path d="${front[a.hairStyle]}" fill="${hair}" stroke="${OUTLINE}" stroke-width="1.5" stroke-linejoin="round"/>`);
    add(`<path d="M20 16 Q25.5 11.5 33 12.5" stroke="${hairLight}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".65"/>`);
  }

  // Head accessories
  switch (a.accessory) {
    case "visor":
      add(`<rect x="16.5" y="28" width="31" height="9.5" rx="4.75" fill="${acc}" opacity=".78" stroke="${OUTLINE}" stroke-width="1.3"/>
        <path d="M20 30.5 L30 30.5" stroke="#fff" stroke-width="1.2" opacity=".8" stroke-linecap="round"/>`);
      break;
    case "headphones":
      add(`<path d="M12 31 Q12 4.5 32 4.5 Q52 4.5 52 31" fill="none" stroke="#1d2450" stroke-width="3.5"/>
        <rect x="8" y="25.5" width="8" height="13" rx="3" fill="${acc}" stroke="${OUTLINE}" stroke-width="1.4"/>
        <rect x="48" y="25.5" width="8" height="13" rx="3" fill="${acc}" stroke="${OUTLINE}" stroke-width="1.4"/>`);
      break;
    case "leafcrown":
      add([[-55, 15], [-35, 11], [-15, 9], [5, 9], [25, 11], [45, 15]].map(([dx, rot], i) => {
        const x = 32 + dx * 0.36;
        const y = 12 + Math.abs(dx) * 0.06;
        return `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="2.4" transform="rotate(${dx < 0 ? -rot : rot} ${x} ${y})" fill="${i % 2 ? "#29c4a9" : "#5dffb0"}" stroke="${OUTLINE}" stroke-width="1"/>`;
      }).join("") + `<circle cx="32" cy="9.5" r="2.4" fill="${acc}" stroke="${OUTLINE}" stroke-width="1"/>`);
      break;
    case "neuralband":
      add(`<path d="M13.5 23 Q32 15 50.5 23" stroke="#1d2450" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M20 20 L26 17.6 L32 16.8 L38 17.6 L44 20" stroke="${acc}" stroke-width="1" fill="none" opacity=".9"/>
        <circle cx="20" cy="20" r="2" fill="${acc}"/><circle cx="32" cy="16.8" r="2.4" fill="${acc}"/><circle cx="44" cy="20" r="2" fill="${acc}"/>
        <circle cx="26" cy="17.6" r="1.4" fill="#fff"/><circle cx="38" cy="17.6" r="1.4" fill="#fff"/>`);
      break;
    case "shades":
      add(`<path d="M14 31 L50 31" stroke="#1d2450" stroke-width="2"/>
        <path d="M17 29.5 L30 29.5 L29 36.5 Q23.5 39 18 36.5 Z" fill="#141838" stroke="${OUTLINE}" stroke-width="1.2"/>
        <path d="M34 29.5 L47 29.5 L46 36.5 Q40.5 39 35 36.5 Z" fill="#141838" stroke="${OUTLINE}" stroke-width="1.2"/>
        <path d="M19.5 31.5 L24 31.5 M36.5 31.5 L41 31.5" stroke="${acc}" stroke-width="1.4" stroke-linecap="round"/>`);
      break;
    case "halo":
      add(`<ellipse cx="32" cy="6.5" rx="15" ry="3.6" fill="none" stroke="${acc}" stroke-width="2.4" opacity=".9"/>
        <ellipse cx="32" cy="6.5" rx="15" ry="3.6" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="6 5" opacity=".9"/>
        <circle cx="32" cy="2.9" r="2" fill="#5dffb0" stroke="${OUTLINE}" stroke-width=".8"/>`);
      break;
    case "goggles":
      add(`<path d="M13 19 Q32 13 51 19" stroke="#1d2450" stroke-width="3" fill="none"/>
        <circle cx="25" cy="17.5" r="5.5" fill="${acc}" opacity=".9" stroke="#1d2450" stroke-width="2"/>
        <circle cx="39" cy="17.5" r="5.5" fill="${acc}" opacity=".9" stroke="#1d2450" stroke-width="2"/>
        <circle cx="23.5" cy="16" r="1.4" fill="#fff"/><circle cx="37.5" cy="16" r="1.4" fill="#fff"/>`);
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${vw * s}" height="${vh * s}" viewBox="${vbX} ${vbY} ${vw} ${vh}">${parts.join("")}</svg>`;
}
