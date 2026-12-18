export const CHARACTERS = {
  mara: {
    id: "mara",
    name: "Mara",
    role: "Lifeboat Deckhand",
    settingId: "ship",
    icon: "⚓",
    personality: "Steady, blunt, and fiercely protective. She held the last lifeboat against orders and remembers who kept their nerve in the dark.",
    trustTiers: [
      { min: -3, max: -1, label: "Guarded", summary: "Mara watches you warily, unsure whether you can bear the truth of that night." },
      { min: 0, max: 0, label: "Cautious", summary: "Mara keeps her focus on getting you out of the water alive." },
      { min: 1, max: 1, label: "Steady", summary: "Mara hears the grit in your voice and matches your pace." },
      { min: 2, max: 3, label: "Trusted", summary: "Mara speaks to you like a survivor who earned every inch of the crossing." }
    ]
  },
  ella: {
    id: "ella",
    name: "Nurse Ella",
    role: "Night-Shift Ward Nurse",
    settingId: "hospital",
    icon: "🩺",
    personality: "Gentle, observant, and quietly worn down by months of keeping watch. She wants you to wake up whole, not merely safe.",
    trustTiers: [
      { min: -3, max: -1, label: "Distant", summary: "Ella keeps her voice clinical, guarding you from what she fears will break you." },
      { min: 0, max: 0, label: "Watchful", summary: "Ella stands between you and the corridor, waiting for a sign you are ready." },
      { min: 1, max: 1, label: "Warm", summary: "Ella lowers her clipboard and speaks to you as a person, not a chart." },
      { min: 2, max: 3, label: "Confidante", summary: "Ella trusts you with the unredacted truth of how long the world waited for you." }
    ]
  },
  keeper: {
    id: "keeper",
    name: "The Keeper",
    role: "Archivist of the Stacks",
    settingId: "library",
    icon: "🕯️",
    personality: "Tender, defensive, and uncannily familiar. Built to lock grief behind glass so you could survive the night.",
    trustTiers: [
      { min: -3, max: -1, label: "Defensive", summary: "The Keeper pulls the shelves tighter around the burning pages." },
      { min: 0, max: 0, label: "Veiled", summary: "The Keeper answers in warm riddles, careful not to let you look too closely." },
      { min: 1, max: 1, label: "Candid", summary: "The Keeper drops the archivist's poise and speaks in a voice almost identical to yours." },
      { min: 2, max: 3, label: "Reconciled", summary: "The Keeper no longer hides behind the shelves—ready to be folded back into who you are." }
    ]
  },
  lina: {
    id: "lina",
    name: "Lina",
    role: "Window-Seat Passenger",
    settingId: "train",
    icon: "🌙",
    personality: "Soft-spoken, nostalgic, and quietly sorrowful. She offers comfort in the looping dusk, yet respects you more when you choose honesty over escape.",
    trustTiers: [
      { min: -3, max: -1, label: "Fading", summary: "Lina turns toward the violet glass, retreating behind polite stillness." },
      { min: 0, max: 0, label: "Gentle", summary: "Lina smiles like someone who has ridden this loop beside you many times." },
      { min: 1, max: 1, label: "Open", summary: "Lina stops pretending the train has a fixed station and listens." },
      { min: 2, max: 3, label: "Honest", summary: "Lina speaks plainly about mercy, grief, and why it is finally time to step off." }
    ]
  }
};
