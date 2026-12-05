// Static drawings from the magazine mockup (redesign/mockups/atelier/boring.html).
// Authored here, never user input: safe to render with dangerouslySetInnerHTML.

/** Covers for the three projects, 400 × 300. */
export const ART: Record<'vela' | 'trails' | 'sky', string> = {
  "vela": "<svg viewBox=\"0 0 400 300\" preserveAspectRatio=\"xMidYMid slice\"><rect width=\"400\" height=\"300\" fill=\"#1a1714\"/><g transform=\"translate(30 40)\"><text fill=\"#a89a85\" font-size=\"11\" style=\"font-family:var(--font-manrope),sans-serif\">TO DO</text><rect y=\"16\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"30\" width=\"50\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"44\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"58\" r=\"6\" fill=\"#d9c9ae\"/><rect y=\"86\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"100\" width=\"59\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"114\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"128\" r=\"6\" fill=\"#B86A47\"/><rect y=\"156\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"170\" width=\"68\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"184\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"198\" r=\"6\" fill=\"#d9c9ae\"/></g><g transform=\"translate(150 40)\"><text fill=\"#a89a85\" font-size=\"11\" style=\"font-family:var(--font-manrope),sans-serif\">DOING</text><rect y=\"16\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"30\" width=\"63\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"44\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"58\" r=\"6\" fill=\"#B86A47\"/><rect y=\"86\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"100\" width=\"72\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"114\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"128\" r=\"6\" fill=\"#d9c9ae\"/></g><g transform=\"translate(270 40)\"><text fill=\"#a89a85\" font-size=\"11\" style=\"font-family:var(--font-manrope),sans-serif\">DONE</text><rect y=\"16\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"30\" width=\"76\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"44\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"58\" r=\"6\" fill=\"#d9c9ae\"/><rect y=\"86\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"100\" width=\"85\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"114\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"128\" r=\"6\" fill=\"#B86A47\"/><rect y=\"156\" width=\"104\" height=\"58\" rx=\"9\" fill=\"#25201b\" stroke=\"#3a3128\"/><rect x=\"12\" y=\"170\" width=\"58\" height=\"6\" rx=\"3\" fill=\"#EDE6D8\" opacity=\".75\"/><rect x=\"12\" y=\"184\" width=\"40\" height=\"5\" rx=\"2.5\" fill=\"#6b5e50\"/><circle cx=\"88\" cy=\"198\" r=\"6\" fill=\"#d9c9ae\"/></g></svg>",
  "trails": "<svg viewBox=\"0 0 400 300\" preserveAspectRatio=\"xMidYMid slice\"><rect width=\"400\" height=\"300\" fill=\"#1d1a15\"/><path d=\"M-20 30 C 90 0, 170 70, 270 24 S 430 60, 440 30\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 56 C 90 26, 170 94, 270 50 S 430 86, 440 56\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 82 C 90 52, 170 118, 270 76 S 430 112, 440 82\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 108 C 90 78, 170 142, 270 102 S 430 138, 440 108\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 134 C 90 104, 170 166, 270 128 S 430 164, 440 134\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 160 C 90 130, 170 190, 270 154 S 430 190, 440 160\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 186 C 90 156, 170 214, 270 180 S 430 216, 440 186\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 212 C 90 182, 170 238, 270 206 S 430 242, 440 212\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 238 C 90 208, 170 262, 270 232 S 430 268, 440 238\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 264 C 90 234, 170 286, 270 258 S 430 294, 440 264\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M-20 290 C 90 260, 170 310, 270 284 S 430 320, 440 290\" fill=\"none\" stroke=\"#3b3329\"/><path d=\"M50 250 C 100 210, 120 150, 180 160 S 260 90, 300 110 S 350 60, 360 48\" fill=\"none\" stroke=\"#B86A47\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><circle cx=\"50\" cy=\"250\" r=\"7\" fill=\"#1d1a15\" stroke=\"#B86A47\" stroke-width=\"3\"/><circle cx=\"360\" cy=\"48\" r=\"8\" fill=\"#EDE6D8\"/><text x=\"240\" y=\"230\" fill=\"#EDE6D8\" font-size=\"13\" style=\"font-family:var(--font-manrope),sans-serif\">12.4 km · GPX</text></svg>",
  "sky": "<svg viewBox=\"0 0 400 300\" preserveAspectRatio=\"xMidYMid slice\"><rect width=\"400\" height=\"300\" fill=\"#231d18\"/><circle cx=\"290\" cy=\"100\" r=\"74\" fill=\"#B86A47\" opacity=\".18\"/><circle cx=\"290\" cy=\"100\" r=\"44\" fill=\"#d68a5f\"/><text x=\"36\" y=\"130\" fill=\"#EDE6D8\" font-size=\"78\" font-family=\"Georgia,serif\">21°</text><text x=\"40\" y=\"160\" fill=\"#a89a85\" font-size=\"12\" style=\"font-family:var(--font-manrope),sans-serif\">RAPPERSWIL · CLEAR</text><g transform=\"translate(36 200)\"><rect width=\"56\" height=\"62\" rx=\"12\" fill=\"#EDE6D8\" opacity=\".07\"/><text x=\"28\" y=\"24\" text-anchor=\"middle\" fill=\"#a89a85\" font-size=\"10\" style=\"font-family:var(--font-manrope),sans-serif\">MO</text><text x=\"28\" y=\"48\" text-anchor=\"middle\" fill=\"#EDE6D8\" font-size=\"17\" font-family=\"Georgia,serif\">19°</text></g><g transform=\"translate(104 200)\"><rect width=\"56\" height=\"62\" rx=\"12\" fill=\"#EDE6D8\" opacity=\".07\"/><text x=\"28\" y=\"24\" text-anchor=\"middle\" fill=\"#a89a85\" font-size=\"10\" style=\"font-family:var(--font-manrope),sans-serif\">TU</text><text x=\"28\" y=\"48\" text-anchor=\"middle\" fill=\"#EDE6D8\" font-size=\"17\" font-family=\"Georgia,serif\">22°</text></g><g transform=\"translate(172 200)\"><rect width=\"56\" height=\"62\" rx=\"12\" fill=\"#EDE6D8\" opacity=\".07\"/><text x=\"28\" y=\"24\" text-anchor=\"middle\" fill=\"#a89a85\" font-size=\"10\" style=\"font-family:var(--font-manrope),sans-serif\">WE</text><text x=\"28\" y=\"48\" text-anchor=\"middle\" fill=\"#EDE6D8\" font-size=\"17\" font-family=\"Georgia,serif\">17°</text></g><g transform=\"translate(240 200)\"><rect width=\"56\" height=\"62\" rx=\"12\" fill=\"#EDE6D8\" opacity=\".07\"/><text x=\"28\" y=\"24\" text-anchor=\"middle\" fill=\"#a89a85\" font-size=\"10\" style=\"font-family:var(--font-manrope),sans-serif\">TH</text><text x=\"28\" y=\"48\" text-anchor=\"middle\" fill=\"#EDE6D8\" font-size=\"17\" font-family=\"Georgia,serif\">15°</text></g><g transform=\"translate(308 200)\"><rect width=\"56\" height=\"62\" rx=\"12\" fill=\"#EDE6D8\" opacity=\".07\"/><text x=\"28\" y=\"24\" text-anchor=\"middle\" fill=\"#a89a85\" font-size=\"10\" style=\"font-family:var(--font-manrope),sans-serif\">FR</text><text x=\"28\" y=\"48\" text-anchor=\"middle\" fill=\"#EDE6D8\" font-size=\"17\" font-family=\"Georgia,serif\">20°</text></g></svg>"
}

