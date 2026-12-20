import { appendStoryText } from "../effects/storyForgets.js";

const ORIGINS = [
  { id: "208", label: "Upper Deck 208", x: 112, y: 52 },
  { id: "boiler", label: "Boiler Hatch", x: 196, y: 122 },
  { id: "417", label: "Cabin 417", x: 96, y: 124 }
];

const ROUTES = [
  { id: "starboard", label: "Starboard Ladder", x: 298, y: 44 },
  { id: "midship", label: "Midship Passage", x: 196, y: 44 },
  { id: "port", label: "Port Stairs", x: 94, y: 44 }
];

function buildDeckSchematicSvg(originId, routeId, solved) {
  const origin = ORIGINS.find(o => o.id === originId) ?? ORIGINS[0];
  const route = ROUTES.find(r => r.id === routeId) ?? ROUTES[0];
  const lineColor = solved ? "#7fd1a4" : "#f0c878";

  return `
    <svg class="ship-nav-svg" viewBox="0 0 390 170" aria-hidden="true">
      <defs>
        <linearGradient id="nav-plate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b1a28"/>
          <stop offset="100%" stop-color="#07111b"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="382" height="162" rx="6" fill="url(#nav-plate)" stroke="#6d5935" stroke-width="1.8"/>
      <!-- Hull deck grid lines -->
      <line x1="22" y1="84" x2="368" y2="84" stroke="#254259" stroke-width="1.2" stroke-dasharray="5 4"/>
      <line x1="145" y1="22" x2="145" y2="148" stroke="#1b3347" stroke-width="1"/>
      <line x1="248" y1="22" x2="248" y2="148" stroke="#1b3347" stroke-width="1"/>
      <!-- Waterline tint on starboard lower side -->
      <path d="M248,84 L368,84 L368,154 L220,154 Z" fill="#183850" opacity="0.45"/>
      <text x="308" y="138" fill="#6f9bb5" font-family="monospace" font-size="8.5" text-anchor="middle" opacity="0.8">FLOODING</text>
      <!-- Route target nodes -->
      ${ROUTES.map(r => {
        const active = r.id === route.id;
        return `
          <g>
            <circle cx="${r.x}" cy="${r.y}" r="${active ? 7 : 5}" fill="${active ? lineColor : "#162a3b"}" stroke="${active ? "#fff0cc" : "#567891"}" stroke-width="1.5"/>
            <text x="${r.x}" y="${r.y - 12}" fill="${active ? "#f6e7c4" : "#8ba7ba"}" font-family="Cinzel, serif" font-size="9.5" text-anchor="middle" letter-spacing="0.8">${r.id.toUpperCase()}</text>
          </g>
        `;
      }).join("")}
      <!-- Origin cabin nodes -->
      ${ORIGINS.map(o => {
        const active = o.id === origin.id;
        return `
          <g>
            <rect x="${o.x - 24}" y="${o.y - 11}" width="48" height="22" rx="3" fill="${active ? "rgba(212,177,110,0.22)" : "#102130"}" stroke="${active ? "#f0d295" : "#44657d"}" stroke-width="1.4"/>
            <text x="${o.x}" y="${o.y + 4}" fill="${active ? "#f6e7c4" : "#8ba7ba"}" font-family="monospace" font-size="9.5" text-anchor="middle">${o.id.toUpperCase()}</text>
          </g>
        `;
      }).join("")}
      <!-- Live plotted brass route line -->
      <line x1="${origin.x}" y1="${origin.y}" x2="${route.x}" y2="${route.y}" stroke="${lineColor}" stroke-width="2.4" stroke-dasharray="${solved ? "none" : "6 4"}"/>
      <circle cx="${origin.x}" cy="${origin.y}" r="3.5" fill="${lineColor}"/>
    </svg>
  `;
}

/**
 * Interactive Bulkhead Navigation Chart for Ship Gate 2 (`puzzle-ship-nav`).
 * Delegates all rule evaluation and persistence to the existing engine
 * `onAttemptPuzzle` and `onMakeDecision` callbacks.
 */
