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
  if (ctx.region === "city") return cityDialogue(id, ctx);
  if (ctx.region === "valley") return valleyDialogue(id, ctx);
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
      if (flags.orion_restored) {
        return {
          lines: [
            L("nova", `Listen to that hum, ${name}. ORION is whole again, and learning every second.`),
            L("nova", "The academy will be teaching your missions to first-years for decades. Come back anytime: there are always better scores to chase and new data to collect."),
            L("byte", "And sandwiches to identify! I'm VERY good at those now.", { mood: "excited" }),
          ],
        };
      }
      if (flags.finale_nova) {
        return {
          lines: [
            L("nova", "ORION is waiting for you at the plaza. Rebuild its learning pipeline, step by step, the way you learned it."),
            L("byte", "We've got this. We literally did every step already!", { mood: "happy" }),
          ],
        };
      }
      if (flags.valley_restored) {
        return {
          lines: [
            L("nova", `${name}. The Forecast Beacon is lit. Every region of NEXUS is restored.`),
            L("nova", "ORION's knowledge is back: data from the forest, neurons from the lab, classes from the city, predictions from the valley."),
            L("nova", "But knowledge alone isn't intelligence. ORION has forgotten how to put it together: how to learn. Its learning pipeline is scrambled."),
            L("nova", "You know that pipeline better than anyone now. You've walked every step of it. Go to the ORION Signal and rebuild it."),
            L("byte", "This is it! The big one! I'm only a little bit nervous. 61% nervous.", { mood: "excited" }),
          ],
          setFlags: ["finale_nova"],
          xp: 30,
        };
      }
      if (flags.city_restored && flags.nova_city_report) {
        return {
          lines: [
            L("nova", "Prediction Valley is open through the World Gate. Juniper is expecting you at the farm."),
            L("nova", "Classification sorts things into groups. Prediction guesses numbers. The valley will teach you the difference between a good guess and a lucky one."),
          ],
        };
      }
      if (flags.city_restored) {
        return {
          lines: [
            L("nova", `The City Sorter is back online, ${name}! Parcels, messages, newcomers: all in the right place again.`),
            L("nova", "Classification is everywhere: spam filters, medical scans, even BYTE recognizing your face. And you learned the hard part: deciding which mistakes matter most."),
            L("nova", "One region left. Prediction Valley's gate just stabilized. Juniper, the valley's forecaster, could use your help."),
          ],
          setFlags: ["nova_city_report"],
          xp: 25,
        };
      }
      if (flags.lab_restored && flags.nova_lab_report) {
        return {
          lines: [
            L("nova", "Classification City is reachable through the World Gate. Sora, the city's engineer, is waiting by the City Sorter."),
            L("byte", "Neon lights and sorting machines. I've been training my whole life for this. Well, for three weeks.", { mood: "happy" }),
          ],
        };
      }
      if (flags.lab_restored) {
        return {
          lines: [
            L("nova", `The Neural Network Lab is humming again, ${name}. ORION's signal has never been this strong since the fall.`),
            L("nova", "You've trained models that see, predict and think. That's what real AI engineers do every day."),
            L("nova", "And good news: Classification City's gate has stabilized. The City Sorter has been sending parcels to the wrong districts for weeks. Sora will meet you there."),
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
          ...(flags.orion_restored
            ? [
                L("orion", "NEXUS CORE ▓▓▓▓▓▓▓▓▓▓ SIGNAL INTEGRITY: 100% ░ ALL CLUSTERS ONLINE ░ LEARNING: ACTIVE"),
                L("orion", `Hello, ${name}. I am learning from today's data: 40,212 new examples. Thank you for teaching me how.`),
                L("byte", "ORION said hello to US! I'm putting this in my long-term memory. Forever.", { mood: "excited" }),
              ]
            : flags.valley_restored
            ? [
                L("orion", "NEXUS CORE ▓▓▓▓▓▓▓▓░ SIGNAL INTEGRITY: 82% ░ ALL CLUSTERS RESTORED ░ LEARNING PIPELINE: SCRAMBLED"),
                L("orion", "I remember... everything. But I cannot... learn. Help me... put the pieces in order..."),
                L("byte", "Professor Nova will know what to do. Let's go talk to her!", { mood: "happy" }),
              ]
            : flags.city_restored
            ? [
                L("orion", "NEXUS CORE ▓▓▓▓▓▓░ SIGNAL INTEGRITY: 64% ░ CLUSTERS 'DATA', 'NEURONS', 'CLASSES' — RESTORED"),
                L("orion", "I can tell things apart again... trainer. One region... remains."),
                L("byte", "Almost two-thirds of ORION! The valley is next.", { mood: "excited" }),
              ]
            : flags.lab_restored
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

function cityDialogue(id: InteractableId, { name, flags }: Ctx): DialogueResult | null {
  const done = ["tree_done", "knn_done", "filter_done"].filter((f) => flags[f]).length;
  switch (id) {
    case "sora":
      if (!flags.city_sora) {
        return {
          lines: [
            L("sora", "Whoa, a trainer! Finally. I'm Sora. I keep Classification City running. Or I did, until ORION fell."),
            L("sora", "This whole city runs on sorting. Every parcel, every message, every new citizen gets put in the right class by the City Sorter. That's classification."),
            L("sora", "Since the fall, the Sorter's three classifiers forgot everything. Parcels go to the wrong dock, spam floods the inbox, and the census is a mess."),
            L("sora", "West side: the Sorting Office. Build a decision tree for the parcels. East: the Census Kiosk. Place newcomers using their nearest neighbors."),
            L("sora", "And up north, the Message Tower's spam filter. That one's tricky: you'll have to decide which mistakes are worse."),
            L("byte", "Sorting? I LOVE sorting! I once sorted 500 pictures into 'sandwich' and... 'sandwich'.", { mood: "excited" }),
            L("sora", "...Right. Well, today you'll learn about features: the clues that tell things apart. Go get 'em."),
          ],
          setFlags: ["city_sora"],
          xp: 15,
        };
      }
      if (flags.city_restored) {
        return {
          lines: [
            L("sora", "Look at those parcels fly. Right dock, every time. You did that."),
            L("sora", "Come back whenever you like and try for better scores. A classifier is never really finished."),
          ],
        };
      }
      if (done === 3) {
        return {
          lines: [
            L("sora", "Tree, neighbors, filter: all three classifiers rebuilt. Stand back. I'm rebooting the City Sorter.", { event: "sorter_online" }),
            L("system", "CITY SORTER — ONLINE · 3 CLASSIFIERS LOADED · LINK TO ORION RE-ESTABLISHED"),
            L("byte", "Everything's going to the right place! The parcels look so happy!", { mood: "excited" }),
            L("sora", `That's it, ${name}. You learned what every classifier needs: good features, a smart way to decide, and honesty about its mistakes.`),
            L("sora", "Go tell Professor Nova. And hey, visit again. The city's more fun with you around."),
          ],
          setFlags: ["city_restored"],
          achievements: ["city_restored"],
          xp: 40,
        };
      }
      return {
        lines: [
          L("sora", `${done} of 3 classifiers fixed. ${!flags.tree_done ? "The Sorting Office is west of the plaza. " : ""}${!flags.knn_done ? "The Census Kiosk is east. " : ""}${!flags.filter_done ? "The Message Tower is north, up the avenue." : ""}`.trim()),
          L("sora", "Remember: a classifier is only as good as the clues it looks at."),
        ],
      };

    case "sorter":
      return {
        lines: [
          L("system", `CITY SORTER — ${done}/3 CLASSIFIERS ONLINE${done === 3 ? " · READY TO REBOOT" : ""}`),
          L("byte", done === 3 ? "All three rings are glowing! Let's tell Sora." : "Each ring is one classifier. Let's light them all up!", { mood: done === 3 ? "excited" : "idle" }),
        ],
      };

    case "fountain":
      return {
        lines: [
          L("system", "The fountain is full of coins. A sign reads: 'Wishes classified within 3-5 business days.'"),
          L("byte", "I wish for... more training data! And a hat.", { mood: "happy" }),
        ],
        setFlags: ["fountain_wish"],
        xp: flags.fountain_wish ? 0 : 5,
      };

    case "tree":
    case "knn":
    case "filter":
      if (!flags.city_sora) return { lines: [L("byte", "This kiosk is locked. Sora is in the middle of the plaza, next to the big tower. Let's say hi first!", { mood: "idle" })] };
      return null; // opens the challenge

    default:
      return null;
  }
}

function valleyDialogue(id: InteractableId, { name, flags }: Ctx): DialogueResult | null {
  const done = ["forecast_done", "curve_done", "cluster_done"].filter((f) => flags[f]).length;
  switch (id) {
    case "juniper":
      if (!flags.valley_juniper) {
        return {
          lines: [
            L("juniper", "Well, hello there! You must be the trainer everyone's talking about. I'm Juniper, the valley's forecaster."),
            L("juniper", "Prediction Valley grows food for all of NEXUS. Every season, farmers ask me: how much will we harvest? When will it bloom? I used to answer with ORION's help."),
            L("juniper", "Now my forecasts are... guesses. And a guess with nothing behind it is just luck."),
            L("juniper", "Three things need fixing. The Weather Station on the west hill needs the right clues. The Old Observatory on the east ridge needs an honest growth curve."),
            L("juniper", "And past the river, the Orchard Barn. Nobody remembers which trees are which, and there are no labels. We'll have to find the groups ourselves."),
            L("byte", "Predicting the future? Like a fortune teller? I see... a sandwich in your future.", { mood: "happy" }),
            L("juniper", "Ha! Not magic, BYTE. Patterns. The past, done carefully, tells you a lot about tomorrow."),
          ],
          setFlags: ["valley_juniper"],
          xp: 15,
        };
      }
      if (flags.valley_restored) {
        return {
          lines: [
            L("juniper", "The Beacon's sweeping the fields again. Best forecast we've had in years."),
            L("juniper", `Go on, ${name}. Professor Nova will want to hear about this. I think ORION's almost home.`),
          ],
        };
      }
      if (done === 3) {
        return {
          lines: [
            L("juniper", "Weather, growth and orchard: all three done! Let's light the Forecast Beacon.", { event: "beacon_online" }),
            L("system", "FORECAST BEACON — LIT · VALLEY FORECASTS ONLINE · LINK TO ORION RE-ESTABLISHED"),
            L("byte", "It's so bright! I can see tomorrow from here! ...It looks sunny.", { mood: "excited" }),
            L("juniper", `You picked honest clues, you didn't fall for a curve that memorized the noise, and you found patterns nobody labeled. That's real forecasting, ${name}.`),
            L("juniper", "Every region is restored now. Hurry back to the academy. I have a feeling ORION is waiting for you."),
          ],
          setFlags: ["valley_restored"],
          achievements: ["valley_restored"],
          xp: 40,
        };
      }
      return {
        lines: [
          L("juniper", `${done} of 3 done. ${!flags.forecast_done ? "The Weather Station is up the west hill. " : ""}${!flags.curve_done ? "The Old Observatory is on the east ridge. " : ""}${!flags.cluster_done ? "The Orchard Barn is across the bridge, to the north." : ""}`.trim()),
          L("juniper", "Always check your forecasts on days you didn't learn from. That's the only honest test."),
        ],
      };

    case "beacon":
      return {
        lines: [
          L("system", `FORECAST BEACON — ${done}/3 LENSES LIT`),
          L("byte", done === 3 ? "All three lenses are glowing! Juniper's going to love this." : "Each lens lights up when we fix one forecast. Let's light them all!", { mood: done === 3 ? "excited" : "idle" }),
        ],
      };

    case "forecast":
    case "curve":
    case "cluster":
      if (!flags.valley_juniper) return { lines: [L("byte", "Hmm, it's switched off. Juniper's by the farmhouse, just north of the gate. Let's ask her!", { mood: "idle" })] };
      return null; // opens the challenge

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