/** Garments that fly into the phone, one per slot. */
export const GARMENTS: Record<string, string> = {
  "jacket": "<svg viewBox=\"0 0 100 100\"><path d=\"M30 8 L42 4 Q50 12 58 4 L70 8 L94 26 L86 46 L76 40 L76 96 L24 96 L24 40 L14 46 L6 26 Z\" fill=\"#B86A47\"/><path d=\"M50 12 V96\" stroke=\"#7a3f26\" stroke-width=\"2\"/><path d=\"M42 4 L50 24 L58 4\" fill=\"none\" stroke=\"#7a3f26\" stroke-width=\"2\"/><rect x=\"30\" y=\"54\" width=\"12\" height=\"10\" rx=\"2\" fill=\"#a65c3c\"/><rect x=\"58\" y=\"54\" width=\"12\" height=\"10\" rx=\"2\" fill=\"#a65c3c\"/></svg>",
  "tee": "<svg viewBox=\"0 0 100 100\"><path d=\"M34 10 Q50 22 66 10 L92 24 L82 44 L72 38 L72 92 L28 92 L28 38 L18 44 L8 24 Z\" fill=\"#EDE6D8\"/><path d=\"M38 12 Q50 22 62 12\" fill=\"none\" stroke=\"#c9bfae\" stroke-width=\"2.5\"/></svg>",
  "pants": "<svg viewBox=\"0 0 100 100\"><path d=\"M26 4 H74 L80 96 H56 L50 34 L44 96 H20 Z\" fill=\"#34333a\"/><path d=\"M26 12 H74\" stroke=\"#24232a\" stroke-width=\"2\"/><path d=\"M50 12 V34\" stroke=\"#24232a\" stroke-width=\"1.5\"/></svg>",
  "shoes": "<svg viewBox=\"0 0 100 60\"><path d=\"M6 22 Q8 8 22 8 L34 8 Q38 20 52 22 L80 28 Q96 32 96 44 L96 50 L6 50 Z\" fill=\"#f4efe6\"/><path d=\"M6 44 H96 V52 Q96 56 92 56 H10 Q6 56 6 52 Z\" fill=\"#B86A47\"/><path d=\"M30 14 L40 22 M36 12 L46 21\" stroke=\"#c9bfae\" stroke-width=\"2\"/></svg>",
  "bag": "<svg viewBox=\"0 0 100 100\"><path d=\"M34 34 Q34 10 50 10 Q66 10 66 34\" fill=\"none\" stroke=\"#8a6a4f\" stroke-width=\"5\"/><path d=\"M18 34 H82 L76 94 H24 Z\" fill=\"#a98463\"/><path d=\"M18 34 H82\" stroke=\"#8a6a4f\" stroke-width=\"3\"/></svg>"
}

