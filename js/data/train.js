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
      pass: "The door gives way."
    },
    {
      id: "train-3",
      text: "The last carriage. A door with no handle. Behind it, someone is humming.",
      tryLabel: "Press your ear to the door",
      fail: { text: "The humming is the song you can't place. Words fog the glass: LET GO, OR [[HOLD]] ON." },
      clue: { pattern: "hold", label: "Hold on" },
      spend: { cards: ["devface", "name"] },
      pass: "The door opens onto light."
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
            hiddenInfo: "Only the return stub is stamped: 'Valid until you decide to step off.'"
          }
        ]
      },
      "train-2": {
        name: "The Passenger Compartment",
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
            }
          }
        ]
      },
      "train-3": {
        name: "The Last Carriage",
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
            hiddenInfo: "You boarded with nothing except what you refused to leave behind."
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
    ]
  }
};
