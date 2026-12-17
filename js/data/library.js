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
      pass: "You find the book.",
      consequences: {
        hospitalDecision: {
          hide_record: {
            sceneNote: "The Keeper's voice softens in the shadows. 'You hid the hospital addendum beneath the mattress, too. You have always known how to bury what hurts.'"
          }
        },
        libraryDecision: {
          preserve_archive: {
            sceneNote: "Because you left the hidden ledger unlatched, the shelves stop shifting. A warm amber light rests directly on the left side, third shelf.",
            bonusChoice: {
              id: "consequence:library-3:preserve_archive",
              label: "Follow the open ledger's light to Left 3",
              badge: "Choice",
              pass: "The shelves part quietly and place the book in your hands."
            }
          },
          seal_archive: {
            sceneNote: "With the hidden ledger locked back behind glass, the aisle stretches darker and the Keeper watches in cautious silence."
          }
        }
      }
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
        atmosphere: "Tall wooden aisles breathe with ember-warm light. Every spine hums faintly with a moment you chose to keep—or trade away.",
        environmentShifts: [
          {
            cardId: "school",
            atmosphere: "The catalogue labels along the shelves look neat and orderly, yet the familiar slant of your own handwriting feels like a stranger's.",
            visualMood: "faded"
          },
          {
            cardId: "rain",
            atmosphere: "Dry ash drifts between the lanterns; the weather cards at the front of the stacks have burned down to pale grey blanks.",
            visualMood: "hollow"
          }
        ],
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
            },
            fragmentId: "frag-library-flashback",
            crossLocationNotes: [
              {
                condition: { choice: { key: "hospitalDecision", value: "hide_record" } },
                text: "A fresh entry has been pencilled in the margin: 'Ward 09/22 addendum — filed beneath the mattress.' The Library remembers every truth you try to bury."
              }
            ]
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
        atmosphere: "Velvet curtains hush the crackle of the stacks. On the centre table, a domed glass case glows softly around a humming book.",
        environmentShifts: [
          {
            cardId: "song",
            atmosphere: "The reading room is utterly still. The glass case no longer hums—it only vibrates faintly, like a tune reduced to a pulse.",
            visualMood: "hollow"
          },
          {
            cardId: "mum",
            atmosphere: "The word engraved on the brass clasp looks stark and clinical without the gentle voice that used to speak it.",
            visualMood: "faded"
          }
        ],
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
            },
            fragmentId: "frag-library-ribbon",
            crossLocationNotes: [
              {
                condition: { clueId: "clue-hospital-clipboard" },
                text: "Combined with Nurse Ella's shift log, the stitched bars make sense: this is the exact melody that made your pulse steady in Ward 09/22."
              }
            ]
          }
        ]
      },
      "library-3": {
        name: "The Keeper's Aisle",
        atmosphere: "Lantern light narrows to a single aisle lined with volumes bound in your own handwriting. The Keeper waits beside the glass.",
        environmentShifts: [
          {
            cardId: "name",
            atmosphere: "Every spine along the left aisle bears a blank title plate, waiting for a name you traded away.",
            visualMood: "faded"
          },
          {
            cardId: "devface",
            atmosphere: "One shelf near the floor glows colder than the rest, guarding a grief whose face has already slipped out of reach.",
            visualMood: "hollow"
          }
        ],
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
    ],
    puzzles: {
      "library-2": {
        id: "puzzle-library-archive",
        title: "Recessed Index Alcove",
        icon: "🗝️",
        prompt: "Behind the reading-room lectern sits a narrow brass index lock guarding a hidden archive passage. Combine the shelf heading from the stacks with the engraved word from the glass case to open it.",
        memoryShift: {
          cardId: "school",
          prompt: "Behind the reading-room lectern sits a narrow brass index lock guarding a hidden passage. The handwriting on the catalogue slips feels unfamiliar now, yet the brass dials still answer to the shelf heading and clasp engraving."
        },
        memoryInsight: {
          cardId: "song",
          text: "As your fingers brush the second dial, the clothbound book hums four gentle bars you remember by heart—guiding you toward the soothing word engraved on the clasp."
        },
        relatedClueIds: ["clue-library-ledger", "clue-library-case"],
        attempts: [
          {
            id: "ash-silence",
            label: "Shelf: ASH · Key: SILENCE",
            correct: false,
            feedback: "The brass tumblers resist. The circulation ledger uses a warmer shelf heading, and the glass case holds a gentler word."
          },
          {
            id: "ember-forget",
            label: "Shelf: EMBER · Key: FORGET",
            correct: false,
            feedback: "The first dial catches cleanly on EMBER, but the second jams. Look again at the tiny letters along the glass case clasp."
          },
          {
            id: "ember-lullaby",
            label: "Shelf: EMBER · Key: LULLABY",
            correct: true,
            feedback: "A hidden alcove clicks open behind the velvet curtain, revealing the Keeper's Unbound Ledger—warm with ash and written in your own hand."
          }
        ],
        decision: {
          key: "libraryDecision",
          prompt: "The unbound ledger holds the raw, burning pages of the night the ship went down. Do you leave the archive open, or lock the worst pages back behind glass?",
          memoryShift: {
            cardId: "song",
            prompt: "The unbound ledger lies silent in the alcove—no melody softens the burning pages inside. Do you leave the archive open, or lock it back behind glass?"
          },
          options: [
            {
              id: "preserve_archive",
              label: "Keep the hidden ledger open",
              summary: "You left the unbound ledger open on the lectern, refusing to hide the grief any longer.",
              consequenceNote: "The Keeper lowers the shifting shelves ahead, lighting your way to Left 3.",
              trustEffects: { keeper: 1 },
              memoryVariant: {
                cardId: "school",
                summary: "You left the unbound ledger open even though the careful handwriting inside no longer felt familiar."
              }
            },
            {
              id: "seal_archive",
              label: "Lock the ledger back behind the glass",
              summary: "You latched the hidden alcove shut, sparing yourself the heat of those pages for now.",
              consequenceNote: "Ash clings to your fingers as you leave the stacks, noticed by those you meet later.",
              trustEffects: { keeper: -1 },
              memoryVariant: {
                cardId: "song",
                summary: "You locked the silent ledger back behind glass, leaving the reading room cold and still."
              }
            }
          ]
        },
        journalSolvedSummary: "Aligned EMBER and LULLABY on the recessed index lock to open the hidden archive alcove."
      }
    },
    dialogues: {
      "library-3": {
        id: "dialogue-library-keeper",
        characterId: "keeper",
        speakerName: "The Keeper",
        icon: "🕯️",
        role: "Archivist of the Stacks",
        greeting: "The Keeper rests one palm against the warm wood of the shelves. 'You always reach this aisle with ash on your sleeves. Before you take that book, ask what you're afraid to read.'",
        memoryShift: {
          cardId: "name",
          greeting: "The Keeper watches you from the lantern shadow, their posture mirroring yours. 'Even without your own name, you walked straight to Left 3. Do you know why?'"
        },
        crossLocationGreetings: [
          {
            condition: { choice: { key: "hospitalDecision", value: "reveal_truth" } },
            greeting: "The Keeper's lantern burns steadier than before. 'You left the hospital record out in the open for Nurse Ella. Maybe you really are done letting me hide the sharp pages for you.'"
          },
          {
            condition: { choice: { key: "hospitalDecision", value: "hide_record" } },
            greeting: "The Keeper tilts their head with a sad, familiar smile. 'You hid the addendum under the mattress in the ward, too. Don't pretend you don't understand why I built these shelves.'"
          }
        ],
        topics: [
          {
            id: "keeper-why-hide",
            label: "Ask why the Keeper makes you pay in memories to read",
            trustDelta: 1,
            choiceKey: "keeperBond",
            choiceValue: "forgave_keeper",
            reply: "'Because the night the hull went under, carrying everything at once nearly broke us,' the Keeper whispers. 'Every door, every lock, every quiet shelf was just a way of saying: not yet. Only what you can survive.'",
            insight: "The Keeper's prices were never cruelty—they were an imperfect shield built to help you survive the trauma."
          },
          {
            id: "keeper-confront-mirror",
            label: "Point to the shelf mirror—confront them with your own reflection",
            requiresClueId: "clue-library-mirror",
            trustDelta: 1,
            choiceKey: "keeperIdentity",
            choiceValue: "accepted_self",
            reply: "The Keeper stops hiding in the shadow and steps cleanly into the lantern light. Your own eyes look back. 'Then you already know,' they say gently. 'I'm not your jailer, {{name:Aria|my dear}}. I'm just the part of you waiting to be forgiven for hiding.'",
            memoryShift: {
              cardId: "name",
              reply: "The Keeper steps into the lantern light, wearing your own tired face. 'Then you already know. Even if you spent your name to get here, I am still you—waiting to be folded back in.'"
            },
            insight: "Confronting the mirror reconciles you with the Keeper—no longer a stranger, but your own grief-shield."
          },
          {
            id: "keeper-hospital-call",
            label: "Tell the Keeper that HOME is still ringing in the hospital",
            requiresClueId: "clue-hospital-phone",
            trustDelta: 1,
            choiceKey: "keeperToldHome",
            choiceValue: "told_home",
            reply: "For the first time, the glowing shelves grow completely still. 'Then the lock on Left 3 doesn't have to hold forever,' the Keeper murmurs. 'If {{mum:Mum is|they are}} still on the line, take the book—and don't leave yourself in here.'",
            insight: "Hearing that HOME is still calling convinces the Keeper to let the archive open."
          }
        ]
      }
    }
  }
};
