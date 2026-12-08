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
  }
};
