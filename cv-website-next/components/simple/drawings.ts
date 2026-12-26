import type { ProjectSlug } from '@/content/cv'

// Static artwork shared by the desk, the magazine and the project transitions.
const plate = (body: string) =>
  `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`

const outfit = (x: number, angle: number, top: string, legs: string, accent: string) => `
  <g transform="translate(${x} 150) rotate(${angle})">
    <rect x="-75" y="-101" width="150" height="202" rx="4" fill="#000" opacity=".24" transform="translate(3 6)"/>
    <rect x="-75" y="-101" width="150" height="202" rx="4" fill="#eee8dc"/>
    <path d="M-68 -94H68V94H-68Z" fill="none" stroke="#b7a992" stroke-width=".6"/>
    <g fill="${legs}" stroke="#191c20" stroke-opacity=".3">
      <path d="M-10 -9H38L52 79L26 82L13 18L11 81L-15 79Z"/>
      <path d="M-10 -3H38M-8 10L1 1M27 1L41 10M13 -3V14" fill="none"/>
    </g>
    <g fill="${top}" stroke="#201c18" stroke-opacity=".34" stroke-linejoin="round">
      <path d="M-30 -73L-26 -82H-2L3 -73L21 -67L31 -19L18 -15L10 -49L12 -6H-41L-39 -49L-48 -15L-60 -19L-50 -67Z"/>
      <path d="M-26 -82L-15 -63L-2 -82M-30 -73L-24 -60L-15 -63L-6 -60L3 -73M-15 -63V-6M-41 -12H12M-50 -67L-39 -49M21 -67L10 -49" fill="none"/>
      <path d="M-7 -53H5L4 -43L-1 -41L-7 -43Z"/>
    </g>
    <g fill="${accent}">
      <circle cx="-15" cy="-55" r="1.25"/><circle cx="-15" cy="-43" r="1.25"/><circle cx="-15" cy="-31" r="1.25"/><circle cx="-15" cy="-19" r="1.25"/>
      <path d="M-53 42Q-46 36 -40 43L-34 53L-19 58Q-14 60 -17 65H-55Z"/>
      <path d="M-51 59Q-44 53 -38 60L-32 70L-17 75Q-12 77 -15 82H-53Z"/>
    </g>
    <g transform="translate(38 -78)"><circle r="8" fill="${top}"/><circle cy="15" r="8" fill="${legs}"/><circle cy="30" r="8" fill="${accent}"/></g>
  </g>`

