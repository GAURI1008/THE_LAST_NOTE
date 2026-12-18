export const MEMORY_FRAGMENTS = {
  "frag-ship-radio": {
    id: "frag-ship-radio",
    settingId: "ship",
    kind: "recording",
    icon: "📻",
    title: "Bridge Radio Tape — 02:14",
    sourceLabel: "Recorded transmission",
    text: "Static washes over a frantic voice: '...lower deck taking water... someone went back to Cabin [crackle]... tell Mara to drop the—' The tape snaps into wind.",
    clarifiedByClues: ["clue-ship-manifest", "clue-ship-lanyard"],
    clearText: "Beneath the static, the deckhand's voice cuts clear: 'Passenger {{name:Aria|from 417}} went back to Cabin 417 for a child's coat. Tell Mara to hold the port lifeboat—do not cut the davits!'",
    memoryShift: {
      cardId: "devface",
      text: "Static washes over a frantic voice: '...went back to Cabin 417 for something yellow...' The name of who it belonged to dissolves into sea-noise."
    }
  },
  "frag-ship-note": {
    id: "frag-ship-note",
    settingId: "ship",
    kind: "letter",
    icon: "✉️",
    title: "Folded Paper Boat",
    sourceLabel: "Salt-stiffened note",
    text: "Inside the yellow jacket's lining is a creased paper boat. Only half the pencil letters survive: 'If the storm gets loud, count to 4-1-7 and wait for—'",
    clarifiedByClues: ["clue-ship-lockplate", "clue-ship-jacket"],
    clearText: "Unfolded carefully, the pencil letters read: 'If the storm gets loud, count 4-1-7 on the lock, hold my yellow coat, and wait for {{devface:Dev|me}} by the port stairs.'",
    memoryShift: {
      cardId: "rain",
      text: "Inside the lining is a creased paper boat. The pencil ink has bled into grey smudges, leaving only '4-1-7' and a faint salt ring."
    }
  },
  "frag-hospital-memo": {
    id: "frag-hospital-memo",
    settingId: "hospital",
    kind: "recording",
    icon: "🎙️",
    title: "Night-Shift Voice Memo",
    sourceLabel: "Nurse Ella's recorder",
    text: "A soft click, then fluorescent hum. 'Ward 09/22, 3:00 a.m. Patient's pulse steadied when someone hummed in the hall... family called again from [static]...'",
    clarifiedByClues: ["clue-hospital-clipboard", "clue-hospital-phone"],
    clearText: "Ella's voice is steady and tired: 'Admission 09/22, sea rescue. {{name:Aria's|The patient's}} fingers curled around the sheet the moment {{mum:her mother|the caller from HOME}} hummed over the speakerphone. She is still in there.'",
    memoryShift: {
      cardId: "song",
      text: "A soft click, then fluorescent hum. 'Ward 09/22, 3:00 a.m. No response to sound tonight. Leaving the receiver near the pillow anyway.'"
    }
  },
  "frag-hospital-letter": {
    id: "frag-hospital-letter",
    settingId: "hospital",
    kind: "letter",
    icon: "💌",
    title: "Unsent Bedside Letter",
    sourceLabel: "Folded beside the visitor's chair",
    text: "Written on the back of a ward slip: 'We brought the yellow jacket home and washed the salt out. Whenever you're ready to stop hiding, just pick up the—'",
    clarifiedByClues: ["clue-hospital-chart", "clue-ship-jacket"],
    clearText: "The full page reads: '{{name:Aria|Dear}}, we washed the salt out of {{devface:Dev's|the}} yellow jacket and hung it by the door. Nurse Ella says you are fighting your way back. Whenever you can bear it, pick up the phone and come home.'",
    memoryShift: {
      cardId: "mum",
      text: "Written in neat, unfamiliar handwriting: 'We washed the salt out of the yellow jacket. Whenever you're ready, pick up the phone.' You cannot hear the voice that wrote it."
    }
  },
  "frag-library-flashback": {
    id: "frag-library-flashback",
    settingId: "library",
    kind: "flashback",
    icon: "🔥",
    title: "The Night the Shelves Were Built",
    sourceLabel: "Memory flashback",
    text: "Ash drifts upward instead of down. A voice like yours whispers over a blank ledger: 'Put the cold water on the high shelf. Lock the humming behind glass. We can't carry all of it at once.'",
    clarifiedByClues: ["clue-library-ledger", "clue-library-mirror"],
    clearText: "You see your own hands binding the first ember-lit volume in the quiet after the rescue. 'I'll keep the worst of it on Left 3,' you promised yourself. 'Just until {{name:Aria|we}} can breathe again.'",
    memoryShift: {
      cardId: "school",
      text: "Ash drifts upward in a dark aisle. Someone with neat handwriting locks a heavy ledger away, though you no longer remember learning to write like that."
    }
  },
  "frag-library-ribbon": {
    id: "frag-library-ribbon",
    settingId: "library",
    kind: "recording",
    icon: "🎵",
    title: "Echo in the Reading Room",
    sourceLabel: "Auditory fragment",
    text: "Four quiet notes float from inside the glass case, interrupted by the soft scratch of a nib crossing out a name.",
    clarifiedByClues: ["clue-library-case", "clue-library-margin"],
    clearText: "The melody clears into {{song:the lullaby you hummed in the dark|a gentle four-bar lullaby}}—{{mum:Mum's|a loving}} cadence braided with your own breath, locked away only so it wouldn't hurt to hear.",
    memoryShift: {
      cardId: "song",
      text: "A faint vibration trembles against the glass case, rhythmic as a heartbeat, with every note hollowed into silence."
    }
  },
  "frag-train-announcement": {
    id: "frag-train-announcement",
    settingId: "train",
    kind: "recording",
    icon: "📢",
    title: "Dusk Platform Broadcast",
    sourceLabel: "Faded carriage speaker",
    text: "Crackling through the overhead speaker: 'Passengers in Seat 12... this service does not terminate until... please gather what you refused to leave behind.'",
    clarifiedByClues: ["clue-train-seat", "clue-train-map"],
    clearText: "The carriage speaker clears into a quiet chime: 'Seat 12, window. This loop runs between the sea, the ward, and the archive until you choose a stop of your own.'",
    memoryShift: {
      cardId: "school",
      text: "Crackling through the overhead speaker: 'Passengers in Seat 12... this service continues without stopping.' The reason you chose the window seat is gone."
    }
  },
  "frag-train-flashback": {
    id: "frag-train-flashback",
    settingId: "train",
    kind: "flashback",
    icon: "✨",
    title: "The Coat Across Your Shoulders",
    sourceLabel: "Memory flashback",
    text: "Violet dusk slides past the glass. Someone pulls a warm coat over your shoulders and hums softly against the clack of the rails: 'Rest as long as you need—just don't forget the door has a way out.'",
    clarifiedByClues: ["clue-train-lina", "clue-train-glass"],
    clearText: "Lina's gentle voice blends with the humming beyond the handleless door—the kindness you built for yourself during the coma so the long dark wouldn't be unbearable, gently nudging you to hold on and wake.",
    memoryShift: {
      cardId: "devface",
      text: "Violet dusk slides past the glass. A warm coat rests over your shoulders while someone hums behind the timber, their face blurred into light."
    }
  }
};
