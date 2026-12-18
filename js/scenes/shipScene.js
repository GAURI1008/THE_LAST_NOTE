import { appendStoryText } from "../effects/storyForgets.js";

/**
 * Renders the bespoke layered SVG environment for each of the Ship's three rooms.
 * Uses pure static SVG markup (no user input) for crisp scaling across viewports.
 */
function buildShipBackdropSvg(gateId, visualMood = "normal") {
  const isHollow = visualMood === "hollow";
  const isFaded = visualMood === "faded";

  if (gateId === "ship-2") {
    return `
      <svg class="ship-scene-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ship2-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0a1622"/>
            <stop offset="62%" stop-color="#112232"/>
            <stop offset="100%" stop-color="#071018"/>
          </linearGradient>
          <radialGradient id="ship2-lamp" cx="50%" cy="16%" r="55%">
            <stop offset="0%" stop-color="${isHollow ? "#9fb3c4" : "#f0c678"}" stop-opacity="${isFaded ? "0.22" : "0.34"}"/>
            <stop offset="48%" stop-color="#3d6c8c" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#071018" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="ship2-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#173247" stop-opacity="0.88"/>
            <stop offset="100%" stop-color="#040b12" stop-opacity="0.98"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#ship2-wall)"/>
        <!-- Corridor perspective ribs -->
        <polygon points="0,0 280,115 280,385 0,540" fill="#0d1c2b" stroke="#223a50" stroke-width="1.5"/>
        <polygon points="960,0 680,115 680,385 960,540" fill="#0c1926" stroke="#223a50" stroke-width="1.5"/>
        <rect x="280" y="115" width="400" height="270" fill="#09131e" stroke="#223a50" stroke-width="1.5"/>
        <!-- Overhead pipes -->
        <line x1="0" y1="54" x2="960" y2="54" stroke="#1e3447" stroke-width="6"/>
        <line x1="120" y1="84" x2="840" y2="84" stroke="#182b3b" stroke-width="4"/>
        <!-- Cabin 417 open bunk alcove (left) -->
        <polygon points="88,162 246,192 246,388 88,448" fill="#08121b" stroke="#2c4962" stroke-width="2"/>
        <rect x="116" y="316" width="118" height="20" rx="2" fill="#233748"/>
        <!-- Small yellow jacket draped on bunk -->
        <path d="M168,292 C182,286 206,292 214,312 L208,338 L166,336 L160,312 Z" fill="${isFaded ? "#9b8c58" : "#d9a938"}" opacity="0.9"/>
        <path d="M180,294 L190,334" stroke="#7d5c16" stroke-width="1.5" opacity="0.7"/>
        <!-- Riveted bulkhead signpost (center) -->
        <g transform="translate(425, 166) rotate(-2.5)">
          <rect x="0" y="0" width="166" height="58" rx="3" fill="#172a3a" stroke="#4d6e87" stroke-width="1.6"/>
          <line x1="18" y1="22" x2="148" y2="22" stroke="#8fb4cc" stroke-width="2"/>
          <line x1="18" y1="40" x2="132" y2="40" stroke="#9e5050" stroke-width="2" stroke-dasharray="6 4"/>
          <circle cx="9" cy="9" r="2.2" fill="#7c98ad"/>
          <circle cx="157" cy="9" r="2.2" fill="#7c98ad"/>
        </g>
        <!-- Port stairwell doorway (center-back) -->
        <rect x="332" y="246" width="118" height="142" fill="#050c13" stroke="#31516a" stroke-width="1.5"/>
        <line x1="342" y1="364" x2="440" y2="364" stroke="#243f54" stroke-width="3"/>
        <line x1="346" y1="342" x2="436" y2="342" stroke="#1e3547" stroke-width="3"/>
        <line x1="350" y1="320" x2="432" y2="320" stroke="#192c3b" stroke-width="3"/>
        <!-- Open metal bunk locker (right) -->
        <g transform="translate(705, 198)">
          <rect x="0" y="0" width="92" height="196" fill="#132433" stroke="#375770" stroke-width="2"/>
          <polygon points="0,0 -30,18 -30,184 0,196" fill="#1b3145" stroke="#476c88" stroke-width="1.5"/>
          <rect x="12" y="128" width="66" height="32" fill="#0d1a26" stroke="#537590" stroke-width="1.2"/>
          <line x1="34" y1="144" x2="56" y2="144" stroke="#c5a264" stroke-width="2"/>
        </g>
        <!-- Swaying emergency cage lamp -->
        <g class="ship-lamp-sway">
          <line x1="480" y1="0" x2="480" y2="74" stroke="#456075" stroke-width="2.5"/>
          <ellipse cx="480" cy="84" rx="14" ry="18" fill="${isHollow ? "#a8bccb" : "#f4d084"}" opacity="0.9"/>
          <ellipse cx="480" cy="84" rx="28" ry="28" fill="${isHollow ? "#a8bccb" : "#f4d084"}" opacity="0.22"/>
        </g>
        <rect width="960" height="540" fill="url(#ship2-lamp)"/>
        <!-- Rising flooded corridor water -->
        <rect x="0" y="382" width="960" height="158" fill="url(#ship2-water)"/>
        <g class="ship-water-ripples" stroke="#6d9bb8" stroke-opacity="0.25" fill="none">
          <path d="M40,408 Q180,400 320,408 T620,408 T920,408" stroke-width="1.5"/>
          <path d="M90,446 Q250,438 410,446 T740,446 T960,446" stroke-width="1.2"/>
          <path d="M10,486 Q210,478 400,486 T790,486" stroke-width="1"/>
        </g>
      </svg>
    `;
  }

  if (gateId === "ship-3") {
    return `
      <svg class="ship-scene-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ship3-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#050c14"/>
            <stop offset="56%" stop-color="#0d1e2e"/>
            <stop offset="100%" stop-color="#07121d"/>
          </linearGradient>
          <linearGradient id="ship3-beam" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="#e8d4a2" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#e8d4a2" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#ship3-sky)"/>
        <!-- Storm clouds -->
        <ellipse cx="220" cy="90" rx="260" ry="64" fill="#13273a" opacity="0.55"/>
        <ellipse cx="720" cy="110" rx="290" ry="72" fill="#102233" opacity="0.5"/>
        <!-- Foghorn light sweep -->
        <polygon class="ship-beam-sweep" points="92,120 960,26 960,210" fill="url(#ship3-beam)"/>
        <!-- Dark ocean swell -->
        <path class="ship-swell-back" d="M0,318 Q160,298 320,320 T640,316 T960,322 L960,540 L0,540 Z" fill="#081521"/>
        <path class="ship-swell-front" d="M0,356 Q190,334 380,358 T760,352 T960,360 L960,540 L0,540 Z" fill="#050e17"/>
        <!-- Distant first lifeboat lantern bobbing safely on the horizon -->
        <g class="ship-distant-lantern">
          <circle cx="786" cy="316" r="14" fill="#f0c46c" opacity="0.16"/>
          <circle cx="786" cy="316" r="3.5" fill="#fae2a8" opacity="0.92"/>
          <path d="M770,323 Q786,329 802,323" stroke="#2c4459" stroke-width="3" fill="none"/>
        </g>
        <!-- Towering port davit arm & ropes -->
        <path d="M180,540 L218,124 Q224,78 272,72 L352,72" fill="none" stroke="#22394d" stroke-width="18" stroke-linecap="round"/>
        <path d="M188,540 L224,130 Q229,88 272,82 L348,82" fill="none" stroke="#395770" stroke-width="3" stroke-linecap="round"/>
        <g class="ship-rope-sway">
          <line x1="336" y1="82" x2="352" y2="430" stroke="#7d8f9c" stroke-width="2.5"/>
          <line x1="348" y1="82" x2="366" y2="430" stroke="#647887" stroke-width="2"/>
        </g>
        <!-- Brass whistle snagged on davit cleat -->
        <g transform="translate(274, 266)">
          <path d="M0,0 C12,18 6,34 18,46" fill="none" stroke="#a68d5e" stroke-width="2.2"/>
          <rect x="14" y="42" width="18" height="8" rx="4" fill="#d2ad68"/>
        </g>
        <!-- Iced iron deck railing -->
        <g stroke="#2c465c" stroke-width="5">
          <line x1="0" y1="362" x2="960" y2="334"/>
          <line x1="0" y1="418" x2="960" y2="390"/>
          <line x1="120" y1="358" x2="120" y2="540"/>
          <line x1="420" y1="350" x2="420" y2="540"/>
          <line x1="680" y1="342" x2="680" y2="540"/>
        </g>
        <!-- Signal cloth tied to stanchion -->
        <path d="M680,348 Q708,342 722,358 Q704,368 680,362 Z" fill="#b84a42" opacity="0.88"/>
        <!-- Wet deck foreground -->
        <polygon points="0,474 960,442 960,540 0,540" fill="#091520"/>
      </svg>
    `;
  }

  // Default: ship-1 (The Tilting Deck)
  return `
    <svg class="ship-scene-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ship1-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#050d17"/>
          <stop offset="52%" stop-color="#0e2234"/>
          <stop offset="100%" stop-color="#07131f"/>
        </linearGradient>
        <radialGradient id="ship1-lantern" cx="76%" cy="28%" r="44%">
          <stop offset="0%" stop-color="${isHollow ? "#95aec2" : "#e8bd72"}" stop-opacity="${isFaded ? "0.18" : "0.32"}"/>
          <stop offset="100%" stop-color="#07131f" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#ship1-sky)"/>
      <!-- Rolling horizon waves -->
      <path class="ship-swell-back" d="M0,254 Q180,236 360,256 T720,248 T960,258 L960,410 L0,410 Z" fill="#091826"/>
      <!-- Tilting deck bulkhead wall -->
      <g class="ship-hull-tilt">
        <polygon points="60,82 890,118 890,418 60,382" fill="#102232" stroke="#29465e" stroke-width="2"/>
        <!-- Cabin 417 heavy steel door (left) -->
        <rect x="132" y="138" width="164" height="248" rx="4" fill="#0b1825" stroke="#365772" stroke-width="2.5"/>
        <rect x="150" y="158" width="128" height="92" fill="#0d1d2b" stroke="#243e54" stroke-width="1.5"/>
        <!-- Brass Lockplate beside door -->
        <rect x="260" y="274" width="22" height="54" rx="3" fill="#9c7e47" stroke="#dfc185" stroke-width="1.2"/>
        <circle cx="271" cy="287" r="4" fill="#2c2212"/>
        <circle cx="271" cy="301" r="4" fill="#2c2212"/>
        <circle cx="271" cy="315" r="4" fill="#2c2212"/>
        <!-- Cracked Porthole & Intercom (center) -->
        <circle cx="498" cy="186" r="56" fill="#061019" stroke="#536e82" stroke-width="9"/>
        <circle cx="498" cy="186" r="46" fill="#081724" stroke="#2c485e" stroke-width="2"/>
        <path d="M468,162 L512,194 L532,178" fill="none" stroke="#8cb3cc" stroke-width="1.4" opacity="0.65"/>
        <!-- Blinking amber intercom light -->
        <rect x="478" y="252" width="40" height="22" rx="3" fill="#182a3a" stroke="#3e5b73" stroke-width="1.2"/>
        <circle class="ship-intercom-led" cx="508" cy="263" r="3.2" fill="#e8a44a"/>
        <!-- Deck lamp & sodden boarding stub (right) -->
        <circle cx="732" cy="156" r="14" fill="${isHollow ? "#9bb0c2" : "#f2cb80"}" opacity="0.88"/>
        <g transform="translate(716, 294) rotate(7)">
          <rect x="0" y="0" width="44" height="58" rx="2" fill="#d8cfb8" opacity="0.82"/>
          <line x1="8" y1="14" x2="36" y2="14" stroke="#475b6d" stroke-width="2"/>
          <line x1="8" y1="26" x2="30" y2="26" stroke="#475b6d" stroke-width="1.5"/>
          <line x1="8" y1="38" x2="34" y2="38" stroke="#475b6d" stroke-width="1.5"/>
        </g>
        <!-- Wet deck planks & grate -->
        <polygon points="0,378 960,418 960,540 0,540" fill="#091521"/>
        <line x1="0" y1="428" x2="960" y2="466" stroke="#182d40" stroke-width="1.5"/>
        <line x1="0" y1="476" x2="960" y2="512" stroke="#142637" stroke-width="1.5"/>
        <!-- Stopped Brass Compass on wet grate -->
        <g transform="translate(355, 410)">
          <ellipse cx="0" cy="4" rx="34" ry="18" fill="#e8bd72" opacity="0.14"/>
          <circle cx="0" cy="0" r="20" fill="#8f723f" stroke="#ebd098" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="14" fill="#0d1b28" stroke="#a68952" stroke-width="1"/>
          <line x1="0" y1="-9" x2="0" y2="10" stroke="#e05a4d" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="2.6" fill="#ebd098"/>
        </g>
      </g>
      <rect width="960" height="540" fill="url(#ship1-lantern)"/>
    </svg>
  `;
}

