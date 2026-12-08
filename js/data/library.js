export default {
  id: "library",
  title: "The Library",
  theme: "library",
  door: { icon: "📚", label: "The Library" },
  intro: "Books glow like embers. A voice, warm and tired, says: 'Welcome back. You always forget me first.'",
  gates: [
    {
      id: "library-1",
      text: "Every shelf glows. The Keeper says: 'Each book is a memory. Choose one to open, and pay for it.'",
      tryLabel: "Pull a book without paying",
      fail: { text: "The book burns to ash in your hands. The Keeper murmurs: 'Ask for the [[EMBER]] shelf.'" },
      clue: { pattern: "ember", label: "Ask for the ember shelf" },
      spend: { cards: ["rain", "school"] },
      pass: "The shelves part like curtains."
    },
    {
      id: "library-2",
      text: "In the reading room, one book hums a tune you almost know. A glass case locks it away.",
      tryLabel: "Smash the glass",
      fail: { text: "The glass will not break. Etched into the lock is a single word: [[LULLABY]]." },
      clue: { pattern: "lullaby", label: "Whisper 'lullaby' to the lock" },
      spend: { cards: ["song", "mum"] },
      pass: "The case opens. The humming stops, as if relieved."
    },
    {
      id: "library-3",
      text: "At the end of the aisle sits a book in your own handwriting. The Keeper's voice sounds exactly like yours.",
      tryLabel: "Grab the nearest book",
      fail: { text: "The shelves rearrange. The Keeper whispers: '[[Left3]]. Left side, third shelf.'" },
      clue: { pattern: "left ?3|3 ?left", label: "Go to the left side, third shelf" },
      spend: { cards: ["devface", "name"] },
      pass: "You find the book."
    }
  ],
  success: {
    text: "You open it. The writing is yours. The voice is yours. The Keeper was never a stranger. It was you, hiding the pain so you could keep going.",
    fragment: "The Keeper is you."
  }
};
