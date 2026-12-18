export default {
  id: "train",
  title: "The Train",
  theme: "train",
  door: { icon: "🚆", label: "The Train" },
  intro: "The rhythm of wheels. Purple dusk sliding past the windows. A station that never comes.",
  gates: [
    {
      id: "train-1",
      text: "An empty carriage. The ticket in your hand shows no destination, and the conductor demands payment.",
      tryLabel: "Offer him nothing",
      fail: { text: "He stares. 'Seat [[12]], window,' he says, and puts you off the train. The doors hiss shut." },
      clue: { pattern: "seat ?12|12", label: "Say, 'Seat 12.'" },
      spend: { cards: ["school", "rain"] },
      pass: "He punches your ticket and nods."
    },
    {
      id: "train-2",
      text: "A passenger smiles at you. 'You always sat by the window,' she says. The next door is jammed.",
      tryLabel: "Ask who she is",
      fail: { text: "She vanishes mid-sentence. Carved into the jammed door is a name: [[LINA]]." },
      clue: { pattern: "lina", label: "Say, 'Thank you, Lina.'" },
      spend: { cards: ["mum", "song"] },
      pass: "The door gives way.",
      consequences: {
        libraryDecision: {
          seal_archive: {
            sceneNote: "Lina glances at the faint soot on your fingertips. 'You locked the heavy pages away again in the library, didn't you?' she murmurs gently."
          }
        }
      }
    },
    {
      id: "train-3",
      text: "The last carriage. A door with no handle. Behind it, someone is humming.",
      tryLabel: "Press your ear to the door",
      fail: { text: "The humming is the song you can't place. Words fog the glass: LET GO, OR [[HOLD]] ON." },
      clue: { pattern: "hold", label: "Hold on" },
      spend: { cards: ["devface", "name"] },
      pass: "The door opens onto light.",
      consequences: {
        trainDecision: {
          trust_lina: {
            sceneNote: "Lina stands quietly beside you, resting a warm hand near the misted glass as the humming swells into a steady welcome.",
            bonusChoice: {
              id: "consequence:train-3:trust_lina",
              label: "Step with Lina through the humming light",
              badge: "Choice",
              pass: "The handleless door parts smoothly onto warm light."
            }
          },
          question_lina: {
            sceneNote: "You stand alone before the misted glass. Without Lina's shelter, the humming behind the timber sounds starkly, unmistakably real."
          }
        }
      }
    }
  ],
  success: {
    text: "The train slows. For the first time you know where it is going: wherever you choose.",
    fragment: "The destination is a choice."
  },
  exploration: {
    rooms: {
      "train-1": {
        name: "The Empty Carriage",
        atmosphere: "Violet dusk glides endlessly past the glass while the rails click a lullaby that never reaches a platform.",
        environmentShifts: [
          {
            cardId: "rain",
            atmosphere: "The dusk outside slides past dry, motionless glass—no storm, no weather, only an unbroken purple hush.",
            visualMood: "hollow"
          },
          {
            cardId: "school",
            atmosphere: "Seat 12 sits polished by old habit, though the memory of why you always chose the window has quietly thinned.",
            visualMood: "faded"
          }
        ],
        objects: [
          {
            id: "train-seat-plaque",
            name: "Brass Seat Plaque",
            icon: "💺",
            description: "Along the luggage rail above the window seat, a small brass plate catches the violet dusk.",
            hiddenInfo: "The number 12 is polished bright by years of leaning elbows, beside a faint pencil sketch from {{school:a school notebook|an old notebook}}.",
            memoryShift: {
              cardId: "school",
              description: "A small brass plate catches the violet dusk above the window seat.",
              hiddenInfo: "The number 12 is polished bright, though you cannot remember why this seat feels reserved for you."
            },
            clue: {
              id: "clue-train-seat",
              title: "Reserved Window: Seat 12",
              summary: "Seat 12 by the window has been worn smooth by habit—the exact seat the conductor expects you to claim.",
              mysteryId: "mystery-train-destination"
            }
          },
          {
            id: "train-window",
            name: "Dusk-Streaked Window",
            icon: "🌆",
            description: "Purple twilight rushes past the glass without ever turning to night. Distant streetlights blur into ribbons.",
            hiddenInfo: "For a second, your reflection looks younger—watching {{rain:raindrops race down the pane|water slide down the glass}}.",
            memoryShift: {
              cardId: "rain",
              description: "Purple twilight rushes past the dry glass without ever turning to night.",
              hiddenInfo: "Your reflection stares back from the window, waiting for a station that never arrives."
            }
          },
          {
            id: "train-ticket",
            name: "Unpunched Paper Ticket",
            icon: "🎫",
            description: "The stiff card in your palm is blank where the station name should be printed.",
            hiddenInfo: "Only the return stub is stamped: 'Valid until you decide to step off.'",
            fragmentId: "frag-train-announcement",
            crossLocationNotes: [
              {
                condition: { visitedSetting: "library" },
                text: "After the Library, the blank destination line feels familiar: it is written in the same quiet restraint as the Keeper's ledger, waiting for you to name where you belong."
              }
            ]
          }
        ]
      },
      "train-2": {
        name: "The Passenger Compartment",
        atmosphere: "Soft violet light pools across velvet seats. Lina sits by the window as if she has kept this compartment warm for you for years.",
        environmentShifts: [
          {
            cardId: "mum",
            atmosphere: "The compartment feels cooler and quieter; Lina's gentle smile lingers, though you can no longer recall whose warmth it echoes.",
            visualMood: "faded"
          },
          {
            cardId: "song",
            atmosphere: "The clack of the wheels sounds flat and mechanical without the melody that used to ride beneath it.",
            visualMood: "hollow"
          }
        ],
        objects: [
          {
            id: "train-door-carving",
            name: "Jammed Door Frame",
            icon: "🚪",
            description: "The sliding wooden door between carriages sits wedged half an inch off its brass track.",
            hiddenInfo: "Carved neatly into the varnish at eye level is a name: LINA—and the passenger's warm smile echoes {{mum:Mum's gentle patience|a kindness you can barely place}}.",
            memoryShift: {
              cardId: "mum",
              description: "The sliding wooden door sits wedged off its brass track. The compartment feels suddenly quiet.",
              hiddenInfo: "Carved into the varnish at eye level is a single name: LINA."
            },
            clue: {
              id: "clue-train-lina",
              title: "Name in the Door Frame",
              summary: "The name LINA is carved into the jammed carriage door—the passenger who remembers how you always sat by the window.",
              memoryShift: {
                cardId: "mum",
                summary: "LINA is carved into the jammed door frame, though the warmth behind the passenger's smile has grown hard to recall."
              },
              mysteryId: "mystery-train-destination"
            }
          },
          {
            id: "train-timetable",
            name: "Faded Route Map",
            icon: "🗺️",
            description: "Behind scratched acrylic, a railway diagram traces a single loop through four unnamed stops.",
            hiddenInfo: "Every line curves back toward the centre until a passenger chooses where to disembark.",
            clue: {
              id: "clue-train-map",
              title: "Looping Route Diagram",
              summary: "The carriage route map has no final terminus—the train circles endlessly until the rider chooses a destination.",
              mysteryId: "mystery-train-destination"
            },
            crossLocationNotes: [
              {
                condition: { clueId: "clue-ship-manifest" },
                text: "Looking closely at the four unnamed stops on the loop, you trace your own crossing: the sea, the ward, the stacks, and this dusk carriage."
              }
            ]
          }
        ]
      },
      "train-3": {
        name: "The Last Carriage",
        atmosphere: "A narrow door with no handle trembles softly with warm light and a familiar hum just beyond the frosted glass.",
        environmentShifts: [
          {
            cardId: "devface",
            atmosphere: "Warm light leaks around the handleless door, yet you can no longer picture whose breath misted the glass on the other side.",
            visualMood: "faded"
          },
          {
            cardId: "song",
            atmosphere: "Behind the timber, a faint vibration pulses without melody—a rhythm asking you to hold on even after the tune is gone.",
            visualMood: "hollow"
          }
        ],
        objects: [
          {
            id: "train-misted-glass",
            name: "Misted Door Glass",
            icon: "🪟",
            description: "Condensation clouds the narrow window of the handleless door. Behind it, a low melody hums through the timber.",
            hiddenInfo: "Through the frost, two words appear in breath-warmed letters: HOLD ON—hummed to {{song:the song you used to know|a tune slipping through your fingers}}.",
            memoryShift: {
              cardId: "song",
              description: "Condensation clouds the narrow window of the handleless door. A steady vibration hums behind the timber.",
              hiddenInfo: "Through the frost, two words appear in breath-warmed letters: HOLD ON."
            },
            clue: {
              id: "clue-train-glass",
              title: "Words in the Condensation",
              summary: "Breath on the last carriage glass spells out HOLD ON, paired with {{devface:Dev's|a familiar}} steady humming just beyond the door.",
              memoryShift: {
                cardId: "devface",
                summary: "Breath on the last carriage glass spells out HOLD ON, though you can no longer picture who is humming on the other side."
              },
              mysteryId: "mystery-train-destination"
            }
          },
          {
            id: "train-luggage-rack",
            name: "Overhead Luggage Rack",
            icon: "🧳",
            description: "Empty brass netting sways with the rhythm of the rails.",
            hiddenInfo: "You boarded with nothing except what you refused to leave behind.",
            fragmentId: "frag-train-flashback"
          }
        ]
      }
    },
    mysteries: [
      {
        id: "mystery-train-destination",
        title: "Where is this train going?",
        prompt: "A blank ticket, a vanished passenger, and a door with no handle. Inspect the carriages to discover why the station never comes.",
        clueIds: ["clue-train-seat", "clue-train-lina", "clue-train-map", "clue-train-glass"],
        resolution: "The train has no fixed terminus—it keeps looping from Seat 12 until you choose whether to hold on and step off into the light."
      }
    ],
    puzzles: {
      "train-2": {
        id: "puzzle-train-journey",
        title: "Brass Destination Board",
        icon: "🚉",
        prompt: "Beside the jammed sliding door, a mechanical destination board clacks endlessly through blank slats. Connect your seat plaque, the route diagram, and the name carved in the frame to set how this journey ends.",
        memoryShift: {
          cardId: "mum",
          prompt: "Beside the jammed sliding door, a mechanical destination board clacks through blank slats. The passenger's smile feels distant now, like a kindness from a dream—yet the seat number, route map, and carved wood still hold the truth."
        },
        memoryInsight: {
          cardId: "mum",
          text: "Something in Lina's patient cadence mirrors Mum's voice—telling you she was never here to trap you, only to keep you company until you were ready to choose a stop."
        },
        relatedClueIds: ["clue-train-seat", "clue-train-lina", "clue-train-map"],
        attempts: [
          {
            id: "wait-terminus",
            label: "Wait for the final terminus · Seat 1",
            correct: false,
            feedback: "The slats spin right back to blank. The carriage route diagram shows no fixed terminus, and your polished brass plaque is not Seat 1."
          },
          {
            id: "pull-brake",
            label: "Force the emergency brake · Leave the carriage",
            correct: false,
            feedback: "The brake lever will not move. Your unpunched stub warns that the train keeps running until you choose where to step off."
          },
          {
            id: "seat12-lina-choose",
            label: "Claim Seat 12 · Name Lina · Choose your own stop",
            correct: true,
            feedback: "The slats settle with a soft chime. The train is a loop of mercy—it never had a fixed station because Lina was waiting for you to choose whether to return."
          }
        ],
        decision: {
          key: "trainDecision",
          prompt: "Lina stands beside the unlatched doorway. She offers to walk with you to the handleless door ahead, or step back so you can face what is humming behind it alone.",
          memoryShift: {
            cardId: "mum",
            prompt: "Lina stands beside the unlatched doorway, her gentle expression hard to place. Do you walk with her to the last carriage, or face the humming door alone?"
          },
          options: [
            {
              id: "trust_lina",
              label: "Trust Lina to walk with you to the last carriage",
              summary: "You accepted Lina's hand, carrying the quiet mercy of the journey toward the humming door.",
              consequenceNote: "Lina steadies you at the handleless door in the last carriage.",
              trustEffects: { lina: 1 },
              memoryVariant: {
                cardId: "mum",
                summary: "You walked beside Lina even though you could no longer remember whose gentleness she echoed."
              }
            },
            {
              id: "question_lina",
              label: "Question the comfort and walk alone",
              summary: "You stepped past Lina on your own, refusing to mistake a soothing loop for home.",
              consequenceNote: "You reach the last carriage alone with sharper clarity, remembered at the Final Door.",
              trustEffects: { lina: -1 },
              memoryVariant: {
                cardId: "devface",
                summary: "You walked alone toward the humming door, determined to face whoever waited beyond the glass."
              }
            }
          ]
        },
        journalSolvedSummary: "Set the brass destination board using Seat 12, Lina's name, and the looping route map, uncovering why the station never came."
      }
    },
    dialogues: {
      "train-2": {
        id: "dialogue-train-lina",
        characterId: "lina",
        speakerName: "Lina",
        icon: "🌙",
        role: "Window-Seat Passenger",
        greeting: "Lina folds her hands in her lap, the violet dusk catching the silver at her sleeve. 'You always sit by the window when you're tired. Stay a minute—tell me what you've been carrying.'",
        memoryShift: {
          cardId: "mum",
          greeting: "Lina looks at you with a quiet ache, as if noticing something missing from the air between you. 'You don't recognize why my voice feels familiar anymore, do you?'"
        },
        crossLocationGreetings: [
          {
            condition: { choice: { key: "libraryDecision", value: "preserve_archive" } },
            greeting: "Lina gazes at your clean, ash-free hands and smiles softly. 'You left the ledger open in the library. That took courage. I don't think you need this train to hide anymore.'"
          },
          {
            condition: { choice: { key: "libraryDecision", value: "seal_archive" } },
            greeting: "Lina glances gently at the soot still clinging to your fingers. 'You locked the burning pages away again in the stacks. I understand—dusk is much easier to bear than morning.'"
          }
        ],
        topics: [
          {
            id: "lina-why-loop",
            label: "Ask why the train never reaches a station",
            requiresClueId: "clue-train-map",
            trustDelta: 1,
            choiceKey: "linaLoopTruth",
            choiceValue: "asked_loop",
            reply: "'Because a station means choosing,' Lina murmurs, watching the blurred lights slide by. 'As long as the wheels keep turning, you don't have to decide whether waking up will hurt too much.'",
            insight: "Lina explains the train is a mercy-loop—holding off the moment of choice until you are ready."
          },
          {
            id: "lina-who-are-you",
            label: "Ask if she is like the Keeper—something you built to survive",
            requiresClueId: "clue-library-mirror",
            trustDelta: 1,
            choiceKey: "linaMirrorLink",
            choiceValue: "asked_origin",
            reply: "Lina's smile turns luminous and tear-bright. 'The Keeper locked away the grief. I was the gentler half—the warmth you stitched together from {{mum:Mum's patience|every kindness you ever knew}} so you wouldn't wait in the dark alone.'",
            memoryShift: {
              cardId: "mum",
              reply: "Lina's smile turns tear-bright. 'The Keeper locked away the grief. I was the gentler half—built from a tenderness you can't quite name anymore, just so the dark wouldn't be empty.'"
            },
            insight: "Lina is the counterpart to the Keeper: the warmth you built to keep yourself company in the coma."
          },
          {
            id: "lina-ready-step-off",
            label: "Tell her you are ready to hear what is humming ahead",
            trustDelta: 1,
            choiceKey: "linaFarewell",
            choiceValue: "ready_to_wake",
            reply: "'Then don't look back at the empty seats,' Lina whispers, resting a warm hand briefly on the door frame. 'Step off when the light opens. We only ever wanted you to make it home.'",
            insight: "Lina blesses your decision to leave the loop and face what waits beyond the handleless door."
          }
        ]
      }
    }
  }
};