/**
 * Renders a bespoke close-up SVG illustration for each Ship artifact.
 * Reflects interactive action state (e.g. opened compass lid, pried locker drawer, playing tape).
 */
function buildCloseupArtworkSvg(kind, completedActionIds = new Set()) {
  switch (kind) {
    case "lockplate": {
      const revealed = completedActionIds.has("trace-dials");
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <rect x="42" y="16" width="136" height="118" rx="8" fill="#3a2f1d" stroke="#c5a264" stroke-width="2"/>
          <rect x="52" y="26" width="116" height="98" rx="4" fill="#231c12" stroke="#7d653a" stroke-width="1.2"/>
          <g fill="#e6dec8" font-family="Cinzel, serif" font-size="22" text-anchor="middle">
            <rect x="64" y="46" width="26" height="52" rx="3" fill="#13181f" stroke="#a68952"/>
            <text x="77" y="80">4</text>
            <rect x="97" y="46" width="26" height="52" rx="3" fill="#13181f" stroke="#a68952"/>
            <text x="110" y="80">1</text>
            <rect x="130" y="46" width="26" height="52" rx="3" fill="#13181f" stroke="#a68952"/>
            <text x="143" y="80">7</text>
          </g>
          ${revealed
            ? `<g transform="translate(132, 8) rotate(12)">
                 <rect x="0" y="0" width="54" height="32" rx="2" fill="#e5dcc3" stroke="#9e8e6e"/>
                 <line x1="8" y1="11" x2="44" y2="11" stroke="#3c3528" stroke-width="1.4"/>
                 <line x1="8" y1="20" x2="36" y2="20" stroke="#3c3528" stroke-width="1.4"/>
               </g>`
            : `<polygon points="154,18 176,18 172,30" fill="#d9ceb4" opacity="0.65"/>`}
        </svg>
      `;
    }
    case "porthole": {
      const played = completedActionIds.has("play-radio-tape");
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <circle cx="84" cy="75" r="54" fill="#091826" stroke="#5c7990" stroke-width="8"/>
          <circle cx="84" cy="75" r="44" fill="#0d2234" stroke="#2c485e" stroke-width="1.5"/>
          <path d="M56,56 L92,82 L114,68" fill="none" stroke="#99bfd6" stroke-width="1.5" opacity="0.75"/>
          <rect x="144" y="44" width="60" height="62" rx="4" fill="#152534" stroke="#4c6b82" stroke-width="1.5"/>
          <circle cx="162" cy="68" r="9" fill="#09131d" stroke="#c5a264" stroke-width="1.5"/>
          <circle cx="186" cy="68" r="9" fill="#09131d" stroke="#c5a264" stroke-width="1.5"/>
          <circle cx="192" cy="92" r="3.5" fill="${played ? "#79c79b" : "#e8a44a"}"/>
          ${played
            ? `<path d="M150,92 L156,86 L162,96 L168,84 L174,94 L180,88" fill="none" stroke="#e8c27a" stroke-width="1.6"/>`
            : `<line x1="152" y1="92" x2="180" y2="92" stroke="#537289" stroke-width="1.4"/>`}
        </svg>
      `;
    }
    case "manifest": {
      const backlit = completedActionIds.has("hold-to-lamp");
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          ${backlit ? `<ellipse cx="110" cy="75" rx="92" ry="62" fill="#e8bd72" opacity="0.16"/>` : ""}
          <g transform="translate(46, 14) rotate(-2)">
            <rect x="0" y="0" width="128" height="122" rx="3" fill="${backlit ? "#e8dec2" : "#cfc5ab"}" stroke="#8c7f62" stroke-width="1.5"/>
            <text x="14" y="26" fill="#2c3a47" font-family="Cinzel, serif" font-size="11" letter-spacing="1.2">CABIN 417</text>
            <line x1="14" y1="34" x2="114" y2="34" stroke="#5b6d7d" stroke-width="1"/>
            <line x1="14" y1="52" x2="96" y2="52" stroke="#364a5c" stroke-width="2"/>
            ${backlit
              ? `<text x="14" y="76" fill="#7a2c24" font-family="monospace" font-size="9">OCCUPANTS: 2 · 02:02</text>
                 <line x1="14" y1="94" x2="90" y2="94" stroke="#7a2c24" stroke-width="1.6" stroke-dasharray="4 2"/>`
              : `<ellipse cx="64" cy="84" rx="36" ry="18" fill="#3a6180" opacity="0.22"/>`}
          </g>
        </svg>
      `;
    }
    case "compass": {
      const opened = completedActionIds.has("tap-compass");
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <circle cx="110" cy="76" r="52" fill="#3b2f1c" stroke="#c5a264" stroke-width="4"/>
          <circle cx="110" cy="76" r="42" fill="#0c1926" stroke="#8c7140" stroke-width="1.4"/>
          <text x="110" y="48" fill="#9fb5c7" font-size="10" text-anchor="middle" font-family="Cinzel, serif">N</text>
          <text x="110" y="112" fill="#c5a264" font-size="10" text-anchor="middle" font-family="Cinzel, serif">417</text>
          <polygon points="110,96 105,74 115,74" fill="#c95548"/>
          <polygon points="110,56 106,74 114,74" fill="#c9d6e0" opacity="0.7"/>
          <circle cx="110" cy="75" r="4" fill="#dec086"/>
          ${opened ? `<text x="176" y="42" fill="#e6dec8" font-family="Cinzel, serif" font-size="14" opacity="0.8">D.</text>` : ""}
        </svg>
      `;
    }
    case "jacket": {
      const unfolded = completedActionIds.has("unfold-paper-boat");
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <path d="M58,28 C82,16 138,16 162,28 L178,128 L42,128 Z" fill="#c89a34" stroke="#856318" stroke-width="2"/>
          <path d="M88,24 L110,48 L132,24" fill="#0d1b28" stroke="#856318" stroke-width="1.5"/>
          <rect x="98" y="34" width="24" height="16" rx="2" fill="#e6dec8"/>
          <text x="110" y="46" fill="#231c12" font-family="Cinzel, serif" font-size="11" text-anchor="middle">D.</text>
          ${unfolded
            ? `<polygon points="146,84 198,84 186,106 158,106" fill="#ebe2ca" stroke="#8e8268" stroke-width="1.2"/>
               <polygon points="160,84 172,62 184,84" fill="#dfd4b8" stroke="#8e8268" stroke-width="1.2"/>`
            : `<circle cx="144" cy="96" r="8" fill="#7aa6b8" opacity="0.85"/>`}
        </svg>
      `;
    }
    case "locker": {
      const pried = completedActionIds.has("pry-locker-drawer");
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <rect x="28" y="20" width="164" height="110" rx="4" fill="#132434" stroke="#476882" stroke-width="2"/>
          <rect x="44" y="${pried ? "56" : "74"}" width="132" height="58" rx="2" fill="#0c1722" stroke="#6285a0" stroke-width="1.5"/>
          ${pried
            ? `<g transform="translate(66, 30) rotate(-4)">
                 <rect x="0" y="0" width="84" height="68" fill="#dfd7c2" stroke="#8a7f66" stroke-width="1.5"/>
                 <rect x="7" y="7" width="70" height="44" fill="#283d4f"/>
                 <circle cx="28" cy="24" r="6" fill="#d9a938"/>
                 <polygon points="48,8 77,8 77,51 54,32" fill="#dfd7c2"/>
               </g>`
            : `<line x1="92" y1="102" x2="128" y2="102" stroke="#c5a264" stroke-width="3" stroke-linecap="round"/>`}
        </svg>
      `;
    }
    case "whistle":
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <path d="M36,36 C74,26 84,88 122,74" fill="none" stroke="#9e875c" stroke-width="4" stroke-linecap="round"/>
          <rect x="116" y="58" width="64" height="28" rx="12" fill="#b8944f" stroke="#e6cb90" stroke-width="2"/>
          <text x="148" y="76" fill="#22190c" font-family="Cinzel, serif" font-size="10" text-anchor="middle" letter-spacing="1.4">MARA</text>
        </svg>
      `;
    default:
      return `
        <svg class="closeup-svg" viewBox="0 0 220 150" aria-hidden="true">
          <rect x="34" y="34" width="152" height="82" rx="4" fill="#142636" stroke="#4f728c" stroke-width="2"/>
          <line x1="54" y1="64" x2="166" y2="64" stroke="#8db6cf" stroke-width="2.5"/>
          <line x1="54" y1="88" x2="146" y2="88" stroke="#b85a50" stroke-width="2.5" stroke-dasharray="6 4"/>
        </svg>
      `;
  }
}

/**
 * Renders the interactive Ship Environment Stage with positioned hotspots and
 * an inline Close-Up Artifact Inspector when an object is selected.
 */
export function createShipEnvironmentStage({
  room,
  inspectedDetail,
  memories,
  onInspectObject,
  onCloseInspection,
  onPerformObjectAction
}) {
  const wrapper = document.createElement("section");
  wrapper.className = [
    "ship-stage-shell",
    room.memoryAltered ? "is-memory-altered" : ""
  ].filter(Boolean).join(" ");
  wrapper.dataset.explorationPanel = "true";
  wrapper.dataset.roomMood = room.visualMood ?? "normal";
  wrapper.setAttribute("aria-label", `Explore ${room.name}`);

  // Top atmospheric header strip
  const headerBar = document.createElement("div");
  headerBar.className = "ship-stage-header";

  const titleGroup = document.createElement("div");
  titleGroup.className = "flex flex-wrap items-center gap-2";

  const roomHeading = document.createElement("h2");
  roomHeading.className = "font-display text-xs sm:text-sm uppercase tracking-[0.2em]";
  roomHeading.textContent = room.name;
  titleGroup.append(roomHeading);

  if (room.memoryAltered) {
    const envBadge = document.createElement("span");
    envBadge.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    envBadge.dataset.environmentShifted = "true";
    envBadge.textContent = "Memory altered";
    titleGroup.append(envBadge);
  }

  const inspectedCount = room.objects.filter(obj => obj.inspected).length;
  const counter = document.createElement("span");
  counter.className = "text-xs opacity-70 tabular-nums";
  counter.textContent = `${inspectedCount} / ${room.objects.length} examined`;

  headerBar.append(titleGroup, counter);
  wrapper.append(headerBar);

  // Layered viewport stage
  const viewport = document.createElement("div");
  viewport.className = "ship-stage-viewport";
  viewport.dataset.shipRoom = room.gateId;
  viewport.dataset.roomMood = room.visualMood ?? "normal";

  // 1. Illustrated SVG environment layer
  const artLayer = document.createElement("div");
  artLayer.className = "ship-art-layer";
  artLayer.innerHTML = buildShipBackdropSvg(room.gateId, room.visualMood);
  viewport.append(artLayer);

  // 2. Weather & ocean mist overlay (rain streaks mute when `rain` is spent -> hollow mood)
  const weatherLayer = document.createElement("div");
  weatherLayer.className = "ship-weather-layer";
  weatherLayer.setAttribute("aria-hidden", "true");
  viewport.append(weatherLayer);

  // 3. Vignette & lantern light gradient
  const vignetteLayer = document.createElement("div");
  vignetteLayer.className = "ship-vignette-layer";
  vignetteLayer.setAttribute("aria-hidden", "true");
  viewport.append(vignetteLayer);

  // 4. Interactive Hotspot Pins positioned directly over the scene
  const hotspotLayer = document.createElement("div");
  hotspotLayer.className = "ship-hotspot-layer";

  for (const obj of room.objects) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.exploreObject = obj.id;
    btn.setAttribute("aria-pressed", String(obj.selected));
    btn.setAttribute(
      "aria-label",
      `${obj.name}${obj.clueDiscovered ? " (clue recorded)" : obj.inspected ? " (examined)" : " (unexamined)"}`
    );

    const x = obj.hotspot?.x ?? 50;
    const y = obj.hotspot?.y ?? 50;
    btn.style.left = `${x}%`;
    btn.style.top = `${y}%`;

    btn.className = [
      "ship-hotspot-pin",
      obj.selected ? "is-selected" : "",
      obj.inspected ? "is-inspected" : "is-unexamined",
      obj.clueShifted ? "has-new-detail" : "",
      obj.hasPendingAction ? "has-action" : ""
    ].filter(Boolean).join(" ");

    const ring = document.createElement("span");
    ring.className = "ship-hotspot-ring";
    ring.setAttribute("aria-hidden", "true");

    const core = document.createElement("span");
    core.className = "ship-hotspot-core";
    core.setAttribute("aria-hidden", "true");

    const tag = document.createElement("span");
    tag.className = "ship-hotspot-label";
    tag.textContent = obj.hotspot?.label ?? obj.name;

    if (obj.clueShifted) {
      const pip = document.createElement("span");
      pip.className = "ship-hotspot-status";
      pip.textContent = " · New detail";
      tag.append(pip);
    } else if (obj.clueDiscovered) {
      const pip = document.createElement("span");
      pip.className = "ship-hotspot-status";
      pip.textContent = " · Clue";
      tag.append(pip);
    }

    btn.append(ring, core, tag);

    btn.addEventListener("click", () => {
      if (obj.selected && onCloseInspection) {
        onCloseInspection();
      } else if (onInspectObject) {
        onInspectObject(obj.id);
      }
    });

    hotspotLayer.append(btn);
  }
  viewport.append(hotspotLayer);

  // 5. Atmospheric caption bar anchored cleanly at the bottom of the viewport
  if (room.atmosphere) {
    const caption = document.createElement("p");
    caption.className = "ship-stage-atmosphere font-story italic";
    caption.dataset.roomAtmosphere = "true";
    appendStoryText(caption, room.atmosphere, memories);
    viewport.append(caption);
  }

  wrapper.append(viewport);

  // Quick-select tactile strip below viewport for effortless mobile / keyboard access
  const strip = document.createElement("div");
  strip.className = "ship-object-strip";
  strip.setAttribute("role", "list");
  strip.setAttribute("aria-label", "Objects in this area");

  for (const obj of room.objects) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.dataset.exploreObjectChip = obj.id;
    chip.setAttribute("aria-pressed", String(obj.selected));
    chip.className = [
      "ship-object-chip",
      obj.selected ? "is-selected" : "",
      obj.inspected ? "is-inspected" : ""
    ].filter(Boolean).join(" ");

    const nameSpan = document.createElement("span");
    nameSpan.textContent = obj.name;
    chip.append(nameSpan);

    if (obj.clueShifted) {
      const dot = document.createElement("span");
      dot.className = "ship-chip-badge is-accent";
      dot.textContent = "Updated";
      chip.append(dot);
    } else if (obj.clueDiscovered) {
      const dot = document.createElement("span");
      dot.className = "ship-chip-badge is-accent";
      dot.textContent = "Clue";
      chip.append(dot);
    } else if (obj.fragmentDiscovered) {
      const dot = document.createElement("span");
      dot.className = "ship-chip-badge is-accent";
      dot.textContent = "Echo";
      chip.append(dot);
    } else if (obj.inspected) {
      const dot = document.createElement("span");
      dot.className = "ship-chip-badge";
      dot.textContent = "Seen";
      chip.append(dot);
    }

    chip.addEventListener("click", () => {
      if (obj.selected && onCloseInspection) {
        onCloseInspection();
      } else if (onInspectObject) {
        onInspectObject(obj.id);
      }
    });

    strip.append(chip);
  }
  wrapper.append(strip);

  // Close-Up Inspection Drawer when an object is selected
  if (inspectedDetail) {
    wrapper.append(
      createShipCloseupCard({
        detail: inspectedDetail,
        memories,
        onCloseInspection,
        onPerformObjectAction
      })
    );
  }

  return wrapper;
}

function createShipCloseupCard({
  detail,
  memories,
  onCloseInspection,
  onPerformObjectAction
}) {
  const card = document.createElement("article");
  card.className = "ship-closeup-card panel-reveal";
  card.dataset.exploreDetail = detail.id;
  card.setAttribute("aria-live", "polite");

  const completedIds = new Set(
    (detail.actions ?? []).filter(a => a.completed).map(a => a.id)
  );

  // Left visual artifact frame + Right narrative & interactive controls
  const grid = document.createElement("div");
  grid.className = "ship-closeup-grid";

  const visualFrame = document.createElement("div");
  visualFrame.className = "ship-closeup-visual";
  visualFrame.innerHTML = buildCloseupArtworkSvg(detail.closeup?.kind ?? "signpost", completedIds);

  if (detail.closeup?.subtitle) {
    const sub = document.createElement("span");
    sub.className = "ship-closeup-subtitle";
    sub.textContent = detail.closeup.subtitle;
    visualFrame.append(sub);
  }

  const content = document.createElement("div");
  content.className = "ship-closeup-content space-y-3";

  // Header row
  const header = document.createElement("div");
  header.className = "flex items-start justify-between gap-3";

  const titleWrap = document.createElement("div");
  titleWrap.className = "flex flex-wrap items-center gap-2";

  const title = document.createElement("h3");
  title.className = "font-display text-sm sm:text-base tracking-wider uppercase";
  title.textContent = detail.name;
  titleWrap.append(title);

  if (detail.clueShifted && detail.clueShiftLabel) {
    const tag = document.createElement("span");
    tag.className = "ship-closeup-tag is-clue-shift";
    tag.dataset.clueShifted = "true";
    tag.textContent = detail.clueShiftLabel;
    titleWrap.append(tag);
  } else if (detail.memoryAltered) {
    const tag = document.createElement("span");
    tag.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    tag.textContent = "Memory shifted";
    titleWrap.append(tag);
  }

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.dataset.closeInspection = "true";
  closeBtn.className = "ship-closeup-close";
  closeBtn.setAttribute("aria-label", `Close ${detail.name} close-up`);
  closeBtn.textContent = "Step back";
  if (onCloseInspection) {
    closeBtn.addEventListener("click", onCloseInspection);
  }

  header.append(titleWrap, closeBtn);
  content.append(header);

  const desc = document.createElement("p");
  desc.className = "font-story text-lg leading-relaxed";
  appendStoryText(desc, detail.description, memories);
  content.append(desc);

  if (detail.hiddenInfo) {
    const hidden = document.createElement("p");
    hidden.className = "font-story italic text-base opacity-85 border-l-2 pl-3";
    hidden.style.borderColor = "var(--accent)";
    appendStoryText(hidden, detail.hiddenInfo, memories);
    content.append(hidden);
  }

  // Interactive Close-Up Actions (e.g. pry drawer, play tape, trace dials)
  if (Array.isArray(detail.actions) && detail.actions.length > 0) {
    const actionWrap = document.createElement("div");
    actionWrap.className = "space-y-2.5 pt-1";

    for (const action of detail.actions) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.objectAction = action.id;
      btn.dataset.objectActionCompleted = String(action.completed);
      btn.className = [
        "ship-action-btn",
        action.completed ? "is-completed" : ""
      ].filter(Boolean).join(" ");
      btn.textContent = action.completed ? action.doneLabel : action.label;

      if (onPerformObjectAction) {
        btn.addEventListener("click", () => onPerformObjectAction(detail.id, action.id));
      }
      actionWrap.append(btn);

      if (action.completed) {
        const resultBox = document.createElement("div");
        resultBox.className = "ship-action-result panel-reveal space-y-2";
        resultBox.dataset.actionResult = action.id;

        if (action.resultText) {
          const resText = document.createElement("p");
          resText.className = "font-story text-base leading-relaxed";
          appendStoryText(resText, action.resultText, memories);
          resultBox.append(resText);
        }

        if (action.photoCaption) {
          const photo = document.createElement("p");
          photo.className = "ship-photo-caption text-xs uppercase tracking-wider";
          photo.textContent = action.photoCaption;
          resultBox.append(photo);
        }

        if (action.handwritingNote) {
          const slip = document.createElement("blockquote");
          slip.className = "ship-handwritten-slip font-note";
          appendStoryText(slip, action.handwritingNote, memories);
          resultBox.append(slip);
        }

        if (action.contradiction) {
          const contra = document.createElement("p");
          contra.className = "ship-contradiction-note font-story italic text-sm";
          appendStoryText(contra, action.contradiction, memories);
          resultBox.append(contra);
        }

        actionWrap.append(resultBox);
      }
    }

    content.append(actionWrap);
  }

  // Discovered clue stamp
  if (detail.clue) {
    const clueBox = document.createElement("div");
    clueBox.className = "explore-clue-box rounded border px-3 py-2 space-y-1";
    clueBox.dataset.discoveredClue = detail.clue.id;

    const clueLabel = document.createElement("div");
    clueLabel.className = "text-[11px] uppercase tracking-wider";
    clueLabel.style.color = "var(--accent)";
    clueLabel.textContent = `Logged in Notebook · ${detail.clue.title}`;

    const clueSummary = document.createElement("p");
    clueSummary.className = "text-sm opacity-90 leading-snug";
    appendStoryText(clueSummary, detail.clue.summary, memories);

    clueBox.append(clueLabel, clueSummary);
    content.append(clueBox);
  }

  // Cross-location notes
  if (Array.isArray(detail.crossLocationNotes) && detail.crossLocationNotes.length > 0) {
    for (const crossText of detail.crossLocationNotes) {
      const crossBox = document.createElement("div");
      crossBox.className = "cross-location-box rounded border px-3 py-2 space-y-1";
      crossBox.dataset.crossLocationNote = "true";

      const crossLabel = document.createElement("div");
      crossLabel.className = "text-[11px] uppercase tracking-wider";
      crossLabel.style.color = "var(--accent)";
      crossLabel.textContent = "Echo from another door";

      const crossBody = document.createElement("p");
      crossBody.className = "font-story italic text-sm opacity-90 leading-relaxed";
      appendStoryText(crossBody, crossText, memories);

      crossBox.append(crossLabel, crossBody);
      content.append(crossBox);
    }
  }

  // Memory fragment card
  if (detail.fragment) {
    const frag = detail.fragment;
    const fragBox = document.createElement("div");
    fragBox.className = "fragment-card rounded border px-3.5 py-2.5 space-y-1.5";
    fragBox.dataset.memoryFragment = frag.id;

    const fragTop = document.createElement("div");
    fragTop.className = "flex flex-wrap items-center justify-between gap-2 text-xs";

    const fragTitle = document.createElement("span");
    fragTitle.className = "font-display tracking-wide uppercase";
    fragTitle.style.color = "var(--accent)";
    fragTitle.textContent = `${frag.icon} ${frag.title}`;

    const fragStatus = document.createElement("span");
    fragStatus.className = "text-[10px] uppercase tracking-wider opacity-75";
    if (frag.memoryAltered) {
      fragStatus.textContent = "Memory shifted";
    } else if (frag.clarified) {
      fragStatus.textContent = "Clarified";
    } else if (frag.totalClues > 0) {
      fragStatus.textContent = `Fragmented (${frag.foundClues}/${frag.totalClues} clues)`;
    } else {
      fragStatus.textContent = frag.sourceLabel;
    }

    fragTop.append(fragTitle, fragStatus);

    const fragBody = document.createElement("p");
    fragBody.className = "font-story text-base leading-relaxed opacity-95";
    appendStoryText(fragBody, frag.text, memories);

    fragBox.append(fragTop, fragBody);
    content.append(fragBox);
  }

  grid.append(visualFrame, content);
  card.append(grid);
  return card;
}
