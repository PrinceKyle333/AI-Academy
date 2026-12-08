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
  { id: "features", chapter: "Classification", title: "Features", flag: "city_sora", hint: "Meet Sora in Classification City.",
    body: "The measurable clues a model looks at to make its decision.",
    example: "A parcel's weight, size and whether it's marked fragile." },
  { id: "classification", chapter: "Classification", title: "Classification", flag: "city_sora", hint: "Meet Sora in Classification City.",
    body: "Predicting which category (class) something belongs to.",
    example: "Is this message spam or not spam?" },
  { id: "tree", chapter: "Classification", title: "Decision Trees", flag: "tree_done", hint: "Build a tree at the Sorting Office.",
    body: "A model that asks a chain of yes/no questions about features until it reaches an answer. Easy to read, easy to explain.",
    example: "Heavier than 5 kg? → Yes → Fragile? → No → Freight dock." },
  { id: "knn", chapter: "Classification", title: "Nearest Neighbors", flag: "knn_done", hint: "Classify newcomers at the Census Kiosk.",
    body: "Classify something new by finding the k most similar known examples and letting them vote.",
    example: "Your 5 nearest neighbors are 4 gardeners and 1 coder: you're probably a gardener." },
  { id: "errors", chapter: "Classification", title: "False Positives & Negatives", flag: "filter_done", hint: "Tune the spam filter at the Message Tower.",
    body: "A false positive wrongly says 'yes'; a false negative wrongly says 'no'. Which one is worse depends on the job.",
    example: "Blocking Grandma's birthday message is worse than letting one spam through." },
  { id: "threshold", chapter: "Classification", title: "Decision Threshold", flag: "filter_done", hint: "Tune the spam filter at the Message Tower.",
    body: "The confidence a model needs before it says 'yes'. Raising it means fewer false alarms but more misses.",
    example: "Only block a message if the filter is at least 70% sure it's spam." },
  { id: "featsel", chapter: "Prediction", title: "Choosing Features", flag: "forecast_done", hint: "Pick clues at the Weather Station.",
    body: "Good features are related to what you're predicting. Useless ones add noise and can make the model worse.",
    example: "Rainfall helps predict a harvest. The farmer's lucky number doesn't." },
  { id: "overfit", chapter: "Prediction", title: "Overfitting", flag: "curve_done", hint: "Fit curves at the Old Observatory.",
    body: "When a model memorizes its training data, noise and all, instead of learning the real pattern. It then fails on new data.",
    example: "A wiggly curve that passes through every training point but misses every new one." },
  { id: "underfit", chapter: "Prediction", title: "Underfitting", flag: "curve_done", hint: "Fit curves at the Old Observatory.",
    body: "When a model is too simple to capture the pattern, so it's wrong on training data and new data alike.",
    example: "A flat line trying to follow a curve that rises and falls." },
  { id: "unsupervised", chapter: "Prediction", title: "Unsupervised Learning", flag: "cluster_done", hint: "Group the orchard at the Orchard Barn.",
    body: "Learning from data that has no labels at all. The model finds structure on its own.",
    example: "Grouping customers by shopping habits without being told the groups." },
  { id: "kmeans", chapter: "Prediction", title: "k-Means Clustering", flag: "cluster_done", hint: "Group the orchard at the Orchard Barn.",
    body: "Place k centers, assign every point to its nearest center, move each center to the middle of its points, repeat.",
    example: "Three centers settle into the apple, pear and plum parts of the orchard." },
];

export const unlockedCodex = (flags: Record<string, boolean>) => CODEX.filter((c) => flags[c.flag]);
export const CODEX_CHAPTERS = ["Foundations", "Data", "Training", "Networks", "Classification", "Prediction"] as const;
