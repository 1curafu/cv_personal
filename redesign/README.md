# Redesign: start here

Everything needed to continue the redesign from any account or computer is in this folder.

1. [SPEC.md](SPEC.md): what the site looks like and how it behaves (agreed with Mykhailo).
2. [CONTENT.md](CONTENT.md): confirmed facts for the CV and the site.
3. [PLAN.md](PLAN.md): how it is built, in phases, with a checklist of what is done.
4. [mockups/atelier](mockups/atelier): the approved interactive mockup (v10) and the simple
   version (`boring.html`), with images and sounds.

To open the mockup locally:

```bash
npx serve redesign/mockups/atelier
```

The mockup loads GSAP, Three.js and jsPDF from jsDelivr and the fonts from Google Fonts,
so it needs internet access. The "Ask" and "Print for a company" features use the Claude
artifact runtime and fall back to a template outside it.

## Rules from Mykhailo

- He writes in Russian; answer in Russian.
- Show a mockup and get approval before building something new.
- No purple. Only Cormorant Garamond and Manrope. No pills, chips, kicker labels or bento grids.
- Keep all four languages (EN, DE, RU, UA).
- Never publish address, phone, birth date or references' contact details.
