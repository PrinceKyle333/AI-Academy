import type { DialogueLine, InteractableId } from "@/types/game";

export interface DialogueResult {
  lines: DialogueLine[];
  /** Flags set when the conversation finishes. */
  setFlags?: string[];
  xp?: number;
  achievements?: string[];
}

interface Ctx {
  name: string;
  flags: Record<string, boolean>;
}

const L = (speaker: DialogueLine["speaker"], text: string, extra: Partial<DialogueLine> = {}): DialogueLine => ({ speaker, text, ...extra });

export function dialogueFor(id: InteractableId, { name, flags }: Ctx): DialogueResult | null {
  switch (id) {
    case "nova":
      if (!flags.met_nova) {
        return {
          lines: [
            L("nova", `Ah — you must be ${name}. Welcome to NEXUS Academy. I'm Professor Nova, director of this place.`),
            L("nova", "You've arrived at a difficult time. ORION, the AI that connects every system in NEXUS, has... fragmented. Whole regions have gone dark."),
            L("nova", "We can't simply reboot it. Intelligence like ORION's isn't programmed line by line — it's learned. And learning must be taught."),
            L("nova", "That's where you come in. Every trainer here is paired with a companion. Yours has been charging for weeks. BYTE — wake up."),
            L("byte", "...zzz— SYSTEM ONLINE! Hello! I am BYTE! I have analyzed 500 images and I am ready for ANYTHING!", { mood: "excited", event: "byte_wake" }),
            L("player", "Nice to meet you, BYTE. So... can you recognize this?"),
            L("byte", "Analyzing... analyzing... That is definitely a sandwich.", { mood: "happy" }),
            L("player", "It's my academy badge."),
            L("byte", "...I may need more training data.", { mood: "confused" }),
            L("nova", "Ha! And there's lesson one. An AI only knows what its data has taught it. Five hundred pictures of food, and everything looks like lunch."),
            L("nova", "Go meet your classmates, Pixel and Circuit. Then take the Orientation Challenge at the Mission Board. Off you go."),
          ],
          setFlags: ["met_nova", "byte_online"],
          xp: 20,
          achievements: ["byte_online"],
        };
      }
      if (!flags.quiz_done) {
        return {
          lines: [
            L("nova", "Pixel usually hangs around the west gardens; Circuit is never far from the Mission Board. Talk to both, then try the challenge."),
            L("byte", "I'll keep scanning for sandwiches. I mean, badges. I mean, HELPING.", { mood: "happy" }),
          ],
        };
      }
      return {
        lines: [
          L("nova", `Well done, ${name}. You already understand more than most first-years: not every AI learns, but the ones that do are only as good as their data.`),
          L("nova", "The World Gate is calibrating to the Data Forest — our first step toward restoring ORION. Rest up. Your real training starts soon."),
        ],
      };

    case "pixel":
      if (!flags.met_nova) return { lines: [L("pixel", "Oh! A new face! Check in with Professor Nova first — she's on the academy steps. She gets twitchy about protocol.")] };
      if (!flags.met_pixel) {
        return {
          lines: [
            L("pixel", "Hi hi! You're the new trainer? I'm Pixel — computer vision is my thing. I teach machines to SEE!"),
            L("pixel", "Is that your companion? Cute! My first model once labeled my cat as a 'fuzzy loaf of bread'."),
            L("byte", "Was it... a loaf?", { mood: "confused" }),
            L("pixel", "It was a CAT, BYTE. But every photo I'd trained it on was bread. So bread was all it knew."),
            L("pixel", "Moral of the story: garbage data in, garbage predictions out! See you in the Data Forest!"),
          ],
          setFlags: ["met_pixel"],
          xp: 10,
        };
      }
      return {
        lines: [
          L("pixel", "Fun fact: a computer sees a photo as a giant grid of numbers. Every pixel is just brightness values. I'm basically named after a number!"),
          L("byte", "I am also basically a number. We are cousins!", { mood: "happy" }),
        ],
      };

    case "circuit":
      if (!flags.met_nova) return { lines: [L("circuit", "Not now, rookie. Check in with the Professor first.")] };
      if (!flags.met_circuit) {
        return {
          lines: [
            L("circuit", "So you're the one Nova's been talking about. Circuit. Neural networks. Top of the class."),
            L("circuit", "Don't get comfortable. Training an AI isn't pressing a button — it's thousands of tiny mistakes, corrected one at a time."),
            L("byte", "I make LOTS of mistakes! Does that mean I'm learning a lot?", { mood: "happy" }),
            L("circuit", "...Only if something tells you you were wrong. That's what 'loss' is for. You'll see."),
            L("circuit", "The Orientation Challenge is on the board. Let's see if you're actually competition."),
          ],
          setFlags: ["met_circuit"],
          xp: 10,
        };
      }
      return {
        lines: flags.quiz_done
          ? [L("circuit", "Not bad, rookie. I'll be watching your scores."), L("byte", "He's smiling on the inside. 72% confidence.", { mood: "happy" })]
          : [L("circuit", "The board's right there. What are you waiting for?")],
      };

    case "orion":
      return {
        lines: [
          L("orion", "NEXUS CORE ▓▓░ SIGNAL INTEGRITY: 12% ░▓ KNOWLEDGE CLUSTERS: FRAGMENTED"),
          L("orion", "...re-st0re... the n-netw0rk... t r a i n e r ..."),
          L("byte", "Brrr. That gives my circuits the shivers. Professor Nova says each region holds a piece of ORION's lost knowledge.", { mood: "sad" }),
        ],
        setFlags: ["orion_seen"],
        xp: flags.orion_seen ? 0 : 5,
      };

    case "academy":
      return {
        lines: flags.byte_online
          ? [L("byte", "Locked! The lecture halls open after orientation week. Until then, the plaza is our classroom.", { mood: "idle" })]
          : [L("system", "The lecture hall doors are sealed during orientation week.")],
      };

    case "gate":
      if (!flags.quiz_done) {
        return {
          lines: flags.byte_online
            ? [L("byte", "The World Gate! It connects the academy to every region of NEXUS... but it stays sealed until we finish orientation.", { mood: "idle" })]
            : [L("system", "WORLD GATE — sealed. New trainers must complete orientation.")],
        };
      }
      return {
        lines: [
          L("byte", "The gate is syncing with the Data Forest... 47%... 48%... This could take a while.", { mood: "confused" }),
          L("system", "The Data Forest region arrives in the next build of AI Academy."),
        ],
      };

    default:
      return null;
  }
}