/** Where each garment lands on the phone board (fractions of the board) and where it flies in from. */
export const SLOTS = [
  {
    "k": "jacket",
    "x": 0.02,
    "y": 0.02,
    "w": 0.52,
    "h": 0.46,
    "from": {
      "x": -900,
      "y": -380,
      "rotate": -50
    }
  },
  {
    "k": "tee",
    "x": 0.5,
    "y": 0.05,
    "w": 0.46,
    "h": 0.38,
    "from": {
      "x": 900,
      "y": -420,
      "rotate": 45
    }
  },
  {
    "k": "pants",
    "x": 0.14,
    "y": 0.46,
    "w": 0.4,
    "h": 0.52,
    "from": {
      "x": -760,
      "y": 460,
      "rotate": 35
    }
  },
  {
    "k": "bag",
    "x": 0.6,
    "y": 0.4,
    "w": 0.32,
    "h": 0.3,
    "from": {
      "x": 820,
      "y": 120,
      "rotate": -40
    }
  },
  {
    "k": "shoes",
    "x": 0.54,
    "y": 0.74,
    "w": 0.42,
    "h": 0.22,
    "from": {
      "x": 640,
      "y": 520,
      "rotate": 30
    }
  }
] as const

export const HANGER = "<svg class=\"hook\" viewBox=\"0 0 60 70\" aria-hidden=\"true\"><path d=\"M30 34 V22 C30 14 40 14 40 8 C40 2 34 0 30 0 C26 0 22 3 22 7\" fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M30 34 L4 62 Q2 66 6 66 H54 Q58 66 56 62 Z\" fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"3\" stroke-linejoin=\"round\"/></svg>"
