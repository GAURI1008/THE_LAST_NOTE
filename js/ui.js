export function renderGatePreview(container, gate, onTry) {
  container.replaceChildren();

  const main = document.createElement("main");
  main.className = "min-h-screen flex items-center justify-center p-6";

  const card = document.createElement("section");
  card.className = "max-w-xl w-full space-y-6";

  const text = document.createElement("p");
  text.className = "font-story text-xl leading-relaxed";
  text.textContent = gate.text;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "px-5 py-3 rounded-lg border border-current/30 hover:border-current/70 transition";
  button.textContent = gate.tryLabel;
  button.addEventListener("click", onTry);

  card.append(text, button);
  main.append(card);
  container.append(main);
}
