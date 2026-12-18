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
  },
  awakening: {
    title: "The Unbroken Morning",
    text: "Every door clicks quietly into place behind you—the tilting deck, the white ward, the ember stacks, the violet carriage. You did not just survive what happened; you faced every piece of it without letting the dark rewrite who you are. When you open your eyes to morning light, {{devface:Dev's|a small}} yellow jacket hangs by the bed, {{mum:Mum's|a warm}} hand tightens around yours, and for the first time since 09/22, the room has no shadows left to hide in."
  }
};

export const ENDING_VARIATIONS = {
  keep: {
    highTrust: "The people who carried you through the dark—Mara's steady grip, Ella's long watch, the Keeper's mercy, Lina's quiet company—stay with you as you wake.",
    memoryScar: "Even as you wake, a few quiet shapes remain blurred at the edges—the price you paid to make it back to the surface.",
    fullMemory: "Nothing essential was traded away. Every voice, every rain-slicked detail, and every sharp edge returns whole."
  },
  letgo: {
    highTrust: "Somewhere far behind the bright glass, someone still remembers the kindness you showed along the way, even after you release their names.",
    memoryScar: "After trading away so much of yourself in the dark, letting the last thread slip feels less like a choice and more like an exhale."
  },
  fade: {
    partialTruth: "Even as the candles go out, the fragments you uncovered remain glowing in the dark—proof that you came close to the whole truth.",
    memoryScar: "Too many pieces were spent before the final door could open, leaving the cave quiet and dim."
  },
  secret: {
    note: "Every note you sealed carried the same quiet vow—to remember—and the cave kept every single word intact."
  },
  awakening: {
    fullReconciliation: "You reconciled the Keeper's grief and Lina's mercy, connected Mara's rescue to Ella's vigil, and walked back into your own life with every thread intact."
  }
};

export const RECONSTRUCTION_ROOM = {
  title: "The Quiet Room Between Doors",
  intro: "Four tables stand in a circle beneath a single warm lamp. On each rests an object you carried out of the dark. Touch them in turn to trace how the night became this moment.",
  secretChoice: {
    id: "reconcile",
    label: "Piece it all together — Wake whole"
  },
  nodes: [
    {
      id: "recon-ship",
      settingId: "ship",
      icon: "🧥",
      title: "The Yellow Jacket",
      subtitle: "I. The Ship — 02:14",
      characterId: "mara",
      mysteryId: "mystery-ship-cabin",
      baseText: "Salt still crusts the collar of the little yellow jacket. You went back below deck to Cabin 417 when the hull rolled, refusing to leave {{devface:Dev's|a child's}} coat to the black water.",
      resolvedText: "With every clue in place, the truth of the wreck stands clear: {{devface:Dev|the child}} was already safe on the first launch. You went back for the yellow jacket alone, climbed the port stairs, and caught Mara's hand at the last second.",
      memoryShift: {
        cardId: "devface",
        text: "Salt crusts the collar of a small yellow jacket. You know you risked drowning to save it, even though the face it belonged to has faded into spray."
      },
      connectionLine: "The sea took your breath, and Mara's boat carried you straight to Ward 09/22."
    },
    {
      id: "recon-hospital",
      settingId: "hospital",
      icon: "☎️",
      title: "The Ringing Receiver",
      subtitle: "II. The Hospital — 09/22",
      characterId: "ella",
      mysteryId: "mystery-hospital-ward",
      baseText: "A beige handset hums softly on the table beside a faded 09/22 wristband. You were never lost at sea—you have been lying in a quiet ward while someone refused to stop calling HOME.",
      resolvedText: "Nurse Ella watched over your bed for months, noting how your pulse steadied whenever {{mum:Mum|family}} hummed over the phone. Your name wasn't hidden by the ward—it was hidden by your own fear of waking.",
      memoryShift: {
        cardId: "mum",
        text: "A beige handset hums beside a faded 09/22 wristband. The screen blinks HOME, though the voice waiting on the other end has drifted out of reach."
      },
      connectionLine: "While your body rested in the ward, your mind built the Library to hold what hurt too much."
    },
    {
      id: "recon-library",
      settingId: "library",
      icon: "📖",
      title: "The Unbound Ledger",
      subtitle: "III. The Library — Left 3",
      characterId: "keeper",
      mysteryId: "mystery-library-keeper",
      baseText: "An ash-warm volume lies open in your own handwriting. Every shelf in the glowing stacks was your own attempt to file the terror of the wreck out of sight.",
      resolvedText: "The reflection in the narrow shelf mirror leaves no doubt: the Keeper was always you—locking the burning pages behind glass until {{name:Aria|you}} were strong enough to read them without breaking.",
      memoryShift: {
        cardId: "name",
        text: "An ash-warm volume lies open in neat, practised handwriting. The cover plate is blank where your name used to sit, yet every margin note was written to protect you."
      },
      connectionLine: "When the stacks grew too heavy, you boarded a dusk train that promised never to arrive."
    },
    {
      id: "recon-train",
      settingId: "train",
      icon: "🎫",
      title: "The Unpunched Ticket",
      subtitle: "IV. The Train — Seat 12",
      characterId: "lina",
      mysteryId: "mystery-train-destination",
      baseText: "A blank paper ticket rests beside a brass plaque stamped 12. The violet train looped endlessly through dusk so you wouldn't have to face the handleless door before you were ready.",
      resolvedText: "Lina was the gentle half of your own survival—holding a warm coat over your shoulders while {{song:the song you used to hum|a quiet rhythm}} called from beyond the frosted glass, waiting for you to choose your own stop.",
      memoryShift: {
        cardId: "song",
        text: "A blank paper ticket rests beside Seat 12's brass plaque. Behind the handleless door, a steady pulse asks you to hold on even after the melody itself has gone quiet."
      },
      connectionLine: "Now the loop has stopped. The final door is yours to open."
    }
  ]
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
