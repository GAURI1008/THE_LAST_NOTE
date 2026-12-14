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
      pass: "The door unlocks with a soft click."
    },
    {
      id: "hospital-3",
      text: "A phone rings in an empty room. Whoever is calling, you feel you should have answered years ago.",
      tryLabel: "Let it ring",
      fail: { text: "You wait too long. When you lift the receiver, the line is dead. The caller ID reads: [[HOME]]." },
      clue: { pattern: "home", label: "Answer, 'I'm coming home.'" },
      spend: { cards: ["mum", "devface"] },
      pass: "You lift the phone."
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
            }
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
            }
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
            }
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
    ]
  }
};
