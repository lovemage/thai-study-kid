# Codex task: sticker illustrations for this week's school words (set 3)

You are adding 8 small illustrations to **Thai Sprout** (`D:\thai-sprout`), a Thai alphabet app for children aged 6–8 on iPad. The "This week's words" chapter (`dist/spelling.js`, `dist/spell-app.js`) shows the class spelling list with a picture per word. Three words already have pictures (เรือ `dist/assets/letters/35.webp`, เสือ `dist/assets/letters/40.webp`, วัว `dist/assets/vocab/37-1.webp`); the other seven and one bonus word still show emoji. Make those eight in exactly the same style.

**Do not change any code.** Claude wires the files in afterwards.

## Style

Match the existing stickers. Open several before you start, for example `dist/assets/vocab/1-1.webp`, `dist/assets/vocab/37-1.webp`, `dist/assets/vocab/2-1.webp`, `dist/assets/letters/35.webp`, and the target look `midjourney/u3485956878_iPad_app_lesson_screen_for_kids_a_big_rounded_cre_…_3.png`. The process notes from the earlier batch are in `output/vocab/README.md` (grid generation with the built-in image_gen, then splitting by alpha outline). Reuse that approach.

- Korean sticker / kawaii: chunky rounded shapes, soft clay-like shading with a gentle top highlight, small dot eyes and blush cheeks where it fits, friendly and calm.
- **Thick white die-cut border** around the whole subject (about 4% of the width). No drop shadow.
- Warm pastel palette; no pure black outlines.
- One subject per image, centred, filling about 80% of the canvas.
- **No text, letters or numbers** in the picture (the plus sign in `3-b1` is the only symbol allowed).
- Child-safe and friendly. Thai items should look Thai.

## Files

- **WebP, 512 × 512 px, transparent background (alpha), sRGB, quality about 85, under 60 KB each.**
- Save to a new folder `dist/assets/spelling/` with exactly these names:

| File | Thai | English | 中文 | What to draw |
|---|---|---|---|---|
| `3-3.webp` | เกลือ | salt | 鹽 | a cute salt shaker with a small heap of white salt crystals beside it |
| `3-4.webp` | มะเขือ | eggplant | 茄子 | a cute purple eggplant with a green cap |
| `3-5.webp` | บัว | lotus | 蓮花 | a pink Thai lotus flower in bloom with a round green leaf |
| `3-7.webp` | ตัว | body | 身體 | a whole cheerful child standing, full body from head to feet, arms open wide |
| `3-8.webp` | หัว | head | 頭 | a cute child's head only (face, hair, ears), no body; a small sparkle can point at the head |
| `3-9.webp` | มัว | blurry, foggy | 模糊、霧濛濛 | a soft round sun half hidden behind thick pale fog clouds, clearly hazy and blurry |
| `3-10.webp` | พวก | group (พวกเรา = we) | 一群、我們 | three friendly children standing close together, arms around each other |
| `3-b1.webp` | บวก | plus | 加 | a chunky puffy plus sign sticker in pastel green, with two small round candies on either side |

## Steps

1. Look at the reference stickers and this brief.
2. Generate all eight (one grid is fine), split them, and save the eight WebP files above.
3. Check every file: 512 × 512, alpha present, subject not touching the edge, under 60 KB, no stray fragments of neighbouring stickers.
4. Put the source grid, a contact sheet of the eight results and the prompt you used in `output/spelling/`.
5. Report the file list with sizes and anything you drew differently from the hint, and why.
