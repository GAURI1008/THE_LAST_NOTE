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
        atmosphere: "Salt spray stings the deck rails while the hull groans beneath the storm. Every wave feels dangerously close to something you promised to protect.",
        environmentShifts: [
          {
            cardId: "rain",
            atmosphere: "Water still lashes the tilting deck, yet the storm has lost its scent and edge—like rain watched through soundproof glass.",
            visualMood: "hollow"
          },
          {
            cardId: "devface",
            atmosphere: "The cold deck tilts toward Cabin 417, pulling you down with an ache whose face you can no longer picture.",
            visualMood: "faded"
          }
        ],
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
            },
            fragmentId: "frag-ship-radio"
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
            },
            crossLocationNotes: [
              {
                condition: { clueId: "clue-hospital-chart" },
                text: "Seeing the cabin number again after the hospital chart makes the timeline click: the rescue admission on 09/22 began right here on this tilting deck."
              }
            ]
          }
        ]
      },
      "ship-2": {
        name: "The Flooded Corridor",
        atmosphere: "Black seawater sloshes against the cabin doors, lit by an emergency bulb flickering over the port stairwell.",
        environmentShifts: [
          {
            cardId: "devface",
            atmosphere: "The flooded corridor feels eerily empty—you hold a child's yellow jacket without remembering whose small hands folded it.",
            visualMood: "faded"
          },
          {
            cardId: "school",
            atmosphere: "The bulkhead markings blur into unfamiliar lines, as if the habit of reading signs in a hurry has loosened.",
            visualMood: "hollow"
          }
        ],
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
            fragmentId: "frag-ship-note",
            crossLocationNotes: [
              {
                condition: { visitedSetting: "hospital" },
                text: "After seeing the visitor's chair in the hospital ward, you realize why you could never drop this jacket—it was the last dry piece of home you carried out of the sea."
              }
            ],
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
        atmosphere: "Wind whips across the lowering davits. Below the rail, Mara leans out over the black swell, refusing to let the ropes slip.",
        environmentShifts: [
          {
            cardId: "mum",
            atmosphere: "The wind drowns the warmth out of every shout from the lifeboat, leaving only urgent syllables over black water.",
            visualMood: "hollow"
          },
          {
            cardId: "name",
            atmosphere: "Someone on the lifeboat is calling a name into the spray, and it takes you a beat too long to realize they mean you.",
            visualMood: "faded"
          }
        ],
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
              trustEffects: { mara: 1 },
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
              trustEffects: { mara: -1 },
              memoryVariant: {
                cardId: "devface",
                summary: "You swept the flooding corridor in the dark, searching for someone whose face had already slipped away."
              }
            }
          ]
        },
        journalSolvedSummary: "Plotted the port-stairway escape from Cabin 417 and unlatched the storm-flare locker."
      }
    },
    dialogues: {
      "ship-3": {
        id: "dialogue-ship-mara",
        characterId: "mara",
        speakerName: "Mara",
        icon: "⚓",
        role: "Lifeboat Deckhand",
        greeting: "Mara braces one boot against the gunwale, knuckles white on the davit line. 'Don't freeze on me now—tell me you're coming down!'",
        memoryShift: {
          cardId: "mum",
          greeting: "Mara shouts over the spray, her voice stripped of the familiar steadiness you once leaned on. 'Don't freeze on me—are you coming down or not?'"
        },
        crossLocationGreetings: [
          {
            condition: { choice: { key: "shipDecision", value: "trust_mara" } },
            greeting: "Mara spots the crimson smoke still drifting off your coat and lets out a sharp breath of relief. 'Good flare—you bought us thirty seconds. Talk fast and grab the rope!'"
          },
          {
            condition: { choice: { key: "shipDecision", value: "search_berths" } },
            greeting: "Mara's jaw tightens as she sees you emerge late from the flooded stairwell. 'You went back into the dark without signalling? I nearly lost the davit holding for you!'"
          }
        ],
        topics: [
          {
            id: "mara-why-hold",
            label: "Ask why she held the last boat against orders",
            trustDelta: 1,
            choiceKey: "maraBond",
            choiceValue: "understood_duty",
            reply: "'Because the manifest showed someone still on the lower deck,' Mara shouts back, steadying the rope. 'My captain said cut loose at two-fifteen. I wasn't leaving you in the dark for a schedule.'",
            memoryShift: {
              cardId: "name",
              reply: "'Because Cabin 417 wasn't accounted for,' Mara shouts back. 'I didn't even know your name—I just wasn't leaving someone down there alone.'"
            },
            insight: "Mara disobeyed launch orders at 02:15 to wait for Cabin 417."
          },
          {
            id: "mara-ask-cabin",
            label: "Ask if anyone else made it out of Cabin 417",
            requiresClueId: "clue-ship-jacket",
            trustDelta: 1,
            choiceKey: "maraCabinTruth",
            choiceValue: "asked_truth",
            reply: "Mara's eyes drop to the small yellow jacket clutched against your chest, and her anger softens into grief. '{{devface:Dev|The little one}} was already on the first launch, safe with {{mum:your mother|your family}}. You went back for the jacket alone—and the sea caught you.'",
            memoryShift: {
              cardId: "devface",
              reply: "Mara's eyes drop to the small yellow jacket against your chest. 'The child who wore that was already on the first boat, safe. You went back for the coat—and the water took the corridor.'"
            },
            insight: "Mara confirms Dev was already safe on the first lifeboat; you went back for the jacket alone."
          },
          {
            id: "mara-hospital-link",
            label: "Tell her about the sea-rescue admission chart on 09/22",
            requiresClueId: "clue-hospital-chart",
            trustDelta: 1,
            choiceKey: "linkedShipHospital",
            choiceValue: "told_mara",
            reply: "A fierce, startled smile breaks across Mara's wet face. 'Then I did haul you out. Tell whoever is sitting beside your bed on 09/22 that the port davits held.'",
            insight: "Mara's rescue directly connects to your 09/22 admission in Nurse Ella's ward."
          }
        ]
      }
    }
  }
};
