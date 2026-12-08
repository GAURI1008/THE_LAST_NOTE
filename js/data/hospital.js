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
  }
};
