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
      pass: "Mara's hands catch your wrist.",
      consequences: {
        shipDecision: {
          trust_mara: {
            sceneNote: "High above the swell, the crimson glow of your flare still hangs in the spray. Mara has already braced a lifeline for you.",
            bonusChoice: {
              id: "consequence:ship-3:trust_mara",
              label: "Catch the lifeline Mara braced for your flare",
              badge: "Choice",
              pass: "Mara hauls you aboard before the davits groan free."
            }
          },
          search_berths: {
            sceneNote: "Your lungs burn from sweeping the lower berths. Mara's boat is already swinging clear, her shout tight with alarm—yet a folded berth tag now rests safe in your pocket."
          }
        }
      }
    }
  ],
  success: {
    text: "You land in the lifeboat clutching the little yellow jacket. Inside the collar, a name tag is torn. Only a 'D' remains.",
    fragment: "A yellow jacket with a torn name tag: D."
  },
  exploration: {
    rooms: {
      "ship-1": {
        name: "The Tilting Deck",
        objects: [
          {
            id: "ship-brass-plate",
            name: "Brass Lockplate",
            icon: "🔐",
            description: "Seawater runs in thin silver threads across three tarnished brass dials beside the cabin door.",
            hiddenInfo: "Three numerals have been rubbed pale by small, frantic fingers: 4, 1, and 7—the same order {{devface:Dev|someone}} always counted stairs.",
            memoryShift: {
              cardId: "devface",
              description: "Seawater runs across three tarnished brass dials. You feel an ache looking at them, though you cannot say whose hands wore them smooth.",
              hiddenInfo: "Three numerals are rubbed pale—4, 1, and 7—as if a stranger once stood here counting in the dark."
            },
            clue: {
              id: "clue-ship-lockplate",
              title: "Worn Cabin Tumblers",
              summary: "The brass lockplate outside the lower cabin shows heavy wear on the sequence 4-1-7, etched by {{devface:Dev's|small, unfamiliar}} fingers.",
              memoryShift: {
                cardId: "devface",
                summary: "The brass lockplate outside the lower cabin shows wear on 4-1-7, though you no longer remember who taught you the pattern."
              },
              mysteryId: "mystery-ship-cabin"
            }
          },
          {
            id: "ship-porthole",
            name: "Cracked Porthole",
            icon: "🪟",
            description: "Black water swells against the thick glass. Beyond the spray, the air smells sharply of cold salt and {{rain:approaching rain|cold iron}}.",
            hiddenInfo: "Condensation beads on the inside of the pane, where someone drew a small circle with a fingertip.",
            memoryShift: {
              cardId: "rain",
              description: "Black water swells against the thick glass. The storm outside has no scent at all—only wet glass and white noise.",
              hiddenInfo: "Drops streak the pane, but the storm feels sealed behind glass you cannot name."
            }
          },
          {
            id: "ship-manifest",
            name: "Sodden Passenger Slip",
            icon: "📄",
            description: "A wet boarding stub clings to the bulkhead rail, its ink bleeding into the wood grain.",
            hiddenInfo: "Beside cabin 417, a surname is half-washed away—only the first curve of {{name:Aria's name|an unfamiliar initial}} still holds.",
            memoryShift: {
              cardId: "name",
              description: "A wet boarding stub clings to the bulkhead rail. The printed name looks like it belongs to someone else entirely.",
              hiddenInfo: "Cabin 417 is circled twice in pencil, though the passenger line above it is just a smear of blue."
            },
            clue: {
              id: "clue-ship-manifest",
              title: "Cabin 417 Boarding Stub",
              summary: "A waterlogged slip assigns {{name:Aria|your party}} to Cabin 417 on the lower deck.",
              memoryShift: {
                cardId: "name",
                summary: "A waterlogged slip marks Cabin 417 on the lower deck, its passenger name dissolved into blank blue ink."
              },
              mysteryId: "mystery-ship-cabin"
            }
          }
        ]
      },
      "ship-2": {
        name: "The Flooded Corridor",
        objects: [
          {
            id: "ship-yellow-jacket",
            name: "Small Yellow Jacket",
            icon: "🧥",
            description: "Folded neatly on the dry corner of the bunk, as if {{devface:Dev|a child}} meant to come right back for it.",
            hiddenInfo: "The inner pocket holds a smooth sea-glass pebble, still faintly warm.",
            memoryShift: {
              cardId: "devface",
              description: "A child's yellow rain jacket lies folded on the bunk. Your chest tightens, even though no face comes to mind.",
              hiddenInfo: "A smooth pebble sits in the pocket. You keep it without knowing why."
            },
            clue: {
              id: "clue-ship-jacket",
              title: "Jacket with a Torn Tag",
              summary: "Left behind in Cabin 417: a small yellow jacket with a torn collar tag and a pebble tucked in the pocket for {{devface:Dev|someone small}}.",
              memoryShift: {
                cardId: "devface",
                summary: "A small yellow jacket found in Cabin 417. Whoever wore it has slipped out of your memory, leaving only the torn 'D'."
              },
              mysteryId: "mystery-ship-cabin"
            }
          },
          {
            id: "ship-signpost",
            name: "Corridor Signpost",
            icon: "🪧",
            description: "Water laps at the baseboard beneath a riveted metal sign tilting off one screw.",
            hiddenInfo: "The starboard arrow is crossed out in grease pencil; the port stairs remain clear above the waterline.",
            clue: {
              id: "clue-ship-signpost",
              title: "Flooded Stairwell Notice",
              summary: "Crew markings on the corridor bulkhead warn that only the port stairs stay above the rising water.",
              mysteryId: "mystery-ship-cabin"
            }
          },
          {
            id: "ship-bunk-locker",
            name: "Open Bunk Locker",
            icon: "🧳",
            description: "A metal locker hangs ajar, swaying with the roll of the hull.",
            hiddenInfo: "Inside lies a creased notebook page—the same ruled paper from {{school:your first day at school|an old classroom}}.",
            memoryShift: {
              cardId: "school",
              description: "A metal locker hangs ajar, rattling hollowly against the wall.",
              hiddenInfo: "Inside lies a creased sheet of lined paper covered in careful letters you no longer recognize."
            }
          }
        ]
      },
      "ship-3": {
        name: "The Lifeboat Davits",
        objects: [
          {
            id: "ship-lanyard",
            name: "Crew Whistle Lanyard",
            icon: "🪢",
            description: "A braided cord snags on the davit cleat, its brass whistle knocking against the rail in the wind.",
            hiddenInfo: "Scratched neatly into the brass mouthpiece is a name: MARA—and her shout carries the steady cadence of {{mum:Mum's voice|someone trying to keep you calm}}.",
            memoryShift: {
              cardId: "mum",
              description: "A braided cord snags on the davit cleat, knocking in the wind. The shouting from the boat sounds distant and flat.",
              hiddenInfo: "Scratched into the brass mouthpiece is a single name: MARA."
            },
            clue: {
              id: "clue-ship-lanyard",
              title: "Mara's Brass Whistle",
              summary: "The crew member holding the last lifeboat is Mara; her whistle lanyard caught on the rail as she reached back for you.",
              memoryShift: {
                cardId: "mum",
                summary: "A brass whistle marked MARA hangs on the davit rail—the only anchor left when the voices blur together."
              },
              mysteryId: "mystery-ship-cabin"
            }
          },
          {
            id: "ship-railing",
            name: "Iced Deck Railing",
            icon: "⚓",
            description: "The iron rail is slick with spray. Below, dark troughs open between the hull and the lowering boat.",
            hiddenInfo: "Someone tied a bright strip of cloth to the stanchion so you could find the launch point in the dark."
          }
        ]
      }
    },
    mysteries: [
      {
        id: "mystery-ship-cabin",
        title: "Why did you go back below deck?",
        prompt: "A locked cabin, a rising corridor, and a child's yellow jacket. Inspect the ship to uncover what kept you from the lifeboat.",
        clueIds: ["clue-ship-lockplate", "clue-ship-manifest", "clue-ship-jacket", "clue-ship-signpost", "clue-ship-lanyard"],
        resolution: "You went back to Cabin 417 for {{devface:Dev's|a child's}} yellow jacket, climbed the port stairs as the hull flooded, and reached Mara's lifeboat at the last second."
      }
    ],
    puzzles: {
      "ship-2": {
        id: "puzzle-ship-nav",
        title: "Bulkhead Navigation Chart",
        icon: "🧭",
        prompt: "A brass emergency routing chart is bolted beside the corridor bulkhead. Plot the correct escape bearing from your cabin to unlatch the storm-flare locker beneath it.",
        memoryShift: {
          cardId: "devface",
          prompt: "A brass emergency routing chart is bolted beside the corridor bulkhead. You clutch the small yellow jacket without remembering whose it is. Plot the escape bearing from the cabin to unlatch the storm-flare locker."
        },
        memoryInsight: {
          cardId: "rain",
          text: "Through the upper vent, the sharp scent of rain pulls cleanly toward the port side—confirming the port stairwell is sheltered from the breaking swell."
        },
        relatedClueIds: ["clue-ship-lockplate", "clue-ship-manifest", "clue-ship-signpost"],
        attempts: [
          {
            id: "starboard-208",
            label: "Starboard ladder · Upper Deck 208",
            correct: false,
            feedback: "The brass needle shudders and slips back. The corridor bulkhead markings cross out the starboard side, and your boarding slip does not list Deck 208."
          },
          {
            id: "midship-boiler",
            label: "Midship hatch · Boiler Passage",
            correct: false,
            feedback: "The latch stays jammed. Neither the lower-deck cabin slip nor the crew's grease-pencil notice points toward midship."
          },
          {
            id: "port-417",
            label: "Port stairs · Up from Cabin 417",
            correct: true,
            feedback: "The brass pointer locks onto the port stairwell from Cabin 417. Beneath the chart, the emergency flare locker clicks open."
          }
        ],
        decision: {
          key: "shipDecision",
          prompt: "Inside lies one last storm flare and a wet crew log showing Mara held the final lifeboat against orders. What do you do?",
          memoryShift: {
            cardId: "devface",
            prompt: "Inside lies one last storm flare and a wet crew log showing Mara held the final lifeboat against orders. Even without a face to attach to the yellow jacket, the choice weighs heavy. What do you do?"
          },
          options: [
            {
              id: "trust_mara",
              label: "Fire the flare for Mara's lifeboat",
              summary: "You trusted Mara and fired the storm flare from the port stairwell, signalling the launch early.",
              consequenceNote: "Mara spots your flare before you reach the davits and braces a lifeline.",
              memoryVariant: {
                cardId: "mum",
                summary: "You fired the storm flare toward the shouting crew on the water, trusting a steadiness you could no longer name."
              }
            },
            {
              id: "search_berths",
              label: "Keep the flare dark and sweep the lower berths",
              summary: "You held back the flare to sweep the flooding corridor one last time for anyone left behind.",
              consequenceNote: "You arrive late at the davits, carrying a waterlogged berth tag that follows you into later memories.",
              memoryVariant: {
                cardId: "devface",
                summary: "You swept the flooding corridor in the dark, searching for someone whose face had already slipped away."
              }
            }
          ]
        },
        journalSolvedSummary: "Plotted the port-stairway escape from Cabin 417 and unlatched the storm-flare locker."
      }
    }
  }
};
