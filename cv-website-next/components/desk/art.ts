import type { ProjectSlug } from '@/content/cv'

/** Pencil sketches over each polaroid, lifted to reveal the finished work. */
const pencil = (body: string) => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g fill="none" stroke="#3a332c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" filter="url(#rough)">${body}</g>
</svg>`

export const SKETCH: Record<ProjectSlug, string> = {
  parity: pencil(`
    <rect x="40" y="50" width="320" height="198" rx="13"/><path d="M40 76H360M52 63H55M65 63H68M78 63H81"/>
    <path d="M200 31V268" stroke="#b86a47"/><circle cx="200" cy="159" r="16" fill="#efe8db"/>
    <path d="M195 154l-5 5 5 5M205 154l5 5-5 5"/>
    <path d="M73 112H162M73 126H128M73 176H152V210H73Z M233 118H322M233 132H288M237 173H316V207H237Z"/>
    <path d="M233 112H322M233 176H312V210H233Z" stroke="#b86a47" stroke-dasharray="4 4"/>`),
  'agent-island': pencil(`
    <rect x="34" y="56" width="332" height="202" rx="15"/><path d="M34 79H73M327 79H366"/>
    <path d="M62 56Q76 56 76 70V164Q76 186 98 186H302Q324 186 324 164V70Q324 56 338 56"/>
    <ellipse cx="109" cy="108" rx="7" ry="12" fill="#3a332c"/><ellipse cx="132" cy="108" rx="7" ry="12" fill="#3a332c"/>
    <path d="M162 100H262M162 115H219M63 212H167M63 227H131M182 212H226"/>
    <rect x="88" y="140" width="88" height="33" rx="9"/><rect x="183" y="140" width="129" height="33" rx="9"/>
    <path d="M127 151l11 11m0-11-11 11M240 155l6 6 10-12" stroke="#b86a47"/>`),
  'fitcheck-model': pencil(`
    <g transform="rotate(-6 110 150)"><rect x="42" y="45" width="136" height="210" rx="3"/>
    <path d="M90 79L96 69H122L129 79L149 89L160 147L146 151L134 112V164H83V112L72 151L58 147L69 89ZM96 69L109 91L122 69M109 91V164M115 106H129V120H115ZM84 177H133L143 230H121L109 192L101 230H78Z"/></g>
    <g transform="rotate(6 290 150)"><rect x="222" y="45" width="136" height="210" rx="3"/>
    <path d="M267 74Q289 94 311 74L340 89L329 114L317 109V151H262V109L250 114L239 89ZM267 163H313L331 230H248ZM277 163L266 230M303 163L312 230"/></g>
    <circle cx="200" cy="150" r="15"/><path stroke="#b86a47" d="M204 143L196 150L204 157"/>`),
  'after-effects-video': pencil(`
    <path d="M192 128Q150 55 51 54Q34 114 98 146Q54 218 106 255Q171 237 194 168Z M208 128Q250 55 349 54Q366 114 302 146Q346 218 294 255Q229 237 206 168Z"/>
    <path d="M193 155Q137 155 51 54M207 155Q263 155 349 54M98 146Q166 179 194 156M302 146Q234 179 206 156M106 255Q125 184 194 160M294 255Q275 184 206 160"/>
    <ellipse cx="200" cy="159" rx="11" ry="52"/><path d="M196 108Q183 76 152 62M204 108Q217 76 248 62M191 134L209 139M191 145L209 150M191 156L209 161"/>
    <g stroke="#b86a47"><circle cx="121" cy="100" r="18"/><circle cx="279" cy="100" r="18"/><circle cx="121" cy="100" r="8"/><circle cx="279" cy="100" r="8"/>
    <path stroke-dasharray="4 4" d="M105 162Q88 199 105 234Q124 188 165 175M295 162Q312 199 295 234Q276 188 235 175"/></g>`),
  'zurich-invite': pencil(`
    <path d="M47 113C100 36 237 34 326 90" stroke-dasharray="4 7" stroke="#b86a47"/>
    <circle cx="47" cy="113" r="5"/><circle cx="326" cy="90" r="5"/>
    <path d="M54 164Q65 146 97 145L275 147L312 99H334L314 150L350 160L311 167Q257 182 102 180Q49 178 54 164Z"/>
    <path d="M73 155L91 152H105L100 158L72 160ZM164 149L131 111H151L219 148M157 173L117 222H143L235 172M119 160H269" stroke-dasharray="4 3"/>
    <path d="M73 238Q86 222 103 234M224 225Q235 204 251 218Q269 187 297 215Q316 207 327 226H224M63 96Q95 68 120 94Q139 83 149 98H65" opacity=".6"/>`),
}

export const STAMP = "<svg viewBox=\"0 0 200 200\" class=\"stamp\"><defs><path id=\"sc\" d=\"M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0\"/></defs><circle cx=\"100\" cy=\"100\" r=\"96\" fill=\"none\" stroke=\"#B86A47\" stroke-width=\"2\"/><circle cx=\"100\" cy=\"100\" r=\"56\" fill=\"none\" stroke=\"#B86A47\" stroke-width=\"1.5\"/><text style=\"font-family:var(--font-manrope),sans-serif\" font-weight=\"800\" font-size=\"17\" letter-spacing=\"3.2\" fill=\"#B86A47\"><textPath href=\"#sc\">ATELIER KHIMICH · HANDMADE SOFTWARE · EST. 2022 ·</textPath></text><text x=\"100\" y=\"114\" text-anchor=\"middle\" style=\"font-family:var(--font-cormorant),serif\" font-style=\"italic\" font-size=\"40\" fill=\"#B86A47\">MK</text></svg>"
export const SCISSORS = "<svg viewBox=\"0 0 220 110\"><g fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"7\"><circle cx=\"34\" cy=\"30\" r=\"20\"/><circle cx=\"34\" cy=\"80\" r=\"20\"/></g><path d=\"M50 40 L210 74 L206 80 L52 54Z M50 70 L210 36 L206 30 L52 56Z\" fill=\"#9c958c\"/><circle cx=\"104\" cy=\"55\" r=\"5\" fill=\"#5e5a55\"/></svg>"
export const SPOOL = "<svg viewBox=\"0 0 120 150\"><rect x=\"6\" y=\"4\" width=\"108\" height=\"16\" rx=\"6\" fill=\"#a98463\"/><rect x=\"6\" y=\"130\" width=\"108\" height=\"16\" rx=\"6\" fill=\"#a98463\"/><rect x=\"18\" y=\"20\" width=\"84\" height=\"110\" fill=\"#B86A47\"/><path d=\"M18 24 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 30 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 36 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 42 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 48 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 54 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 60 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 66 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 72 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 78 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 84 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 90 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 96 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 102 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 108 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 114 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 120 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/><path d=\"M18 126 h84\" stroke=\"#8f4c2f\" stroke-width=\"1.5\"/></svg>"
