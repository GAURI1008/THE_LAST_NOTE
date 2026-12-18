export default {
  id: "hospital",
  title: "The Hospital",
  theme: "hospital",
  door: { icon: "🏥", label: "The Hospital" },
  intro: "White light. The hum of machines. A silence that feels like it is waiting for you.",
  gates: [
    {
      id: "hospital-1",
      text: "You wake in a silent ward. A nurse blocks the corridor and will not answer a single question.",
      tryLabel: "Push past her",
      fail: { text: "You push past and the lights cut out. Her badge glints: [[ELLA]]. She whispers, 'Not yet.'" },
      clue: { pattern: "ella", label: "Say, 'Please, Ella.'" },
      spend: { cards: ["song", "rain"] },
      pass: "Ella steps aside, almost sadly."
    },
    {
      id: "hospital-2",
      text: "A chart hangs at the foot of a bed. Your name has been blacked out, and the corridor door asks for a code.",
      tryLabel: "Try random numbers",
      fail: { text: "The keypad buzzes. On the wall, someone has scratched: [[0-9-2-2]]." },
      clue: { pattern: "0-?9-?2-?2", label: "Enter 0-9-2-2" },
      spend: { cards: ["name", "school"], lines: { name: "Read your own name through the ink" } },
      pass: "The door unlocks with a soft click.",
      consequences: {
        shipDecision: {
          search_berths: {
            sceneNote: "Clipped beside the bedside tray is the dried lower-berth tag you refused to leave on the sinking ship—someone pressed it flat so you would not lose it."
          }
        }
      }
    },
    {
      id: "hospital-3",
      text: "A phone rings in an empty room. Whoever is calling, you feel you should have answered years ago.",
      tryLabel: "Let it ring",
      fail: { text: "You wait too long. When you lift the receiver, the line is dead. The caller ID reads: [[HOME]]." },
      clue: { pattern: "home", label: "Answer, 'I'm coming home.'" },
      spend: { cards: ["mum", "devface"] },
      pass: "You lift the phone.",
      consequences: {
        hospitalDecision: {
          reveal_truth: {
            sceneNote: "Nurse Ella has already left the unredacted chart on the desk and steadied the receiver for you—the line from HOME is held open.",
            bonusChoice: {
              id: "consequence:hospital-3:reveal_truth",
              label: "Lift the line Ella held open for you",
              badge: "Choice",
              pass: "You lift the receiver before the tone can fade."
            }
          },
          hide_record: {
            sceneNote: "With the addendum tucked out of sight, the ward feels stiller than ever. Each ring sounds like a question you are not sure you deserve to answer."
          }
        }
      }
    }
  ],
  success: {
    text: "A small, faraway voice says only: 'You're awake. Thank God you're awake.' You have been alive all this time.",
    fragment: "You survived. Someone is waiting for you."
  },
  exploration: {
    rooms: {
      "hospital-1": {
        name: "The Silent Ward",
        atmosphere: "Pale fluorescent light hums over waxed tiles. Somewhere down the corridor, a heart monitor keeps a slow, patient rhythm.",
        environmentShifts: [
          {
            cardId: "song",
            atmosphere: "The ward feels unnaturally quiet. Even the steady hum of the machines carries no cadence—only sterile static.",
            visualMood: "hollow"
          },
          {
            cardId: "rain",
            atmosphere: "Gray light presses against the high ward window with no hint of weather or season outside.",
            visualMood: "faded"
          }
        ],
        objects: [
          {
            id: "hospital-clipboard",
            name: "Nurse's Clipboard",
            icon: "📋",
            description: "An aluminum clipboard rests on the desk beside the corridor doors, clipped with crisp pale-blue rounds sheets.",
            hiddenInfo: "Every shift entry is initialed 'E.L.'—Nurse Ella—with a note beside your room: 'Responds to {{song:soft humming|steady sound}}.'",
            memoryShift: {
              cardId: "song",
              description: "An aluminum clipboard rests on the desk. The handwriting on the shift sheets looks tidy and impersonal.",
              hiddenInfo: "Every shift entry is initialed 'E.L.'—Nurse Ella—with a note beside your room: 'Still no response.'"
            },
            clue: {
              id: "clue-hospital-clipboard",
              title: "Nurse Ella's Shift Log",
              summary: "Nurse Ella has watched this ward for months, noting that you stir whenever someone hums {{song:your old tune|a quiet melody}}.",
              memoryShift: {
                cardId: "song",
                summary: "Nurse Ella's shift log tracks months of silence beside your bed, with no trace of what used to wake you."
              },
              mysteryId: "mystery-hospital-ward"
            },
            fragmentId: "frag-hospital-memo"
          },
          {
            id: "hospital-clock",
            name: "Stopped Wall Clock",
            icon: "🕒",
            description: "Fluorescent light pools across the glass face of a round ward clock. Its second hand shudders in place without advancing.",
            hiddenInfo: "Outside the high window, streaks of water cling to the sill, though you can barely place {{rain:the smell of rain|the weather outside}}.",
            memoryShift: {
              cardId: "rain",
              description: "A round ward clock ticks without moving. The air in the corridor smells only of bleach and dry paper.",
              hiddenInfo: "Gray light presses against the high window. Whatever season it is out there has no scent."
            },
            crossLocationNotes: [
              {
                condition: { clueId: "clue-train-map" },
                text: "Staring at the stuck second hand after seeing the train's looping route map, you recognize the same mercy: time pauses here until you are strong enough to step forward."
              }
            ]
          },
          {
            id: "hospital-wristband",
            name: "Faded Wristband",
            icon: "🩹",
            description: "A plastic patient band lies unclasped on the bedside tray, curled from body heat.",
            hiddenInfo: "The admission date is smudged, leaving only the digits 09/22."
          }
        ]
      },
      "hospital-2": {
        name: "The Redacted Bedside",
        atmosphere: "A bedside lamp pools warm light over the hanging chart. Everything in this room looks arranged for someone expected to wake.",
        environmentShifts: [
          {
            cardId: "name",
            atmosphere: "Every form on the bedside tray reads like a stranger's dossier. You stand beside your own bed without recognizing whose life it holds.",
            visualMood: "faded"
          }
        ],
        objects: [
          {
            id: "hospital-chart",
            name: "Blacked-Out Chart",
            icon: "🗂️",
            description: "Thick black marker bars cover the patient name at the top of the hanging chart.",
            hiddenInfo: "Tilted under the lamp, the pressed indentations spell {{name:Aria|four sharp strokes}} through the paper.",
            memoryShift: {
              cardId: "name",
              description: "Thick black marker bars cover the patient name. Even tilted toward the lamp, the grooves in the paper mean nothing to you.",
              hiddenInfo: "Below the redacted line, a margin note reads: 'Admitted after sea rescue. Family notified.'"
            },
            clue: {
              id: "clue-hospital-chart",
              title: "Indented Admission Chart",
              summary: "Beneath the black marker on the chart, the indented letters of {{name:Aria|the patient's name}} mark a sea-rescue survivor.",
              memoryShift: {
                cardId: "name",
                summary: "The redacted admission chart belongs to a sea-rescue survivor, though the name beneath the ink feels like a stranger's."
              },
              mysteryId: "mystery-hospital-ward"
            }
          },
          {
            id: "hospital-wall-scratch",
            name: "Scratched Corridor Wall",
            icon: "🔢",
            description: "Beside the keypad, someone dragged a fingernail or coin across the pale green paint.",
            hiddenInfo: "Four neat grooves read 0-9-2-2—the same date smudged on the patient wristband.",
            clue: {
              id: "clue-hospital-keypad",
              title: "Scratched Date Code",
              summary: "Scratched beside the corridor keypad is the date 0-9-2-2, matching the admission wristband in the ward.",
              mysteryId: "mystery-hospital-ward"
            }
          }
        ]
      },
      "hospital-3": {
        name: "The Empty Room",
        atmosphere: "The telephone rings into the still room, each chime carrying the weight of months spent waiting beside an empty chair.",
        environmentShifts: [
          {
            cardId: "mum",
            atmosphere: "The telephone rings with a hollow insistence. You know someone is waiting on the line, yet you cannot summon the voice that used to steady you.",
            visualMood: "hollow"
          },
          {
            cardId: "devface",
            atmosphere: "A small scarf rests over the visitor's chair, folded with care by hands you can no longer picture.",
            visualMood: "faded"
          }
        ],
        objects: [
          {
            id: "hospital-phone",
            name: "Ringing Telephone",
            icon: "☎️",
            description: "A heavy beige handset vibrates softly on its cradle. The small green screen glows in the dim room.",
            hiddenInfo: "The caller display blinks HOME—and you brace to hear {{mum:Mum's voice|someone who never stopped calling}} on the other end.",
            memoryShift: {
              cardId: "mum",
              description: "A heavy beige handset vibrates softly on its cradle. The green screen blinks a word that feels impossibly far away.",
              hiddenInfo: "The caller display blinks HOME, though you cannot picture the voice waiting on the line."
            },
            clue: {
              id: "clue-hospital-phone",
              title: "Unanswered Call from Home",
              summary: "The bedside line has been ringing from HOME; {{mum:Mum|someone who loves you}} has been waiting for you to wake up.",
              memoryShift: {
                cardId: "mum",
                summary: "The bedside line blinks HOME. Someone is waiting on the other end, even if their voice has faded from your memory."
              },
              mysteryId: "mystery-hospital-ward"
            }
          },
          {
            id: "hospital-chair",
            name: "Visitor's Chair",
            icon: "🪑",
            description: "A vinyl chair sits pulled close to the bed, its armrest worn dull where a hand rested for hours.",
            hiddenInfo: "Folded over the back is a scarf that smells faintly of {{devface:Dev's|a child's}} winter coat.",
            memoryShift: {
              cardId: "devface",
              description: "A vinyl chair sits pulled close to the bed, worn smooth by long vigils.",
              hiddenInfo: "A small folded scarf rests over the back, left behind by a visitor you cannot quite picture."
            },
            fragmentId: "frag-hospital-letter",
            crossLocationNotes: [
              {
                condition: { choice: { key: "shipDecision", value: "search_berths" } },
                text: "Beside the scarf rests the dried lower-berth tag you carried out of the flooding ship—someone dried it carefully so you would find it when you woke."
              }
            ]
          }
        ]
      }
    },
    mysteries: [
      {
        id: "mystery-hospital-ward",
        title: "Why are you in this silent ward?",
        prompt: "A watchful nurse, a blacked-out chart, and a phone that will not stop ringing. Search the ward to learn what happened after the ship.",
        clueIds: ["clue-hospital-clipboard", "clue-hospital-chart", "clue-hospital-keypad", "clue-hospital-phone"],
        resolution: "You survived the wreck and were admitted on 09/22. Nurse Ella kept watch while {{mum:Mum|your family}} waited for you to wake up and come home."
      }
    ],
    puzzles: {
      "hospital-2": {
        id: "puzzle-hospital-record",
        title: "Redacted Admission Dossier",
        icon: "🩺",
        prompt: "Three loose intake summaries have slipped from the hanging chart. Connect the admission date, patient origin, and attending nurse from the ward clues to verify which medical record is yours.",
        memoryShift: {
          cardId: "name",
          prompt: "Three loose intake summaries have slipped from the hanging chart. Without your own name to anchor you, every file reads like Case 0922—a stranger's history. Connect the physical ward clues to identify the true record."
        },
        memoryInsight: {
          cardId: "name",
          text: "Tracing the pen grooves beneath the black marker, you still recognize the sharp slant of Aria—linking your chart directly to the sea-rescue admission."
        },
        relatedClueIds: ["clue-hospital-clipboard", "clue-hospital-chart", "clue-hospital-keypad"],
        attempts: [
          {
            id: "intake-station",
            label: "Intake 04/17 · Station Transfer · Attending: M. Cole",
            correct: false,
            feedback: "The date and initials do not match. Check the faded wristband, the corridor wall grooves, and the rounds clipboard."
          },
          {
            id: "intake-walkin",
            label: "Intake 09/22 · Unidentified Walk-In · Night Orderly",
            correct: false,
            feedback: "09/22 matches the wall grooves, but the blacked-out chart notes a rescue at sea and Nurse Ella's initials."
          },
          {
            id: "intake-rescue",
            label: "Intake 09/22 · Sea-Rescue Survivor · Attending: Ella",
            correct: true,
            feedback: "The brass clip releases. Tucked behind the chart is an unsent discharge addendum signed by Nurse Ella."
          }
        ],
        decision: {
          key: "hospitalDecision",
          prompt: "Ella's addendum notes that the caller at HOME was warned you might never wake. Do you leave the unredacted record in the open for her, or hide it a little longer?",
          memoryShift: {
            cardId: "mum",
            prompt: "Ella's addendum notes that someone at HOME was warned you might never wake, though their voice has faded from you. Do you leave the record in the open, or hide it?"
          },
          options: [
            {
              id: "reveal_truth",
              label: "Leave the unredacted record on the desk for Ella",
              summary: "You left the verified record in plain sight so Ella could finally connect the call from HOME.",
              consequenceNote: "Ella holds the line open for you in the next room.",
              trustEffects: { ella: 1 },
              memoryVariant: {
                cardId: "mum",
                summary: "You left the verified record in plain sight, trusting whoever waits on the line even without remembering their voice."
              }
            },
            {
              id: "hide_record",
              label: "Hide the addendum beneath the mattress",
              summary: "You slipped the addendum out of sight to spare whoever is waiting from another fragile hope.",
              consequenceNote: "Your instinct to hide painful records follows you into the Library.",
              trustEffects: { ella: -1 },
              memoryVariant: {
                cardId: "name",
                summary: "You hid the unnamed addendum beneath the mattress, keeping Case 0922 quiet a little longer."
              }
            }
          ]
        },
        journalSolvedSummary: "Matched admission 09/22, sea-rescue origin, and Nurse Ella's initials to uncover the unsent discharge addendum."
      }
    },
    dialogues: {
      "hospital-1": {
        id: "dialogue-hospital-ella",
        characterId: "ella",
        speakerName: "Nurse Ella",
        icon: "🩺",
        role: "Night-Shift Ward Nurse",
        greeting: "Nurse Ella clasps her clipboard to her chest, eyes tired but kind. 'You're moving too fast for someone who just opened their eyes. Ask me what you need to know—slowly.'",
        memoryShift: {
          cardId: "song",
          greeting: "Nurse Ella watches you with quiet concern. 'You didn't even blink when I hummed earlier. Tell me what you still remember before you walk down that hall.'"
        },
        crossLocationGreetings: [
          {
            condition: { choice: { key: "shipDecision", value: "trust_mara" } },
            greeting: "Nurse Ella's expression softens as she looks at your coat. 'The coast-guard log mentioned a crimson storm flare—deckhand Mara refused to leave the dock until you were admitted. Are you ready to hear what happened next?'"
          },
          {
            condition: { choice: { key: "shipDecision", value: "search_berths" } },
            greeting: "Nurse Ella lowers her clipboard, noticing the salt-stiff berth tag in your hand. 'They brought you in hypothermic, clutching a child's coat and a cabin tag. You wouldn't let go even in the ambulance.'"
          }
        ],
        topics: [
          {
            id: "ella-why-block",
            label: "Ask why she tried to keep you from leaving the ward",
            trustDelta: 1,
            choiceKey: "ellaBond",
            choiceValue: "understood_vigil",
            reply: "'Because every time you woke up too fast, the shock dragged you back under,' Ella says softly. 'I wasn't locking you in. I was trying to keep you here long enough for {{mum:your mother|your family}} to reach the phone.'",
            memoryShift: {
              cardId: "mum",
              reply: "'Because waking up all at once used to pull you back under,' Ella says softly. 'Someone has called this ward every single evening since 09/22, hoping you would stay awake long enough to answer.'"
            },
            insight: "Ella kept you in the ward to protect you from slipping back under before you could answer HOME."
          },
          {
            id: "ella-ask-redaction",
            label: "Question why your name was blacked out on the chart",
            requiresClueId: "clue-hospital-clipboard",
            trustDelta: 1,
            choiceKey: "ellaChartTruth",
            choiceValue: "questioned_redaction",
            reply: "Ella looks down at her shift log, a shadow crossing her face. 'That ink wasn't mine. Whenever someone said {{name:Aria|your name}} out loud, your pulse spiked and you pulled away—as if a part of you was crossing your own name out to survive.'",
            memoryShift: {
              cardId: "name",
              reply: "Ella looks down at her shift log. 'We didn't black out your name—every time we spoke it, your monitor spiked and you retreated deeper inside yourself.'"
            },
            insight: "The redaction wasn't hospital secrecy—it was your own mind shielding you from the shock of waking."
          },
          {
            id: "ella-mention-mara",
            label: "Ask if she remembers Mara from the sea rescue",
            requiresClueId: "clue-ship-lanyard",
            trustDelta: 1,
            choiceKey: "ellaMaraLink",
            choiceValue: "shared_mara",
            reply: "A genuine, weary smile reaches Ella's eyes. 'Mara? She sat in the waiting room in soaked boots until morning, twisting a brass whistle around her fingers. She told me you were too stubborn to drown.'",
            insight: "Mara stayed at the hospital in soaked boots until Ella confirmed you had stabilized."
          }
        ]
      }
    }
  }
};
