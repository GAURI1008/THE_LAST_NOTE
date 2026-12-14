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
  },
  exploration: {
    rooms: {
      "library-1": {
        name: "The Glowing Stacks",
        objects: [
          {
            id: "library-ledger",
            name: "Ash-Stained Ledger",
            icon: "📖",
            description: "A thick circulation book lies open on the Keeper's lectern, its margins darkened by soot.",
            hiddenInfo: "Every recent checkout is filed under the same shelf heading: EMBER—marked in handwriting that slants just like yours from {{school:your first day at school|years ago}}.",
            memoryShift: {
              cardId: "school",
              description: "A thick circulation book lies open on the lectern, its margins darkened by soot.",
              hiddenInfo: "Every recent checkout is filed under EMBER, written in a neat, practised hand you cannot place."
            },
            clue: {
              id: "clue-library-ledger",
              title: "Ember Shelf Catalogue",
              summary: "The Keeper's ledger files your newest memories under the EMBER shelf—written in handwriting suspiciously close to your own.",
              memoryShift: {
                cardId: "school",
                summary: "The Keeper's ledger lists every recent memory under the EMBER shelf, though the handwriting feels strangely distant."
              },
              mysteryId: "mystery-library-keeper"
            }
          },
          {
            id: "library-lantern",
            name: "Ember Glass Lantern",
            icon: "🏮",
            description: "Warm amber light breathes from a brass lantern hanging between the aisles, steady as a pulse.",
            hiddenInfo: "Fine white ash drifts inside the glass whenever a memory is traded away."
          },
          {
            id: "library-card-drawer",
            name: "Index Card Drawer",
            icon: "🗃️",
            description: "Dozens of cream index cards sit tabbed by weather, voices, and dates.",
            hiddenInfo: "A card titled '{{rain:Rain on the Pier|Weather — Redacted}}' has its corner singed black.",
            memoryShift: {
              cardId: "rain",
              description: "Dozens of cream index cards sit tabbed by dates and places, several of them scorched blank.",
              hiddenInfo: "One card in the front is nothing but a rectangle of gray ash."
            }
          }
        ]
      },
      "library-2": {
        name: "The Reading Room",
        objects: [
          {
            id: "library-glass-case",
            name: "Locked Glass Case",
            icon: "🔮",
            description: "Beneath the domed glass, a clothbound volume vibrates faintly against the velvet.",
            hiddenInfo: "Tiny letters are engraved along the brass clasp: LULLABY—the very word {{mum:Mum|a gentle voice}} used when you couldn't sleep.",
            memoryShift: {
              cardId: "mum",
              description: "Beneath the domed glass, a clothbound volume hums softly against the velvet.",
              hiddenInfo: "Tiny letters are engraved along the brass clasp: LULLABY. The word stirs nothing but a hollow echo."
            },
            clue: {
              id: "clue-library-case",
              title: "Engraved Clasp: Lullaby",
              summary: "The glass case in the reading room opens to the word LULLABY, guarding a book that hums {{song:the song you used to hum|an almost-forgotten tune}}.",
              memoryShift: {
                cardId: "song",
                summary: "The glass case opens to the word LULLABY, though the tune humming inside no longer sounds familiar."
              },
              mysteryId: "mystery-library-keeper"
            }
          },
          {
            id: "library-bookmark",
            name: "Pressed Ribbon Bookmark",
            icon: "🔖",
            description: "A faded gold ribbon lies beside the reading lamp, knotted at the end.",
            hiddenInfo: "Stitched into the hem in tiny thread are musical notes—{{song:four bars you could hum in your sleep|symbols you can no longer read}}.",
            memoryShift: {
              cardId: "song",
              description: "A faded gold ribbon lies beside the reading lamp, its stitched markings frayed into plain thread.",
              hiddenInfo: "Someone knotted the end three times so they wouldn't lose their place."
            }
          }
        ]
      },
      "library-3": {
        name: "The Keeper's Aisle",
        objects: [
          {
            id: "library-margin-note",
            name: "Handwritten Margin Slip",
            icon: "✍️",
            description: "A torn strip of paper sticks out from the left side, third shelf, covered in urgent ink.",
            hiddenInfo: "It reads: 'Hide it on Left 3 until {{name:Aria|you}} can bear to read it again.'",
            memoryShift: {
              cardId: "name",
              description: "A torn strip of paper sticks out from the left side, third shelf, covered in urgent ink.",
              hiddenInfo: "It reads: 'Hide it on Left 3 until the reader is ready.'"
            },
            clue: {
              id: "clue-library-margin",
              title: "Shelf Note: Left 3",
              summary: "A margin slip tucked into the Keeper's aisle points to the left side, third shelf—written to protect {{name:Aria|yourself}} from the worst of the pain.",
              memoryShift: {
                cardId: "name",
                summary: "A margin slip points to the left side, third shelf, left behind by someone trying to spare the reader."
              },
              mysteryId: "mystery-library-keeper"
            }
          },
          {
            id: "library-mirror",
            name: "Tarnished Shelf Mirror",
            icon: "🪞",
            description: "Set into the end of the bookcase is a narrow strip of silvered glass.",
            hiddenInfo: "When the Keeper speaks from the shadows, the lips moving in the glass are yours.",
            clue: {
              id: "clue-library-mirror",
              title: "The Keeper's Reflection",
              summary: "In the narrow bookcase mirror, the Keeper's posture and voice match your own—the archive was built from within.",
              mysteryId: "mystery-library-keeper"
            }
          }
        ]
      }
    },
    mysteries: [
      {
        id: "mystery-library-keeper",
        title: "Who is the Keeper of the Library?",
        prompt: "Every shelf burns with memories you traded away, yet the Keeper speaks like an old friend. Explore the stacks to uncover their identity.",
        clueIds: ["clue-library-ledger", "clue-library-case", "clue-library-margin", "clue-library-mirror"],
        resolution: "The Keeper's handwriting, lullaby, and reflection are all yours. You built this library to lock away the grief until you were strong enough to face it."
      }
    ]
  }
};