export function createShipNavPuzzlePanel({
  puzzle,
  memories,
  onAttemptPuzzle,
  onMakeDecision,
  onOpenJournal
}) {
  const section = document.createElement("section");
  section.className = [
    "puzzle-section ship-nav-puzzle rounded-lg border p-4 sm:p-5 space-y-3.5",
    puzzle.solved ? "is-solved" : ""
  ].filter(Boolean).join(" ");
  section.dataset.puzzlePanel = puzzle.id;
  section.setAttribute("aria-label", `Interactive instrument: ${puzzle.title}`);

  // Header
  const topRow = document.createElement("div");
  topRow.className = "flex flex-wrap items-center justify-between gap-2";

  const titleWrap = document.createElement("div");
  titleWrap.className = "flex flex-wrap items-center gap-2";

  const heading = document.createElement("h2");
  heading.className = "text-xs sm:text-sm uppercase tracking-wider font-display text-[#f0d295]";
  heading.textContent = `${puzzle.icon} ${puzzle.title}`;
  titleWrap.append(heading);

  if (puzzle.memoryAltered) {
    const shiftTag = document.createElement("span");
    shiftTag.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    shiftTag.textContent = "Memory shifted";
    titleWrap.append(shiftTag);
  }

  const statusWrap = document.createElement("div");
  statusWrap.className = "flex items-center gap-2 text-xs";

  const statusBadge = document.createElement("span");
  statusBadge.className = puzzle.solved
    ? "puzzle-status-badge is-solved text-[10px] uppercase tracking-wider px-2 py-0.5 rounded"
    : "puzzle-status-badge text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
  if (puzzle.solved && puzzle.decision && !puzzle.decision.chosenId) {
    statusBadge.textContent = "Locker unlatched · Decide";
  } else if (puzzle.solved) {
    statusBadge.textContent = "Bearing locked";
  } else {
    statusBadge.textContent = `${puzzle.discoveredRelatedCount} / ${puzzle.totalRelatedCount} clues gathered`;
  }
  statusWrap.append(statusBadge);

  if (onOpenJournal && !puzzle.solved) {
    const journalLink = document.createElement("button");
    journalLink.type = "button";
    journalLink.dataset.puzzleOpenJournal = "true";
    journalLink.className = "text-[11px] underline underline-offset-2 text-[#e6c687] opacity-85 hover:opacity-100 transition";
    journalLink.textContent = "Check Notebook";
    journalLink.addEventListener("click", () => onOpenJournal("clues"));
    statusWrap.append(journalLink);
  }

  topRow.append(titleWrap, statusWrap);
  section.append(topRow);

  const promptEl = document.createElement("p");
  promptEl.className = "font-story text-base leading-relaxed text-[#ece5d3]";
  appendStoryText(promptEl, puzzle.prompt, memories);
  section.append(promptEl);

  if (puzzle.memoryInsight?.unlocked && puzzle.memoryInsight.text) {
    const insight = document.createElement("p");
    insight.className = "puzzle-memory-insight font-story italic text-sm text-[#d6e2ea] border-l-2 pl-3";
    insight.dataset.puzzleMemoryInsight = puzzle.memoryInsight.cardId;
    insight.style.borderColor = "var(--ship-brass, #d4b16e)";
    appendStoryText(insight, puzzle.memoryInsight.text, memories);
    section.append(insight);
  }

  // Discovered related clue reference pills
  if (Array.isArray(puzzle.relatedClues) && puzzle.relatedClues.length > 0) {
    const clueStrip = document.createElement("div");
    clueStrip.className = "flex flex-wrap items-center gap-1.5";
    clueStrip.setAttribute("aria-label", "Related clues");

    for (const clue of puzzle.relatedClues) {
      const pill = document.createElement("span");
      pill.className = clue.discovered
        ? "ship-nav-clue-pill is-found"
        : "ship-nav-clue-pill";
      pill.textContent = clue.discovered ? `✓ ${clue.title}` : "○ Uncovered clue missing";
      clueStrip.append(pill);
    }
    section.append(clueStrip);
  }

  // Interactive Deck Schematic & Controls
  let selectedOrigin = puzzle.solved ? "417" : "208";
  let selectedRoute = puzzle.solved ? "port" : "starboard";

  const chartGrid = document.createElement("div");
  chartGrid.className = "ship-nav-grid";

  const schematicHost = document.createElement("div");
  schematicHost.className = "ship-nav-schematic";
  const renderSchematic = () => {
    schematicHost.innerHTML = buildDeckSchematicSvg(selectedOrigin, selectedRoute, puzzle.solved);
  };
  renderSchematic();
  chartGrid.append(schematicHost);

  if (!puzzle.solved) {
    const controls = document.createElement("div");
    controls.className = "ship-nav-controls space-y-3";

    // 1. Origin Cabin selector
    const originGroup = document.createElement("div");
    originGroup.className = "space-y-1.5";

    const originLabel = document.createElement("div");
    originLabel.className = "text-[11px] uppercase tracking-wider text-[#a6bccb]";
    originLabel.textContent = "1. Origin Deck / Cabin";

    const originRow = document.createElement("div");
    originRow.className = "flex flex-wrap gap-1.5";

    const syncButtons = () => {
      originRow.querySelectorAll("button").forEach(btn => {
        const active = btn.dataset.navOrigin === selectedOrigin;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      routeRow.querySelectorAll("button").forEach(btn => {
        const active = btn.dataset.navRoute === selectedRoute;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      renderSchematic();
    };

    for (const item of ORIGINS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.navOrigin = item.id;
      btn.className = "ship-nav-dial-btn";
      btn.textContent = item.label;
      btn.addEventListener("click", () => {
        selectedOrigin = item.id;
        syncButtons();
      });
      originRow.append(btn);
    }
    originGroup.append(originLabel, originRow);

    // 2. Escape Bearing selector
    const routeGroup = document.createElement("div");
    routeGroup.className = "space-y-1.5";

    const routeLabel = document.createElement("div");
    routeLabel.className = "text-[11px] uppercase tracking-wider text-[#a6bccb]";
    routeLabel.textContent = "2. Escape Stairwell Bearing";

    const routeRow = document.createElement("div");
    routeRow.className = "flex flex-wrap gap-1.5";

    for (const item of ROUTES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.navRoute = item.id;
      btn.className = "ship-nav-dial-btn";
      btn.textContent = item.label;
      btn.addEventListener("click", () => {
        selectedRoute = item.id;
        syncButtons();
      });
      routeRow.append(btn);
    }
    routeGroup.append(routeLabel, routeRow);

    // 3. Submit bearing -> maps directly to existing engine attemptPuzzle IDs
    const submitBtn = document.createElement("button");
    submitBtn.type = "button";
    submitBtn.dataset.shipNavSubmit = "true";
    submitBtn.className = "ship-action-btn w-full justify-center";
    submitBtn.textContent = "Plot Bearing & Engage Brass Latch";
    submitBtn.addEventListener("click", () => {
      if (!onAttemptPuzzle) return;
      let attemptId = "starboard-208";
      if (selectedOrigin === "417" && selectedRoute === "port") {
        attemptId = "port-417";
      } else if (selectedRoute === "midship" || selectedOrigin === "boiler") {
        attemptId = "midship-boiler";
      }
      onAttemptPuzzle(attemptId);
    });

    controls.append(originGroup, routeGroup, submitBtn);
    chartGrid.append(controls);
    syncButtons();
  }

  section.append(chartGrid);

  if (puzzle.feedback) {
    const feedback = document.createElement("p");
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    feedback.dataset.puzzleFeedback = puzzle.feedback.status;
    feedback.className = [
      "puzzle-feedback panel-reveal text-sm font-story leading-relaxed px-3.5 py-2.5 rounded-lg border",
      puzzle.feedback.status === "wrong" ? "is-wrong" : "is-solved"
    ].join(" ");
    appendStoryText(feedback, puzzle.feedback.message, memories);
    section.append(feedback);
  }

  if (puzzle.solved && puzzle.decision) {
    const decisionBox = document.createElement("div");
    decisionBox.className = "puzzle-decision-box rounded-lg border p-3.5 space-y-2.5";
    decisionBox.dataset.puzzleDecisionBox = puzzle.decision.key;

    if (!puzzle.decision.chosenId) {
      const decHeading = document.createElement("h3");
      decHeading.className = "text-xs uppercase tracking-wider font-display text-[#f0d295]";
      decHeading.textContent = "Storm-Flare Locker Unlatched · A Choice That Remains";
      decisionBox.append(decHeading);

      const decPrompt = document.createElement("p");
      decPrompt.className = "font-story text-base leading-relaxed";
      appendStoryText(decPrompt, puzzle.decision.prompt, memories);
      decisionBox.append(decPrompt);

      const optList = document.createElement("div");
      optList.className = "flex flex-col gap-2 pt-1";
      for (const opt of puzzle.decision.options) {
        const optBtn = document.createElement("button");
        optBtn.type = "button";
        optBtn.dataset.puzzleDecision = opt.id;
        optBtn.className = "puzzle-decision-btn text-left px-3.5 py-2.5 rounded-lg border text-sm transition";
        optBtn.textContent = opt.label;
        if (onMakeDecision) {
          optBtn.addEventListener("click", () => onMakeDecision(opt.id));
        }
        optList.append(optBtn);
      }
      decisionBox.append(optList);
    } else if (puzzle.decision.chosenOption) {
      const decHeading = document.createElement("h3");
      decHeading.className = "text-xs uppercase tracking-wider font-display text-[#f0d295]";
      decHeading.textContent = `Choice recorded · ${puzzle.decision.chosenOption.label}`;
      decisionBox.append(decHeading);

      const decSummary = document.createElement("p");
      decSummary.className = "font-story text-base leading-relaxed";
      decSummary.dataset.puzzleDecided = puzzle.decision.chosenId;
      appendStoryText(decSummary, puzzle.decision.chosenOption.summary, memories);
      decisionBox.append(decSummary);

      if (puzzle.decision.chosenOption.consequenceNote) {
        const note = document.createElement("p");
        note.className = "text-xs italic text-[#b9ccd8]";
        appendStoryText(note, puzzle.decision.chosenOption.consequenceNote, memories);
        decisionBox.append(note);
      }
    }

    section.append(decisionBox);
  }

  return section;
}
