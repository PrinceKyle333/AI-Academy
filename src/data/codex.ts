/** The AI Codex: collectible concept cards, each unlocked by reaching a point in the story. */

export interface CodexCard {
  id: string;
  title: string;
  chapter: (typeof CODEX_CHAPTERS)[number];
  /** One-sentence definition. */
  body: string;
  /** A concrete, kid-friendly example. */
  example: string;
  /** Unlocked when this flag is set. */
  flag: string;
  /** Shown while locked. */
  hint: string;
}

export const CODEX: CodexCard[] = [
  { id: "ai", chapter: "Foundations", title: "Artificial Intelligence", flag: "met_nova", hint: "Meet Professor Nova.",
    body: "Any machine doing a task that seems smart, like recognizing faces, playing chess or understanding speech.",
    example: "BYTE is an AI. So is the spam filter in an email app." },
  { id: "rules", chapter: "Foundations", title: "Rule-Based AI", flag: "quiz_done", hint: "Finish the Orientation Challenge.",
    body: "AI that follows instructions a person wrote step by step. It never changes unless someone rewrites the rules.",
    example: "IF the room is cold, THEN turn on the heater." },
  { id: "ml", chapter: "Foundations", title: "Machine Learning", flag: "quiz_done", hint: "Finish the Orientation Challenge.",
    body: "AI that learns patterns from examples (data) instead of following hand-written rules.",
    example: "Show a model 10,000 labeled emails and it learns to spot spam on its own." },
  { id: "data", chapter: "Data", title: "Training Data", flag: "met_echo", hint: "Meet Echo in the Data Forest.",
    body: "The examples a model learns from. More, varied, accurate data usually means a smarter model.",
    example: "Photos from the forest's camera traps." },
  { id: "labels", chapter: "Data", title: "Labels", flag: "label_done", hint: "Label the camera-trap samples.",
    body: "The correct answer attached to each example. A model learns by matching examples to their labels.",
    example: "A photo of a rabbit, tagged 'rabbit'." },
  { id: "unclear", chapter: "Data", title: "When in Doubt, Leave It Out", flag: "label_done", hint: "Label the camera-trap samples.",
    body: "If you can't tell what an example shows, don't guess its label. A wrong label teaches the model a mistake.",
    example: "A blurry night photo goes in the 'unclear' pile." },
  { id: "dirty", chapter: "Data", title: "Dirty Data", flag: "clean_done", hint: "Clean the dataset at the Great Data Tree.",
    body: "Mistakes hiding in a dataset: wrong labels, duplicate files, corrupted images. Cleaning them makes a model smarter.",
    example: "img_0041 appearing twice in the same dataset." },
  { id: "balance", chapter: "Data", title: "Balanced Datasets", flag: "clean_done", hint: "Clean the dataset at the Great Data Tree.",
    body: "Having enough examples of every class. Unbalanced data makes a model guess the most common answer.",
    example: "46 bird photos but only 6 rabbit photos: the model ignores rabbits." },
  { id: "model", chapter: "Training", title: "Models", flag: "lab_circuit", hint: "Meet Circuit in the Neural Network Lab.",
    body: "The thing that learns. A model takes an input (like a picture) and produces an output (like 'circle').",
    example: "The vision network you train at the Vision Bench." },
  { id: "epoch", chapter: "Training", title: "Epochs", flag: "vision_done", hint: "Train at the Vision Bench.",
    body: "One full pass through all the training data. Models usually need many epochs to learn.",
    example: "15 epochs = the model studied every image 15 times." },
  { id: "validation", chapter: "Training", title: "Validation Data", flag: "vision_done", hint: "Train at the Vision Bench.",
    body: "Examples held back from training, used like a practice exam to check whether the model really learned.",
    example: "20% of your shape drawings were hidden from the model during training." },
  { id: "confidence", chapter: "Training", title: "Confidence", flag: "vision_done", hint: "Train at the Vision Bench.",
    body: "How sure a model is about each possible answer, as a probability. Being confident isn't the same as being right!",
    example: "'Triangle: 92%, Square: 6%, Circle: 2%'." },
  { id: "regression", chapter: "Training", title: "Regression", flag: "regress_done", hint: "Train at the Prediction Console.",
    body: "Predicting a number instead of a category.",
    example: "Predicting the glowberry harvest from hours of sunlight." },
  { id: "loss", chapter: "Training", title: "Loss", flag: "regress_done", hint: "Train at the Prediction Console.",
    body: "A score for how wrong the model is. Training means changing the model, step by step, to make the loss smaller.",
    example: "Mean squared error: the average of (prediction − truth)²." },
  { id: "lr", chapter: "Training", title: "Learning Rate", flag: "lr_exploded", hint: "Try a huge learning rate at the Prediction Console.",
    body: "How big each training step is. Too small is slow. Too big overshoots, and the loss explodes.",
    example: "0.5 found the line. 1.0 flung it off the chart." },
  { id: "neurons", chapter: "Networks", title: "Neurons & Layers", flag: "forge_done", hint: "Build a network at the Network Forge.",
    body: "A neuron does a little math on its inputs. Neurons are stacked in layers; hidden layers sit between input and output.",
    example: "2 inputs → 4 hidden neurons → 1 output." },
  { id: "activation", chapter: "Networks", title: "Activation Functions", flag: "forge_done", hint: "Build a network at the Network Forge.",
    body: "A small bend applied to each neuron's output. Without it, stacking layers could only ever make straight lines.",
    example: "tanh and ReLU." },
  { id: "boundary", chapter: "Networks", title: "Non-linear Boundaries", flag: "forge_nonlinear", hint: "Solve the Checkerboard or Bullseye in the Network Forge.",
    body: "Curvy decision boundaries need hidden layers. That's what makes neural networks so powerful.",
    example: "A circle around the bullseye's center dots." },
];

export const unlockedCodex = (flags: Record<string, boolean>) => CODEX.filter((c) => flags[c.flag]);
export const CODEX_CHAPTERS = ["Foundations", "Data", "Training", "Networks"] as const;