export const ART: Record<ProjectSlug, string> = {
  parity: `<svg aria-hidden="true" style="background:#101113"><image width="100%" height="100%" href="/work/parity.webp" preserveAspectRatio="xMidYMid meet"/></svg>`,
  'agent-island': plate(`
    <defs><linearGradient id="island-dusk" x2="0" y2="1">
      <stop stop-color="#36445d"/><stop offset=".62" stop-color="#dca27d"/><stop offset="1" stop-color="#f4d59f"/>
    </linearGradient></defs>
    <path fill="url(#island-dusk)" d="M0 0H400V300H0Z"/>
    <circle cx="330" cy="182" r="22" fill="#ffe9bc"/>
    <path d="M0 182L53 194L87 183L190 214L260 213L376 180L400 182V300H0Z" fill="#8b635c"/>
    <path d="M0 207L65 199L121 221L178 224L237 236L350 212L400 192V300H0Z" fill="#513e49"/>
    <path d="M0 202Q100 229 172 235T400 214V300H0Z" fill="#272637"/>
    <path d="M0 261L148 252L272 237L400 212V300H0Z" fill="#171925"/>
    <rect x="15" y="41" width="370" height="211" rx="23" fill="#101118"/>
    <path d="M19 64Q19 45 38 45H362Q381 45 381 64V229Q381 248 362 248H38Q19 248 19 229Z" fill="#32333a"/>
    <g fill="#83848b" font-family="monospace" font-size="8">
      <text x="33" y="205">  18   let window = Panel()</text>
      <text x="33" y="220">  19   window.orderFront(nil)</text>
      <text x="33" y="235">  20   return window</text>
    </g>
    <path d="M15 60Q15 41 34 41H366Q385 41 385 60V73H15Z" fill="#191a20"/>
    <circle cx="28" cy="58" r="3" fill="#fb7265"/><circle cx="38" cy="58" r="3" fill="#efb756"/><circle cx="48" cy="58" r="3" fill="#5dc369"/>
    <path d="M54 41H346Q336 41 336 51V158Q336 182 312 182H88Q64 182 64 158V51Q64 41 54 41" fill="#050505"/>
    <g font-family="Arial,sans-serif" font-size="10" font-weight="600" fill="#fff">
      <text x="81" y="61">Claude Code</text><text x="315" y="61" text-anchor="end" fill="#aaa">agent-island</text>
      <ellipse cx="88" cy="98" rx="5" ry="8" fill="#ffc740"/><ellipse cx="103" cy="98" rx="5" ry="8" fill="#ffc740"/>
      <text x="124" y="95" font-size="13">Run tests?</text><text x="124" y="111" fill="#aaa" font-family="monospace" font-weight="400">swift test</text>
      <rect x="73" y="134" rx="14" width="97" height="38" fill="#262626"/><rect x="175" y="134" rx="14" width="152" height="38" fill="#fafafa"/>
      <text x="122" y="157" text-anchor="middle">Deny</text><text x="251" y="157" text-anchor="middle" fill="#111">Allow</text>
    </g>`),
  'fitcheck-model': plate(`
    <path d="M0 0H400V300H0Z" fill="#43352e"/>
    <path d="M0 23H400M0 277H400M200 0V300" stroke="#977e6a" stroke-dasharray="3 5"/>
    ${outfit(110, -6, '#bb6947', '#273448', '#634028')}
    ${outfit(290, 5, '#b8c7cc', '#70564b', '#283036')}
    <circle cx="200" cy="150" r="16" fill="#30231d" stroke="#c4a78d"/>
    <path fill="none" stroke="#eed8bd" stroke-width="2" d="M204 143L196 150L204 157"/>`),
  'zurich-invite': `<svg aria-hidden="true"><image width="100%" height="100%" href="/work/zurich-invite.webp" preserveAspectRatio="xMidYMid slice"/></svg>`,
}

/** Garments lying on the desk. */
export const GARMENTS: Record<string, string> = {
  "jacket": "<svg viewBox=\"0 0 100 100\"><path d=\"M30 8 L42 4 Q50 12 58 4 L70 8 L94 26 L86 46 L76 40 L76 96 L24 96 L24 40 L14 46 L6 26 Z\" fill=\"#B86A47\"/><path d=\"M50 12 V96\" stroke=\"#7a3f26\" stroke-width=\"2\"/><path d=\"M42 4 L50 24 L58 4\" fill=\"none\" stroke=\"#7a3f26\" stroke-width=\"2\"/><rect x=\"30\" y=\"54\" width=\"12\" height=\"10\" rx=\"2\" fill=\"#a65c3c\"/><rect x=\"58\" y=\"54\" width=\"12\" height=\"10\" rx=\"2\" fill=\"#a65c3c\"/></svg>",
  "shoes": "<svg viewBox=\"0 0 100 60\"><path d=\"M6 22 Q8 8 22 8 L34 8 Q38 20 52 22 L80 28 Q96 32 96 44 L96 50 L6 50 Z\" fill=\"#f4efe6\"/><path d=\"M6 44 H96 V52 Q96 56 92 56 H10 Q6 56 6 52 Z\" fill=\"#B86A47\"/><path d=\"M30 14 L40 22 M36 12 L46 21\" stroke=\"#c9bfae\" stroke-width=\"2\"/></svg>",
}

export const HANGER = "<svg class=\"hook\" viewBox=\"0 0 60 70\" aria-hidden=\"true\"><path d=\"M30 34 V22 C30 14 40 14 40 8 C40 2 34 0 30 0 C26 0 22 3 22 7\" fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M30 34 L4 62 Q2 66 6 66 H54 Q58 66 56 62 Z\" fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"3\" stroke-linejoin=\"round\"/></svg>"
