export default {
  id: "ship",
  title: "The Ship",
  theme: "ship",
  door: { icon: "🚢", label: "The Ship" },
  intro: "Cold water. A deck tilting beneath your feet. Somewhere below, something you must not lose.",
  gates: [
    {
      id: "ship-1",
      text: "Cold water spills across the deck. Below, a cabin door is locked, and you know something important is behind it.",
      tryLabel: "Hammer at the door",
      fail: { text: "You hammer until your hands bleed. The lock holds. On the brass plate you read: [[4-1-7]]. Then the sea closes over you." },
      clue: { pattern: "4-?1-?7", label: "Enter 4-1-7 on the lock" },
      spend: { cards: ["devface", "rain"], lines: { devface: "Remember where {{devface:Dev|someone}} hid the key" } },
      pass: "The lock clicks. The door swings inward."
    },
    {
      id: "ship-2",
      text: "Inside, a small yellow jacket lies on the bunk. The corridor beyond is flooding fast, with two stairwells ahead.",
      tryLabel: "Wade toward the nearest stairs",
      fail: { text: "You wade the wrong way. The water rises. A sign above you reads: [[PORT]] STAIRS ONLY." },
      clue: { pattern: "port", label: "Take the port stairs" },
      spend: { cards: ["song", "school"] },
      pass: "You climb out of the dark, jacket in hand."
    },
    {
      id: "ship-3",
      text: "The last lifeboat is lowering. A crew member shouts at you to hurry.",
      tryLabel: "Jump for the lifeboat",
      fail: { text: "You jump and miss. The crew member, [[MARA]], is the last voice you hear as you fall." },
      clue: { pattern: "mara", label: "Call out to Mara" },
      spend: { cards: ["mum", "name"] },
      pass: "Mara's hands catch your wrist."
    }
  ],
  success: {
    text: "You land in the lifeboat clutching the little yellow jacket. Inside the collar, a name tag is torn. Only a 'D' remains.",
    fragment: "A yellow jacket with a torn name tag: D."
  }
};
