import { appendStoryText } from "../effects/storyForgets.js";

/**
 * Returns a crisp 14x14 monochrome SVG glyph for each Ship hotspot so players
 * can recognize objects directly inside the illustrated scene.
 */
function buildHotspotGlyphSvg(objectId) {
  switch (objectId) {
    case "ship-brass-plate":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5,7 V5 a2.5,2.5 0 0 1 5,0 V7" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
    case "ship-porthole":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5,6.5 L9,9 L11,7.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
    case "ship-manifest":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4,2.5 H10 L12.5,5 V13.5 H4 Z" fill="none" stroke="currentColor" stroke-width="1.3"/><line x1="6" y1="7.5" x2="10.5" y2="7.5" stroke="currentColor" stroke-width="1.2"/><line x1="6" y1="10.2" x2="9.5" y2="10.2" stroke="currentColor" stroke-width="1.2"/></svg>`;
    case "ship-compass":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><polygon points="8,4.2 9.4,8 8,11.8 6.6,8" fill="currentColor"/></svg>`;
    case "ship-yellow-jacket":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5,3.5 L8,5.2 L11,3.5 L13,6 L11.5,7.5 L11.5,13 H4.5 V7.5 L3,6 Z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
    case "ship-signpost":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5,5 H11 L13.5,7.2 L11,9.5 H2.5 Z" fill="none" stroke="currentColor" stroke-width="1.3"/><line x1="8" y1="9.5" x2="8" y2="14" stroke="currentColor" stroke-width="1.3"/></svg>`;
    case "ship-bunk-locker":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="9" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><line x1="3.5" y1="9" x2="12.5" y2="9" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="11.2" r="0.8" fill="currentColor"/></svg>`;
    case "ship-lanyard":
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="9.5" r="3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8.5,8 H13 V10.8 H8.8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
    default:
      return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
  }
}

/**
 * Renders the layered illustrated SVG environment for each of the Ship's three rooms.
 * Static authored SVG markup (never interpolates user input).
 */
function buildShipBackdropSvg(gateId, visualMood = "normal") {
  const isHollow = visualMood === "hollow";
  const isFaded = visualMood === "faded";

  if (gateId === "ship-2") {
    return `
      <svg class="ship-scene-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ship2-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#07111b"/>
            <stop offset="58%" stop-color="#112436"/>
            <stop offset="100%" stop-color="#050c14"/>
          </linearGradient>
          <radialGradient id="ship2-lamp" cx="50%" cy="17%" r="58%">
            <stop offset="0%" stop-color="${isHollow ? "#9fb3c4" : "#f5ce7d"}" stop-opacity="${isFaded ? "0.2" : "0.36"}"/>
            <stop offset="45%" stop-color="#3a6b8c" stop-opacity="0.11"/>
            <stop offset="100%" stop-color="#060f18" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="ship2-cone" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stop-color="${isHollow ? "#a8bccb" : "#f4cf84"}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#f4cf84" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="ship2-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#153247" stop-opacity="0.92"/>
            <stop offset="45%" stop-color="#0c1f2e" stop-opacity="0.96"/>
            <stop offset="100%" stop-color="#040b12" stop-opacity="1"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#ship2-wall)"/>
        <!-- Corridor perspective bulkheads & riveted steel ribs -->
        <polygon points="0,0 282,112 282,388 0,540" fill="#0d1d2d" stroke="#264159" stroke-width="2"/>
        <polygon points="960,0 678,112 678,388 960,540" fill="#0b1a29" stroke="#264159" stroke-width="2"/>
        <rect x="282" y="112" width="396" height="276" fill="#08131f" stroke="#28455d" stroke-width="2"/>
        <!-- Perspective steel ribs -->
        <line x1="72" y1="28" x2="72" y2="500" stroke="#182e42" stroke-width="4"/>
        <line x1="186" y1="74" x2="186" y2="438" stroke="#182e42" stroke-width="3"/>
        <line x1="888" y1="28" x2="888" y2="500" stroke="#182e42" stroke-width="4"/>
        <line x1="774" y1="74" x2="774" y2="438" stroke="#182e42" stroke-width="3"/>
        <!-- Overhead steam pipes & valves -->
        <line x1="0" y1="48" x2="960" y2="48" stroke="#1f374d" stroke-width="8"/>
        <line x1="0" y1="50" x2="960" y2="50" stroke="#365773" stroke-width="1.5" opacity="0.6"/>
        <line x1="110" y1="78" x2="850" y2="78" stroke="#172c3e" stroke-width="5"/>
        <!-- Cabin 417 open bunk alcove (left) -->
        <polygon points="82,154 252,186 252,390 82,452" fill="#07111b" stroke="#355874" stroke-width="2.2"/>
        <polygon points="94,166 242,194 242,384 94,438" fill="#0a1724"/>
        <!-- Wooden bunk frame & dry blanket -->
        <polygon points="104,314 238,318 238,342 104,344" fill="#2b3d4e" stroke="#47637a" stroke-width="1.4"/>
        <polygon points="108,300 232,306 232,318 108,314" fill="#3a4c5c"/>
        <!-- Small yellow rain jacket with hood & buttons -->
        <g transform="translate(154, 276)">
          <path d="M18,12 C28,4 48,4 58,12 L68,48 L56,52 L52,32 L50,58 L24,58 L22,32 L10,50 Z" fill="${isFaded ? "#9a8b56" : "#dfa934"}" stroke="#876114" stroke-width="1.6"/>
          <path d="M30,10 Q38,2 46,10 Q38,18 30,10 Z" fill="${isFaded ? "#877a4b" : "#c79428"}" stroke="#7a5710" stroke-width="1.2"/>
          <line x1="38" y1="16" x2="38" y2="56" stroke="#7d5a12" stroke-width="1.4"/>
          <circle cx="38" cy="26" r="1.4" fill="#362709"/>
          <circle cx="38" cy="37" r="1.4" fill="#362709"/>
          <circle cx="38" cy="48" r="1.4" fill="#362709"/>
        </g>
        <!-- Riveted bulkhead signpost (center) -->
        <g transform="translate(416, 152) rotate(-2.2)">
          <rect x="0" y="0" width="182" height="66" rx="3" fill="#182d3f" stroke="#5b7f9a" stroke-width="1.8"/>
          <rect x="5" y="5" width="172" height="56" rx="2" fill="none" stroke="#2c4960" stroke-width="1"/>
          <text x="20" y="27" fill="#c7dfee" font-family="Cinzel, serif" font-size="13" letter-spacing="1.6">PORT STAIRS ↑</text>
          <text x="20" y="49" fill="#8b9fad" font-family="Cinzel, serif" font-size="11" letter-spacing="1.2" opacity="0.72">STARBOARD ↓</text>
          <line x1="16" y1="45" x2="152" y2="45" stroke="#c45047" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="10" cy="10" r="2.2" fill="#88a6bc"/>
          <circle cx="172" cy="10" r="2.2" fill="#88a6bc"/>
          <circle cx="10" cy="56" r="2.2" fill="#88a6bc"/>
          <circle cx="172" cy="56" r="2.2" fill="#88a6bc"/>
        </g>
        <!-- Port stairwell ascending in center-back -->
        <rect x="330" y="242" width="124" height="148" fill="#050b12" stroke="#395c78" stroke-width="1.8"/>
        <line x1="340" y1="364" x2="444" y2="364" stroke="#2a4860" stroke-width="3.5"/>
        <line x1="344" y1="342" x2="440" y2="342" stroke="#233d52" stroke-width="3"/>
        <line x1="348" y1="320" x2="436" y2="320" stroke="#1c3244" stroke-width="2.5"/>
        <line x1="352" y1="298" x2="432" y2="298" stroke="#162837" stroke-width="2"/>
        <!-- Open steel bunk locker (right) with jammed half-open drawer -->
        <g transform="translate(702, 190)">
          <rect x="0" y="0" width="96" height="206" fill="#132535" stroke="#416582" stroke-width="2"/>
          <polygon points="0,0 -34,18 -34,192 0,206" fill="#1c3449" stroke="#537996" stroke-width="1.6"/>
          <!-- Louver vents -->
          <line x1="-26" y1="36" x2="-8" y2="28" stroke="#0d1b28" stroke-width="2.2"/>
          <line x1="-26" y1="46" x2="-8" y2="38" stroke="#0d1b28" stroke-width="2.2"/>
          <line x1="-26" y1="56" x2="-8" y2="48" stroke="#0d1b28" stroke-width="2.2"/>
          <!-- Jammed inner drawer pulled slightly askew -->
          <polygon points="10,126 84,126 78,162 4,162" fill="#0d1b28" stroke="#6289a6" stroke-width="1.4"/>
          <line x1="32" y1="145" x2="54" y2="145" stroke="#d4b16e" stroke-width="2.4" stroke-linecap="round"/>
          <!-- Corner of paper peeking from drawer -->
          <polygon points="54,124 72,118 76,126" fill="#e5dcc2" opacity="0.82"/>
        </g>
        <!-- Swaying caged emergency bulb + light cone -->
        <g class="ship-lamp-sway">
          <polygon points="480,82 280,420 680,420" fill="url(#ship2-cone)"/>
          <line x1="480" y1="0" x2="480" y2="70" stroke="#4c6b82" stroke-width="2.5"/>
          <rect x="468" y="66" width="24" height="8" rx="2" fill="#2c4457"/>
          <ellipse cx="480" cy="84" rx="13" ry="16" fill="${isHollow ? "#a8bccb" : "#f7d68c"}" opacity="0.95"/>
          <path d="M466,74 Q480,106 494,74" fill="none" stroke="#3b576d" stroke-width="1.4"/>
        </g>
        <rect width="960" height="540" fill="url(#ship2-lamp)"/>
        <!-- Rising flooded seawater & warm shimmer reflection -->
        <rect x="0" y="382" width="960" height="158" fill="url(#ship2-water)"/>
        <ellipse cx="480" cy="426" rx="150" ry="26" fill="${isHollow ? "#8ea8ba" : "#f0c472"}" opacity="0.14"/>
        <g class="ship-water-ripples" stroke="#7aa8c4" stroke-opacity="0.28" fill="none">
          <path d="M30,404 Q170,396 310,404 T610,404 T930,404" stroke-width="1.6"/>
          <path d="M80,442 Q240,434 400,442 T740,442 T960,442" stroke-width="1.3"/>
          <path d="M10,482 Q210,474 410,482 T810,482" stroke-width="1.1"/>
        </g>
      </svg>
    `;
  }

  if (gateId === "ship-3") {
    return `
      <svg class="ship-scene-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ship3-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#040b13"/>
            <stop offset="52%" stop-color="#0d2031"/>
            <stop offset="100%" stop-color="#06111c"/>
          </linearGradient>
          <linearGradient id="ship3-beam" x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0%" stop-color="#f2ddb0" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#f2ddb0" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="960" height="540" fill="url(#ship3-sky)"/>
        <!-- Storm clouds & moonlit rift -->
        <ellipse cx="230" cy="84" rx="280" ry="66" fill="#13293e" opacity="0.6"/>
        <ellipse cx="730" cy="102" rx="300" ry="74" fill="#102336" opacity="0.55"/>
        <ellipse cx="640" cy="76" rx="110" ry="22" fill="#89aec6" opacity="0.1"/>
        <!-- Sweeping foghorn beam -->
        <polygon class="ship-beam-sweep" points="86,118 960,18 960,218" fill="url(#ship3-beam)"/>
        <!-- Churning ocean swells with foam highlights -->
        <path class="ship-swell-back" d="M0,312 Q155,288 310,314 T630,308 T960,316 L960,540 L0,540 Z" fill="#081624"/>
        <path class="ship-swell-back" d="M0,312 Q155,288 310,314 T630,308 T960,316" fill="none" stroke="#537a96" stroke-width="1.4" opacity="0.35"/>
        <path class="ship-swell-front" d="M0,352 Q195,326 390,354 T770,348 T960,356 L960,540 L0,540 Z" fill="#050e17"/>
        <!-- Distant first lifeboat safely clear on the swell -->
        <g class="ship-distant-lantern">
          <circle cx="784" cy="310" r="20" fill="#f2c770" opacity="0.16"/>
          <circle cx="784" cy="310" r="4" fill="#fce4ac" opacity="0.95"/>
          <path d="M764,319 Q784,327 804,319 L798,325 Q784,330 770,325 Z" fill="#21374a" stroke="#5b7e99" stroke-width="1"/>
        </g>
        <!-- Towering riveted iron davit crane -->
        <path d="M174,540 L214,122 Q220,74 274,68 L358,68" fill="none" stroke="#1f364b" stroke-width="22" stroke-linecap="round"/>
        <path d="M182,540 L220,126 Q226,82 274,77 L352,77" fill="none" stroke="#42637f" stroke-width="3" stroke-linecap="round"/>
        <!-- Pulley block & swaying taut cables -->
        <circle cx="344" cy="84" r="10" fill="#2b455c" stroke="#7c9cb3" stroke-width="1.5"/>
        <g class="ship-rope-sway">
          <line x1="338" y1="88" x2="354" y2="435" stroke="#8ea3b3" stroke-width="2.6"/>
          <line x1="350" y1="88" x2="368" y2="435" stroke="#6f8696" stroke-width="2"/>
        </g>
        <!-- Mara's braided lanyard & brass whistle on davit cleat -->
        <g transform="translate(268, 258)">
          <rect x="-12" y="0" width="28" height="8" rx="3" fill="#3a5770"/>
          <path d="M2,6 C16,22 8,36 20,50" fill="none" stroke="#bfa26c" stroke-width="2.6"/>
          <rect x="15" y="46" width="24" height="10" rx="5" fill="#d9b46a" stroke="#f5dca4" stroke-width="1.2"/>
          <circle cx="20" cy="51" r="2" fill="#423214"/>
        </g>
        <!-- Iced iron deck railing -->
        <g stroke="#325068" stroke-width="5.5">
          <line x1="0" y1="360" x2="960" y2="332"/>
          <line x1="0" y1="416" x2="960" y2="388"/>
          <line x1="120" y1="356" x2="120" y2="540"/>
          <line x1="420" y1="348" x2="420" y2="540"/>
          <line x1="680" y1="340" x2="680" y2="540"/>
        </g>
        <!-- Frost glint on top rail -->
        <line x1="0" y1="358" x2="960" y2="330" stroke="#9ec4dc" stroke-width="1.4" opacity="0.45"/>
        <!-- Crimson signal cloth fluttering on stanchion -->
        <path class="ship-cloth-flutter" d="M680,346 Q712,336 730,354 Q708,368 680,360 Z" fill="#c44d44" stroke="#e07c72" stroke-width="1"/>
        <!-- Wet deck foreground -->
        <polygon points="0,472 960,440 960,540 0,540" fill="#08131e"/>
      </svg>
    `;
  }

  // Default: ship-1 (The Tilting Deck)
  return `
    <svg class="ship-scene-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ship1-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#040c15"/>
          <stop offset="50%" stop-color="#0e2438"/>
          <stop offset="100%" stop-color="#06121e"/>
        </linearGradient>
        <radialGradient id="ship1-lantern" cx="76%" cy="27%" r="48%">
          <stop offset="0%" stop-color="${isHollow ? "#9cb5c8" : "#f2c672"}" stop-opacity="${isFaded ? "0.18" : "0.36"}"/>
          <stop offset="52%" stop-color="#3c6d8e" stop-opacity="0.1"/>
          <stop offset="100%" stop-color="#06121e" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ship1-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0d1e2e"/>
          <stop offset="100%" stop-color="#050d15"/>
        </linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#ship1-sky)"/>
      <!-- Storm clouds & pale moon break -->
      <ellipse cx="190" cy="68" rx="220" ry="48" fill="#132a40" opacity="0.58"/>
      <ellipse cx="770" cy="64" rx="240" ry="52" fill="#11263a" opacity="0.52"/>
      <ellipse cx="520" cy="54" rx="95" ry="18" fill="#8fb3ca" opacity="0.12"/>
      <!-- Distant rolling ocean swells with foam edge -->
      <path class="ship-swell-back" d="M0,248 Q180,224 360,250 T720,240 T960,252 L960,412 L0,412 Z" fill="#081726"/>
      <path class="ship-swell-back" d="M0,248 Q180,224 360,250 T720,240 T960,252" fill="none" stroke="#5a829e" stroke-width="1.3" opacity="0.35"/>
      <!-- Tilting ship superstructure & wet deck -->
      <g class="ship-hull-tilt">
        <!-- Main riveted steel bulkhead -->
        <polygon points="52,78 904,116 904,420 52,382" fill="#102334" stroke="#2f4f69" stroke-width="2.2"/>
        <!-- Horizontal welded steel plate seam -->
        <line x1="56" y1="234" x2="900" y2="270" stroke="#1b354b" stroke-width="2"/>
        <!-- Watertight Cabin 417 steel door (left) -->
        <g>
          <rect x="122" y="132" width="174" height="256" rx="6" fill="#0a1825" stroke="#426785" stroke-width="3"/>
          <rect x="138" y="148" width="142" height="104" rx="3" fill="#0e2030" stroke="#2a475f" stroke-width="1.6"/>
          <!-- Brass Cabin 417 plaque -->
          <rect x="182" y="164" width="54" height="22" rx="2" fill="#7f6638" stroke="#e4c687" stroke-width="1.2"/>
          <text x="209" y="179" fill="#1a1308" font-family="Cinzel, serif" font-size="12" font-weight="700" text-anchor="middle" letter-spacing="1.2">417</text>
          <!-- Heavy dog-clamp door handle -->
          <rect x="266" y="216" width="16" height="8" rx="2" fill="#5e7c94"/>
          <!-- Brass 3-dial Lockplate beside cabin door -->
          <rect x="256" y="268" width="28" height="64" rx="4" fill="#9c7d44" stroke="#ecd094" stroke-width="1.5"/>
          <rect x="262" y="276" width="16" height="12" rx="2" fill="#1c160d"/>
          <rect x="262" y="294" width="16" height="12" rx="2" fill="#1c160d"/>
          <rect x="262" y="312" width="16" height="12" rx="2" fill="#1c160d"/>
        </g>
        <!-- Bolted Cracked Porthole & Bridge Intercom (center) -->
        <g>
          <circle cx="498" cy="184" r="60" fill="#081521" stroke="#5b788e" stroke-width="10"/>
          <circle cx="498" cy="184" r="49" fill="#0b1e2e" stroke="#2d4c64" stroke-width="2"/>
          <!-- Outer storm glint & crack across glass -->
          <path d="M462,158 Q486,146 516,154" fill="none" stroke="#7aa4bf" stroke-width="2" opacity="0.3"/>
          <path d="M466,162 L512,194 L534,176" fill="none" stroke="#a6cde3" stroke-width="1.6" opacity="0.78"/>
          <path d="M512,194 L504,214" fill="none" stroke="#a6cde3" stroke-width="1.1" opacity="0.55"/>
          <!-- Brass rim bolts -->
          <circle cx="498" cy="126" r="2.5" fill="#99b3c4"/>
          <circle cx="498" cy="242" r="2.5" fill="#99b3c4"/>
          <circle cx="440" cy="184" r="2.5" fill="#99b3c4"/>
          <circle cx="556" cy="184" r="2.5" fill="#99b3c4"/>
          <!-- Bridge intercom & blinking amber tape lamp -->
          <rect x="472" y="252" width="52" height="28" rx="3" fill="#162838" stroke="#486882" stroke-width="1.4"/>
          <circle cx="486" cy="266" r="5" fill="#0c1722" stroke="#c5a264" stroke-width="1.1"/>
          <circle class="ship-intercom-led" cx="512" cy="266" r="3.6" fill="#f0a848"/>
        </g>
        <!-- Caged brass deck lamp & clipped sodden passenger slip (right) -->
        <g>
          <rect x="724" y="132" width="18" height="10" rx="2" fill="#3a5266"/>
          <circle cx="733" cy="156" r="15" fill="${isHollow ? "#9db3c4" : "#f7d488"}" opacity="0.92"/>
          <circle cx="733" cy="156" r="22" fill="none" stroke="#7c6844" stroke-width="1.4" opacity="0.6"/>
          <!-- Bulkhead clip & wet boarding stub -->
          <g transform="translate(716, 286) rotate(6)">
            <rect x="14" y="-6" width="18" height="9" rx="2" fill="#8b7345"/>
            <rect x="0" y="0" width="48" height="64" rx="2" fill="#dfd5bc" stroke="#8c7f62" stroke-width="1.2" opacity="0.9"/>
            <line x1="8" y1="16" x2="40" y2="16" stroke="#364a5c" stroke-width="2.2"/>
            <line x1="8" y1="28" x2="34" y2="28" stroke="#4d6478" stroke-width="1.6"/>
            <line x1="8" y1="40" x2="38" y2="40" stroke="#7a352c" stroke-width="1.6"/>
          </g>
        </g>
        <!-- Wet deck planks & iron drainage grate -->
        <polygon points="0,376 960,418 960,540 0,540" fill="url(#ship1-deck)"/>
        <line x1="0" y1="422" x2="960" y2="462" stroke="#1b344a" stroke-width="1.6"/>
        <line x1="0" y1="468" x2="960" y2="508" stroke="#15293b" stroke-width="1.6"/>
        <!-- Slotted deck grate beneath the compass -->
        <g transform="translate(302, 392) skewX(-18)" opacity="0.72">
          <rect x="0" y="0" width="108" height="36" rx="3" fill="#09131d" stroke="#314e66" stroke-width="1.4"/>
          <line x1="18" y1="0" x2="18" y2="36" stroke="#223b50" stroke-width="2"/>
          <line x1="36" y1="0" x2="36" y2="36" stroke="#223b50" stroke-width="2"/>
          <line x1="54" y1="0" x2="54" y2="36" stroke="#223b50" stroke-width="2"/>
          <line x1="72" y1="0" x2="72" y2="36" stroke="#223b50" stroke-width="2"/>
          <line x1="90" y1="0" x2="90" y2="36" stroke="#223b50" stroke-width="2"/>
        </g>
        <!-- Stopped Brass Compass resting clearly on wet grate -->
        <g transform="translate(355, 410)">
          <ellipse cx="0" cy="4" rx="38" ry="20" fill="#f0c472" opacity="0.16"/>
          <circle cx="0" cy="0" r="21" fill="#8f723f" stroke="#f0d59c" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="15" fill="#0c1a28" stroke="#a68952" stroke-width="1.1"/>
          <line x1="0" y1="-9" x2="0" y2="10" stroke="#e35b4d" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="2.8" fill="#f0d59c"/>
        </g>
      </g>
      <rect width="960" height="540" fill="url(#ship1-lantern)"/>
    </svg>
  `;
}

/**
 * Renders a detailed close-up SVG illustration for each Ship artifact.
 * Responds both to completed engine actions and the tactile "Inspect closely" toggle.
 */
function buildCloseupArtworkSvg(kind, completedActionIds = new Set(), isFlipped = false) {
  switch (kind) {
    case "lockplate": {
      const revealed = completedActionIds.has("trace-dials");
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <rect x="44" y="18" width="152" height="124" rx="10" fill="#3a2f1d" stroke="#d4b16e" stroke-width="2.2"/>
          <rect x="54" y="28" width="132" height="104" rx="5" fill="#211a10" stroke="#856b3d" stroke-width="1.3"/>
          <circle cx="62" cy="36" r="2.5" fill="#b59456"/>
          <circle cx="178" cy="36" r="2.5" fill="#b59456"/>
          <circle cx="62" cy="124" r="2.5" fill="#b59456"/>
          <circle cx="178" cy="124" r="2.5" fill="#b59456"/>
          <g fill="#efe6cf" font-family="Cinzel, serif" font-size="24" text-anchor="middle">
            <rect x="68" y="48" width="30" height="58" rx="3" fill="#101720" stroke="#b59456"/>
            <text x="83" y="86">4</text>
            <rect x="105" y="48" width="30" height="58" rx="3" fill="#101720" stroke="#b59456"/>
            <text x="120" y="86">1</text>
            <rect x="142" y="48" width="30" height="58" rx="3" fill="#101720" stroke="#b59456"/>
            <text x="157" y="86">7</text>
          </g>
          ${isFlipped ? `<path d="M68,48 L172,106" stroke="#e8c882" stroke-width="1" stroke-dasharray="3 3" opacity="0.55"/>` : ""}
          ${revealed
            ? `<g transform="translate(142, 8) rotate(11)">
                 <rect x="0" y="0" width="66" height="38" rx="2" fill="#e8dec4" stroke="#9e8e6e" stroke-width="1.2"/>
                 <line x1="8" y1="12" x2="56" y2="12" stroke="#3c3528" stroke-width="1.4"/>
                 <line x1="8" y1="22" x2="48" y2="22" stroke="#3c3528" stroke-width="1.4"/>
                 <line x1="8" y1="30" x2="36" y2="30" stroke="#7a3229" stroke-width="1.2"/>
               </g>`
            : `<polygon points="166,20 192,20 186,34" fill="#dfd4b8" opacity="0.72"/>`}
        </svg>
      `;
    }
    case "porthole": {
      const played = completedActionIds.has("play-radio-tape");
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <circle cx="88" cy="80" r="58" fill="#081624" stroke="#5f7e96" stroke-width="9"/>
          <circle cx="88" cy="80" r="47" fill="#0c2133" stroke="#2e4d66" stroke-width="1.6"/>
          <path d="M58,58 L96,86 L120,70" fill="none" stroke="#a6cde3" stroke-width="1.6" opacity="0.8"/>
          ${isFlipped ? `<circle cx="82" cy="96" r="14" fill="none" stroke="#c8e1f0" stroke-width="1.2" opacity="0.55"/>` : ""}
          <rect x="154" y="42" width="68" height="76" rx="5" fill="#142535" stroke="#52748e" stroke-width="1.6"/>
          <circle cx="174" cy="68" r="10" fill="#08121c" stroke="#d4b16e" stroke-width="1.6"/>
          <circle cx="202" cy="68" r="10" fill="#08121c" stroke="#d4b16e" stroke-width="1.6"/>
          <line x1="174" y1="78" x2="202" y2="78" stroke="#8c7242" stroke-width="1.5"/>
          <circle cx="208" cy="102" r="4" fill="${played ? "#79c79b" : "#f0a848"}"/>
          ${played
            ? `<path d="M162,102 L168,94 L174,108 L180,92 L186,105 L192,96 L198,102" fill="none" stroke="#f0c878" stroke-width="1.8"/>`
            : `<line x1="162" y1="102" x2="196" y2="102" stroke="#537289" stroke-width="1.5"/>`}
        </svg>
      `;
    }
    case "manifest": {
      const backlit = completedActionIds.has("hold-to-lamp") || isFlipped;
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          ${backlit ? `<ellipse cx="120" cy="80" rx="102" ry="68" fill="#f0c472" opacity="0.18"/>` : ""}
          <g transform="translate(48, 14) rotate(-2)">
            <rect x="0" y="0" width="144" height="132" rx="3" fill="${backlit ? "#ede3c7" : "#cfc5ab"}" stroke="#8c7f62" stroke-width="1.6"/>
            <text x="14" y="28" fill="#233240" font-family="Cinzel, serif" font-size="12" font-weight="600" letter-spacing="1.2">CABIN 417</text>
            <line x1="14" y1="36" x2="130" y2="36" stroke="#5b6d7d" stroke-width="1.2"/>
            <line x1="14" y1="54" x2="108" y2="54" stroke="#314557" stroke-width="2.2"/>
            ${backlit
              ? `<text x="14" y="78" fill="#7d2b22" font-family="monospace" font-size="9.5">OCCUPANTS: 2 · 02:02</text>
                 <text x="14" y="96" fill="#7d2b22" font-family="monospace" font-size="8.5">02:09 RETURNED BELOW</text>
                 <line x1="14" y1="112" x2="104" y2="112" stroke="#7d2b22" stroke-width="1.6" stroke-dasharray="4 2"/>`
              : `<ellipse cx="72" cy="88" rx="42" ry="20" fill="#3a6180" opacity="0.22"/>`}
          </g>
        </svg>
      `;
    }
    case "compass": {
      const opened = completedActionIds.has("tap-compass") || isFlipped;
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <circle cx="116" cy="80" r="56" fill="#3b2f1c" stroke="#d4b16e" stroke-width="4.5"/>
          <circle cx="116" cy="80" r="45" fill="#0b1825" stroke="#967a45" stroke-width="1.5"/>
          <text x="116" y="50" fill="#a6bdd0" font-size="10.5" text-anchor="middle" font-family="Cinzel, serif">N</text>
          <text x="116" y="118" fill="#d4b16e" font-size="10.5" text-anchor="middle" font-family="Cinzel, serif">417</text>
          <polygon points="116,102 110,78 122,78" fill="#d45648"/>
          <polygon points="116,58 111,78 121,78" fill="#d4e0ea" opacity="0.72"/>
          <circle cx="116" cy="79" r="4.2" fill="#f0d59c"/>
          ${opened
            ? `<text x="184" y="52" fill="#efe6cf" font-family="Cinzel, serif" font-size="14" opacity="0.88">D.</text>
               <text x="180" y="72" fill="#d4b16e" font-family="monospace" font-size="10" opacity="0.85">09/22</text>`
            : ""}
        </svg>
      `;
    }
    case "jacket": {
      const unfolded = completedActionIds.has("unfold-paper-boat") || isFlipped;
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <path d="M58,28 C84,16 146,16 172,28 L190,136 L40,136 Z" fill="#d1a036" stroke="#856318" stroke-width="2.2"/>
          <path d="M90,24 L115,50 L140,24" fill="#0c1926" stroke="#856318" stroke-width="1.6"/>
          <rect x="102" y="34" width="26" height="17" rx="2" fill="#ebe2ca"/>
          <text x="115" y="47" fill="#231c12" font-family="Cinzel, serif" font-size="12" font-weight="600" text-anchor="middle">D.</text>
          ${unfolded
            ? `<polygon points="150,90 208,90 194,114 164,114" fill="#efe6cf" stroke="#8e8268" stroke-width="1.3"/>
               <polygon points="166,90 179,64 192,90" fill="#e2d7bc" stroke="#8e8268" stroke-width="1.3"/>`
            : `<circle cx="152" cy="100" r="9" fill="#82b0c2" stroke="#b9d8e6" stroke-width="1"/>`}
        </svg>
      `;
    }
    case "locker": {
      const pried = completedActionIds.has("pry-locker-drawer") || isFlipped;
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <rect x="28" y="20" width="184" height="120" rx="4" fill="#132535" stroke="#4d708c" stroke-width="2"/>
          <rect x="44" y="${pried ? "60" : "78"}" width="152" height="60" rx="2" fill="#0b1621" stroke="#688da8" stroke-width="1.6"/>
          ${pried
            ? `<g transform="translate(68, 26) rotate(-4)">
                 <rect x="0" y="0" width="96" height="76" fill="#e5dcc4" stroke="#8a7f66" stroke-width="1.5"/>
                 <rect x="8" y="8" width="80" height="48" fill="#23384a"/>
                 <circle cx="30" cy="26" r="7" fill="#dfa934"/>
                 <polygon points="54,8 88,8 88,56 60,34" fill="#e5dcc4"/>
                 <rect x="64" y="58" width="26" height="8" rx="1" fill="#c7d8e0" opacity="0.85"/>
               </g>`
            : `<line x1="98" y1="108" x2="142" y2="108" stroke="#d4b16e" stroke-width="3.2" stroke-linecap="round"/>`}
        </svg>
      `;
    }
    case "whistle":
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <path d="M36,34 C76,22 86,92 128,76" fill="none" stroke="#b59b6a" stroke-width="4.5" stroke-linecap="round"/>
          <rect x="120" y="58" width="72" height="32" rx="14" fill="#c49e54" stroke="#f0d59c" stroke-width="2"/>
          <text x="156" y="79" fill="#21180b" font-family="Cinzel, serif" font-size="11" font-weight="600" text-anchor="middle" letter-spacing="1.5">MARA</text>
        </svg>
      `;
    case "railing":
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <rect x="0" y="0" width="240" height="160" fill="#07131f"/>
          <line x1="18" y1="68" x2="222" y2="56" stroke="#456782" stroke-width="8" stroke-linecap="round"/>
          <line x1="18" y1="65" x2="222" y2="53" stroke="#a6cde3" stroke-width="1.6" opacity="0.5"/>
          <path d="M126,62 Q158,52 178,70 Q154,84 126,76 Z" fill="#c44d44" stroke="#e48076" stroke-width="1.2"/>
          <circle cx="192" cy="116" r="12" fill="#f2c770" opacity="0.22"/>
          <circle cx="192" cy="116" r="3.5" fill="#fce4ac"/>
        </svg>
      `;
    default: {
      const wiped = completedActionIds.has("wipe-signpost") || isFlipped;
      return `
        <svg class="closeup-svg" viewBox="0 0 240 160" aria-hidden="true">
          <rect x="28" y="30" width="184" height="100" rx="5" fill="#16293b" stroke="#5b7f9a" stroke-width="2"/>
          <text x="48" y="68" fill="#d4e6f2" font-family="Cinzel, serif" font-size="15" letter-spacing="1.6">PORT STAIRS ↑</text>
          <text x="48" y="102" fill="#8ca2b2" font-family="Cinzel, serif" font-size="13" letter-spacing="1.4" opacity="0.72">STARBOARD ↓</text>
          <line x1="42" y1="96" x2="188" y2="96" stroke="#c74e45" stroke-width="3" stroke-linecap="round"/>
          ${wiped ? `<text x="148" y="120" fill="#e8c882" font-family="Caveat, cursive" font-size="16">M. — 02:10</text>` : ""}
        </svg>
      `;
    }
  }
}

/**
 * Renders the interactive Ship Environment Stage with positioned hotspots and
 * a tactile Close-Up Artifact Study when an object is selected.
 */
export function createShipEnvironmentStage({
  room,
  inspectedDetail,
  memories,
  onInspectObject,
  onCloseInspection,
  onPerformObjectAction,
  onOpenJournal = null
}) {
  const wrapper = document.createElement("section");
  wrapper.className = [
    "ship-stage-shell",
    room.memoryAltered ? "is-memory-altered" : ""
  ].filter(Boolean).join(" ");
  wrapper.dataset.explorationPanel = "true";
  wrapper.dataset.roomMood = room.visualMood ?? "normal";
  wrapper.setAttribute("aria-label", `Explore ${room.name}`);

  const headerBar = document.createElement("div");
  headerBar.className = "ship-stage-header";

  const titleGroup = document.createElement("div");
  titleGroup.className = "flex flex-wrap items-center gap-2";

  const roomHeading = document.createElement("h2");
  roomHeading.className = "font-display text-xs sm:text-sm uppercase tracking-[0.2em] text-[#f0e9d8]";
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
  counter.className = "text-xs text-[#a6bccb] tabular-nums";
  counter.textContent = `${inspectedCount} / ${room.objects.length} examined`;

  headerBar.append(titleGroup, counter);
  wrapper.append(headerBar);

  // Layered viewport stage
  const viewport = document.createElement("div");
  viewport.className = "ship-stage-viewport";
  viewport.dataset.shipRoom = room.gateId;
  viewport.dataset.roomMood = room.visualMood ?? "normal";

  const artLayer = document.createElement("div");
  artLayer.className = "ship-art-layer";
  artLayer.innerHTML = buildShipBackdropSvg(room.gateId, room.visualMood);
  viewport.append(artLayer);

  // Dual-depth weather & drifting sea mist overlays
  const weatherLayer = document.createElement("div");
  weatherLayer.className = "ship-weather-layer";
  weatherLayer.setAttribute("aria-hidden", "true");
  viewport.append(weatherLayer);

  const mistLayer = document.createElement("div");
  mistLayer.className = "ship-mist-layer";
  mistLayer.setAttribute("aria-hidden", "true");
  viewport.append(mistLayer);

  const vignetteLayer = document.createElement("div");
  vignetteLayer.className = "ship-vignette-layer";
  vignetteLayer.setAttribute("aria-hidden", "true");
  viewport.append(vignetteLayer);

  // Interactive Hotspot Beacons with recognizable miniature glyphs
  const hotspotLayer = document.createElement("div");
  hotspotLayer.className = "ship-hotspot-layer";

  for (const obj of room.objects) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.exploreObject = obj.id;
    btn.setAttribute("aria-pressed", String(obj.selected));
    btn.setAttribute(
      "aria-label",
      `${obj.name}${obj.clueShifted ? " (new detail)" : obj.clueDiscovered ? " (clue logged)" : obj.inspected ? " (examined)" : " (unexamined)"}`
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

    const glyph = document.createElement("span");
    glyph.className = "ship-hotspot-glyph";
    glyph.setAttribute("aria-hidden", "true");
    glyph.innerHTML = buildHotspotGlyphSvg(obj.id);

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

    btn.append(ring, glyph, tag);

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

  if (room.atmosphere) {
    const caption = document.createElement("p");
    caption.className = "ship-stage-atmosphere font-story italic";
    caption.dataset.roomAtmosphere = "true";
    appendStoryText(caption, room.atmosphere, memories);
    viewport.append(caption);
  }

  wrapper.append(viewport);

  // Compact tactile object strip for keyboard & mobile scanning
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

  if (inspectedDetail) {
    wrapper.append(
      createShipCloseupCard({
        detail: inspectedDetail,
        memories,
        onCloseInspection,
        onPerformObjectAction,
        onOpenJournal
      })
    );
  }

  return wrapper;
}

function createShipCloseupCard({
  detail,
  memories,
  onCloseInspection,
  onPerformObjectAction,
  onOpenJournal
}) {
  const card = document.createElement("article");
  card.className = "ship-closeup-card panel-reveal";
  card.dataset.exploreDetail = detail.id;
  card.setAttribute("aria-live", "polite");

  const completedIds = new Set(
    (detail.actions ?? []).filter(a => a.completed).map(a => a.id)
  );
  const kind = detail.closeup?.kind ?? "signpost";

  const grid = document.createElement("div");
  grid.className = "ship-closeup-grid";

  // Left: Interactive tactile artifact study frame
  const visualFrame = document.createElement("div");
  visualFrame.className = "ship-closeup-visual";

  const svgHost = document.createElement("div");
  svgHost.className = "ship-closeup-svg-host";
  svgHost.innerHTML = buildCloseupArtworkSvg(kind, completedIds, false);

  const inspectToggle = document.createElement("button");
  inspectToggle.type = "button";
  inspectToggle.dataset.closeupInspectToggle = "true";
  inspectToggle.setAttribute("aria-pressed", "false");
  inspectToggle.className = "ship-closeup-tilt-btn";
  inspectToggle.textContent = "Tilt & examine closely";

  let tilted = false;
  inspectToggle.addEventListener("click", () => {
    tilted = !tilted;
    inspectToggle.setAttribute("aria-pressed", String(tilted));
    svgHost.classList.toggle("is-tilted", tilted);
    svgHost.innerHTML = buildCloseupArtworkSvg(kind, completedIds, tilted);
    inspectToggle.textContent = tilted ? "Reset angle" : "Tilt & examine closely";
  });

  visualFrame.append(svgHost, inspectToggle);

  if (detail.closeup?.subtitle) {
    const sub = document.createElement("span");
    sub.className = "ship-closeup-subtitle";
    sub.textContent = detail.closeup.subtitle;
    visualFrame.append(sub);
  }

  // Right: Streamlined editorial narrative & direct interactive outcome
  const content = document.createElement("div");
  content.className = "ship-closeup-content space-y-3";

  const header = document.createElement("div");
  header.className = "flex items-start justify-between gap-3";

  const titleWrap = document.createElement("div");
  titleWrap.className = "flex flex-wrap items-center gap-2";

  const title = document.createElement("h3");
  title.className = "font-display text-sm sm:text-base tracking-wider uppercase text-[#f3ecda]";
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
  desc.className = "font-story text-lg leading-relaxed text-[#ede6d4]";
  appendStoryText(desc, detail.description, memories);
  content.append(desc);

  if (detail.hiddenInfo) {
    const hidden = document.createElement("p");
    hidden.className = "font-story italic text-base text-[#cbd7e0] border-l-2 pl-3 leading-relaxed";
    hidden.style.borderColor = "var(--ship-brass, #c5a264)";
    appendStoryText(hidden, detail.hiddenInfo, memories);
    content.append(hidden);
  }

  // Primary stateful interaction(s)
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
        resultBox.className = "ship-action-result panel-reveal space-y-2.5";
        resultBox.dataset.actionResult = action.id;

        if (action.resultText) {
          const resText = document.createElement("p");
          resText.className = "font-story text-base leading-relaxed text-[#ece5d3]";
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
          contra.className = "ship-contradiction-note font-story italic text-sm leading-relaxed";
          appendStoryText(contra, action.contradiction, memories);
          resultBox.append(contra);
        }

        actionWrap.append(resultBox);
      }
    }

    content.append(actionWrap);
  }

  // Memory fragment (inline transcript / letter, no double-card stacking)
  if (detail.fragment) {
    const frag = detail.fragment;
    const fragBox = document.createElement("div");
    fragBox.className = "ship-inline-echo space-y-1";
    fragBox.dataset.memoryFragment = frag.id;

    const fragTop = document.createElement("div");
    fragTop.className = "flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider";

    const fragTitle = document.createElement("span");
    fragTitle.className = "font-display text-[#e6c687]";
    fragTitle.textContent = `${frag.title}`;

    const fragStatus = document.createElement("span");
    fragStatus.className = "text-[#9fb5c7]";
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
    fragBody.className = "font-story text-base leading-relaxed text-[#e6dec8]";
    appendStoryText(fragBody, frag.text, memories);

    fragBox.append(fragTop, fragBody);
    content.append(fragBox);
  }

  // Cross-location echoes
  if (Array.isArray(detail.crossLocationNotes) && detail.crossLocationNotes.length > 0) {
    for (const crossText of detail.crossLocationNotes) {
      const crossLine = document.createElement("p");
      crossLine.className = "font-story italic text-sm text-[#c6d6e0] border-l-2 pl-3";
      crossLine.dataset.crossLocationNote = "true";
      crossLine.style.borderColor = "var(--accent)";
      appendStoryText(crossLine, crossText, memories);
      content.append(crossLine);
    }
  }

  // Compact Notebook Clue Stamp (replaces repetitive full summary box)
  if (detail.clue) {
    const stamp = document.createElement("div");
    stamp.className = "ship-notebook-stamp";
    stamp.dataset.discoveredClue = detail.clue.id;

    const stampInfo = document.createElement("div");
    stampInfo.className = "space-y-0.5";

    const stampTitle = document.createElement("div");
    stampTitle.className = "text-[11px] uppercase tracking-wider text-[#e6c687]";
    stampTitle.textContent = `Logged in Notebook · ${detail.clue.title}`;

    const stampSummary = document.createElement("p");
    stampSummary.className = "text-xs text-[#c7d4de] leading-snug";
    appendStoryText(stampSummary, detail.clue.summary, memories);

    stampInfo.append(stampTitle, stampSummary);
    stamp.append(stampInfo);

    if (onOpenJournal) {
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "ship-notebook-jump";
      openBtn.textContent = "Open Board";
      openBtn.addEventListener("click", () => onOpenJournal("board"));
      stamp.append(openBtn);
    }

    content.append(stamp);
  }

  grid.append(visualFrame, content);
  card.append(grid);
  return card;
}
