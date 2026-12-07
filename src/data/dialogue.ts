import type { DialogueLine, InteractableId, RegionId } from "@/types/game";
import { TRAP_IDS, sampleFlag } from "./missions";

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
  region: RegionId;
}

const L = (speaker: DialogueLine["speaker"], text: string, extra: Partial<DialogueLine> = {}): DialogueLine => ({ speaker, text, ...extra });

export function dialogueFor(id: InteractableId, ctx: Ctx): DialogueResult | null {
  if (ctx.region === "forest") return forestDialogue(id, ctx);
  if (ctx.region === "lab") return labDialogue(id, ctx);
  const { name, flags } = ctx;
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
      if (flags.lab_restored && flags.nova_lab_report) {
        return {
          lines: [
            L("nova", "The gates to the next regions are still stabilizing. I'll call you the moment one opens."),
            L("nova", "Until then: replay your challenges for 3 stars, finish the daily missions, and see how much of the Codex you can collect."),
          ],
        };
      }
      if (flags.lab_restored) {
        return {
          lines: [
            L("nova", `The Neural Network Lab is humming again, ${name}. ORION's signal has never been this strong since the fall.`),
            L("nova", "You've trained models that see, predict and think. That's what real AI engineers do every day."),
            L("nova", "The next regions are still dark, but ORION's signal is getting stronger every day. Their gates will stabilize soon."),
          ],
          setFlags: ["nova_lab_report"],
          xp: 25,
        };
      }
      if (flags.forest_restored && flags.nova_forest_report) {
        return {
          lines: [
            L("nova", "The Neural Network Lab is reachable through the World Gate now. Circuit is already down there, probably reorganizing my cables."),
            L("nova", "That's where you'll train real neural networks. Go on!"),
          ],
        };
      }
      if (flags.forest_restored) {
        return {
          lines: [
            L("nova", `${name}! The Data Forest is glowing again. ORION's signal jumped the moment the Great Data Tree woke up.`),
            L("nova", "You learned the most important truth in machine learning: a model is built out of its data. Collect it carefully, label it honestly, keep it clean."),
            L("nova", "Now that you have good data, it's time to train real models. The World Gate can reach the Neural Network Lab — Circuit will meet you there."),
          ],
          setFlags: ["nova_forest_report"],
          xp: flags.nova_forest_report ? 0 : 20,
        };
      }
      return {
        lines: [
          L("nova", `Well done, ${name}. You already understand more than most first-years: not every AI learns, but the ones that do are only as good as their data.`),
          L("nova", "The World Gate is open to the Data Forest — our first step toward restoring ORION. A researcher named Echo is waiting for you there."),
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
        lines: flags.lab_restored
          ? [L("circuit", "Three working models, rookie. Okay. You're officially competition."), L("byte", "He said 'competition'! That's practically a hug.", { mood: "excited" })]
          : flags.forest_restored
            ? [L("circuit", "Data's done? Good. Meet me in the Neural Network Lab. That's where the real training happens.")]
            : flags.quiz_done
              ? [L("circuit", "Not bad, rookie. I'll be watching your scores."), L("byte", "He's smiling on the inside. 72% confidence.", { mood: "happy" })]
              : [L("circuit", "The board's right there. What are you waiting for?")],
      };

    case "orion":
      return {
        lines: [
          ...(flags.lab_restored
            ? [
                L("orion", "NEXUS CORE ▓▓▓▓▓░ SIGNAL INTEGRITY: 46% ░ CLUSTERS 'DATA', 'NEURONS' — RESTORED"),
                L("orion", "...I can... learn again... thank you, trainer..."),
                L("byte", "ORION said a whole sentence! Almost half of ORION is back!", { mood: "excited" }),
              ]
            : flags.forest_restored
            ? [
                L("orion", "NEXUS CORE ▓▓▓░ SIGNAL INTEGRITY: 27% ░ KNOWLEDGE CLUSTER 'DATA' — RESTORED"),
                L("orion", "...trainer... thank y0u... the forest r-remembers..."),
                L("byte", "It's getting stronger! One region down. ORION sounds a little less spooky now.", { mood: "happy" }),
              ]
            : [
                L("orion", "NEXUS CORE ▓▓░ SIGNAL INTEGRITY: 12% ░▓ KNOWLEDGE CLUSTERS: FRAGMENTED"),
                L("orion", "...re-st0re... the n-netw0rk... t r a i n e r ..."),
                L("byte", "Brrr. That gives my circuits the shivers. Professor Nova says each region holds a piece of ORION's lost knowledge.", { mood: "sad" }),
              ]),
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
      return null; // opens the world map

    default:
      return null;
  }
}

function forestDialogue(id: InteractableId, { name, flags }: Ctx): DialogueResult | null {
  const samples = TRAP_IDS.filter((t) => flags[sampleFlag(t)]).length;
  switch (id) {
    case "echo":
      if (!flags.met_echo) {
        return {
          lines: [
            L("echo", "Oh — a trainer. Sorry, I don't get many visitors. I'm Echo. I study the forest's AI."),
            L("echo", "This whole forest is watched by camera traps. Their photos teach the forest's AI which animals live here — so it knows when something's wrong."),
            L("byte", "Ooh! Can it recognize sandwiches?", { mood: "excited" }),
            L("echo", "...It recognizes birds, rabbits and squirrels. Or it did. When ORION fell, the cameras kept clicking, but nobody labeled the photos."),
            L("echo", "An AI can't learn from a pile of photos alone. It needs labels — the right answer attached to each example. That's called a labeled dataset."),
            L("echo", "Here's the plan. Collect the photos from six camera traps around the forest. Bring them to my labeling table. Then we'll feed the Great Data Tree."),
            L("byte", `Field work! ${name}, I'll carry the photos. I have 4 gigabytes of pocket space!`, { mood: "happy" }),
          ],
          setFlags: ["met_echo"],
          xp: 15,
        };
      }
      if (flags.forest_restored) {
        return {
          lines: [
            L("echo", "Listen... the cameras are humming again. The forest's AI is identifying animals faster than ever."),
            L("echo", "Remember what we did: collect, label, clean, balance. Every great model starts exactly like that."),
            L("byte", "I can now tell a rabbit from a bird with 94% confidence. Still working on badges.", { mood: "happy" }),
          ],
        };
      }
      if (samples < TRAP_IDS.length) {
        return {
          lines: [
            L("echo", `You've got ${samples} of ${TRAP_IDS.length} samples. The camera traps blink green — a few are across the stream, so use the bridge.`),
            L("echo", "More examples is better. A model that only ever saw three photos would be guessing."),
          ],
        };
      }
      if (!flags.label_done) return { lines: [L("echo", "All six cameras! Perfect. Take the photos to the labeling table, right beside my tent.")] };
      return {
        lines: [
          L("echo", "Labels done — nice work. But real datasets are messy. Before training, we have to clean it."),
          L("echo", "Take it to the console at the Great Data Tree, north across the bridge. Look for anything that would teach the model the wrong lesson."),
        ],
      };

    case "pixel":
      if (!flags.forest_pixel) {
        return {
          lines: [
            L("pixel", "You made it! Isn't this place GORGEOUS? I'm here checking camera angles for my computer vision project."),
            L("pixel", "Pro tip for labeling: look for the shape, not the color. At night the cameras turn everything green!"),
            L("pixel", "And if a photo is too blurry to be SURE? Don't guess. A wrong label is worse than no label."),
            L("byte", "Noted! Never guess. Unless it's a sandwich.", { mood: "happy" }),
          ],
          setFlags: ["forest_pixel"],
          xp: 10,
        };
      }
      return {
        lines: flags.forest_restored
          ? [L("pixel", "The tree is glowing! Data is basically sunlight for AI. Okay, that's a bit dramatic. But TRUE.")]
          : [L("pixel", "Variety matters: near, far, day, night, half out of frame. The more ways a model sees something, the better it recognizes it.")],
      };

    case "tent":
      return {
        lines: [
          L("system", "Echo's tent is packed with notebooks, spare camera batteries and a very old thermos."),
          L("byte", "A notebook labeled 'Rabbits: 6'. 'Birds: 46'. Hmm... that seems lopsided.", { mood: "confused" }),
        ],
      };

    case "station":
      if (!flags.met_echo) return { lines: [L("byte", "A table covered in empty photo trays. Whoever runs this camp might know what it's for.", { mood: "confused" })] };
      if (samples < TRAP_IDS.length) {
        return { lines: [L("byte", `We only have ${samples} of ${TRAP_IDS.length} samples. Let's check the rest of the camera traps first!`, { mood: "idle" })] };
      }
      return null; // opens the labeling game

    case "tree":
      if (flags.clean_done) {
        return {
          lines: [
            L("system", "The Great Data Tree hums softly. Light flows through its circuit-veins."),
            L("byte", "I can feel it... one piece of ORION's knowledge, back where it belongs.", { mood: "happy" }),
          ],
        };
      }
      if (!flags.label_done) {
        return {
          lines: flags.met_echo
            ? [L("byte", "The console says: 'AWAITING LABELED DATASET'. We need to collect and label the samples first.", { mood: "idle" })]
            : [L("system", "An enormous tree with glowing circuit-veins. Its upload console is dark.")],
        };
      }
      return null; // opens the cleaning game

    case "fgate":
      return null; // opens the world map

    default:
      if (id.startsWith("trap-")) {
        if (!flags.met_echo) return { lines: [L("byte", "A camera trap! It's blinking like it has something to show us. Maybe someone at the camp knows about these.", { mood: "confused" })] };
        if (flags[sampleFlag(id)]) return { lines: [L("byte", "We already collected this camera's photos.", { mood: "idle" })] };
        return null; // collected directly
      }
      return null;
  }
}

function labDialogue(id: InteractableId, { name, flags }: Ctx): DialogueResult | null {
  const done = ["vision_done", "regress_done", "forge_done"].filter((f) => flags[f]).length;
  switch (id) {
    case "circuit":
      if (!flags.lab_circuit) {
        return {
          lines: [
            L("circuit", "Took you long enough. Welcome to the Neural Network Lab. My favorite place in NEXUS."),
            L("circuit", "When ORION fell, the Neural Core went dark. Every station down here trains a different kind of model, and every model you train sends power back into the core."),
            L("circuit", "West wing: the Vision Bench. Teach a network to recognize shapes from pixels."),
            L("circuit", "East wing: the Prediction Console. Train a model to predict numbers. Careful with the learning rate."),
            L("circuit", "North: the Network Forge. Design your own network, layer by layer."),
            L("byte", "Real neural networks? Like... my cousins?", { mood: "excited" }),
            L("circuit", "Exactly like your cousins, BYTE. Except these ones actually learn. ...Kidding. Mostly. Go."),
          ],
          setFlags: ["lab_circuit"],
          xp: 15,
        };
      }
      if (flags.lab_restored) {
        return {
          lines: [
            L("circuit", "Listen to that core hum. You did that."),
            L("circuit", "Come back anytime and try for better scores. A real engineer never stops tuning."),
          ],
        };
      }
      if (done === 3) {
        return {
          lines: [
            L("circuit", "All three stations are green. Stand back. I'm bringing the Neural Core online.", { event: "core_online" }),
            L("system", "NEURAL CORE — POWER 100% · LINK TO ORION RE-ESTABLISHED"),
            L("byte", "I can feel ORION thinking! Little sparks everywhere!", { mood: "excited" }),
            L("circuit", `...Fine. I'll say it. That was impressive, ${name}. You trained a vision model, a regression model and a network you designed yourself.`),
            L("circuit", "Go tell the Professor. And don't let it go to your head, rookie."),
          ],
          setFlags: ["lab_restored"],
          achievements: ["lab_restored"],
          xp: 40,
        };
      }
      return {
        lines: [
          L("circuit", `${done} of 3 stations done. ${!flags.vision_done ? "Vision Bench is in the west wing. " : ""}${!flags.regress_done ? "Prediction Console is east. " : ""}${!flags.forge_done ? "Network Forge is north, behind the core." : ""}`.trim()),
          L("circuit", "Remember: low loss is good, but the real test is data the model has never seen."),
        ],
      };

    case "core":
      return {
        lines: [
          L("system", `NEURAL CORE — POWER ${Math.round((done / 3) * 100)}%`),
          L("byte", done === 3 ? "It's glowing like crazy! Every neuron is firing." : "Each station we finish lights up more of these neurons. Let's power it up!", { mood: done === 3 ? "excited" : "idle" }),
        ],
      };

    case "vision":
    case "regress":
    case "forge":
      if (!flags.lab_circuit) return { lines: [L("byte", "A training station! But it's locked. Circuit is waiting by the core. Let's ask him how it works.", { mood: "idle" })] };
      return null; // opens the lab

    case "lgate":
      return null; // opens the world map

    default:
      return null;
  }
}
