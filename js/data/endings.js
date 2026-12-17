export const FINAL = {
  keeper: "You have seen what there is to see. One door left. Do you remember, or do you let go?",
  choices: [
    { id: "remember", label: "Remember" },
    { id: "letgo", label: "Let go" }
  ]
};

export const ENDINGS = {
  keep: {
    title: "Keep Yourself",
    text: "The pain arrives all at once. {{devface:Dev|Someone}}. The cold. The jacket. It hurts, and it is yours. You wake up with your hand in someone else's."
  },
  letgo: {
    title: "Let Go",
    text: "The weight lifts. The Hub dissolves. You step into the light free, and empty, with no idea who the person in the glass is."
  },
  fade: {
    title: "Let Go: Fade",
    text: "There are no loops left. One by one the doors go dark. You were so close. Now even the wanting fades."
  },
  secret: {
    title: "The Last Note",
    text: null
  }
};

export const FINAL_REFLECTIONS = {
  shipDecision: {
    trust_mara: "On the water, you trusted Mara's hand instead of turning back into the dark.",
    search_berths: "Even as the hull sank, you risked the dark to look back for what was left behind."
  },
  hospitalDecision: {
    reveal_truth: "In the ward, you left the unredacted record in the open so you could be found.",
    hide_record: "In the ward, you hid the truth beneath the mattress to spare the living another wound."
  },
  libraryDecision: {
    preserve_archive: "In the stacks, you refused to lock the burning ledger away again.",
    seal_archive: "In the stacks, you locked the sharpest pages back behind the glass."
  },
  trainDecision: {
    trust_lina: "On the violet train, you accepted Lina's warmth and walked beside her to the light.",
    question_lina: "On the violet train, you refused comfort and faced the handleless door alone."
  }
};

export const ENDING_CONSEQUENCES = {
  shipDecision: {
    trust_mara: "Mara's rescue log still notes the crimson flare that brought you safely to the davits.",
    search_berths: "Beside your bed sits the dried berth tag you carried out of the flooding corridor for {{devface:Dev|someone you couldn't leave behind}}."
  },
  hospitalDecision: {
    reveal_truth: "Nurse Ella placed the unredacted chart in {{mum:Mum's|your family's}} hands the moment the line connected.",
    hide_record: "Nurse Ella found the folded addendum days later, understanding at last why you waited before answering."
  },
  libraryDecision: {
    preserve_archive: "The unbound ledger stays open in your mind—no longer locked behind glass, no longer burning.",
    seal_archive: "Some shelves in the archive remain softly latched, waiting until you are ready to open them."
  },
  trainDecision: {
    trust_lina: "When the wheels finally stop, Lina's quiet kindness lingers like a warm coat over your shoulders.",
    question_lina: "You stepped off the train on your own terms, carrying no illusions past the final door."
  }
};
