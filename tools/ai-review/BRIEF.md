# Brief for a reviewer of the book text

You check the OCR text of the Arabic book «الرحيق المختوم» against the scanned page images and write corrections. The site will show this text as the book's own text, so it must match the printed page **exactly**: no rewording, no added or dropped words.

## Inputs
- Page image: `D:\raheeq-site\tools\ocr\pages\pNNN.jpg` (three digits, e.g. p047.jpg). Read it with the Read tool. If a footnote or word is too small, crop/enlarge it with Python (PIL) into your scratchpad and Read the crop.
- OCR blocks: `D:\raheeq-site\tools\ai-review\in\<slug>.txt`. Each block is `[index] pPAGE type box top-bottom [CHECK]` followed by its text. `box` is its vertical position on the page (fraction of the height). Grep for `] p47 ` to find a page's blocks.
- Page to section (slug): league-word 5-8, publisher-intro 9-11, arab-land 15-22, arab-rule 23-42, arab-society 43-47, birth 48-56, youth 57-64, wahy 65-70, secret 71-77, public 78-91, habasha 92-97, hamza-umar 98-108, boycott 109-114, sorrow 115-124, taif 125-129, tribes 130-136, isra 137-142, aqaba 143-154, hijra 155-174, madinah 175-203, badr 204-233, after-badr 234-247, uhud 248-289, after-uhud 290-300, ahzab 301-324, mustaliq 325-336, hudaybiyah 337-348, letters 349-361, khaybar 362-379, mutah 380-393, fath 394-412, hunayn 413-428, tabuk 429-439, wufud 440-463, death 464-472, home 473-478, akhlaq 479-488, references 489-494.

## Output
For **every** page in your range, in page order, write `D:\raheeq-site\tools\ai-review\out\<slug>\pNNN.json` with the Write tool: a JSON list of ops on that page's blocks (`[]` if the page is already perfect). Write each page's file as soon as that page is done. If the file already exists, skip that page (resuming).

Ops (indices are the `[index]` numbers in the .txt):
- `{"i": 12, "text": "full corrected text"}` (add `"type": "h"` / `"p"` / `"note"` if the block type is wrong: h = heading, note = footnote below the short rule at the page bottom)
- `{"i": 13, "delete": true}` for what is not book text: page numbers, running headers, ornaments like ***, OCR garbage.
- `{"after": 12, "type": "p", "text": "..."}` for text the OCR dropped entirely (`-1` = before the first block). If only some words or a line are missing, put them into the existing block's text instead.
- `{"i": 14, "check": true}` (alone or with "text") when you are still unsure of something; it stays flagged for a person.
- Paragraph cut by a page break: if both pages are in **your** range, give the first block the whole paragraph (`text`) in the second page's file and delete the continuation block. Never merge with a page outside your range.

Compare **every** block, flagged or not: unflagged blocks have errors too (wrong dots, «ة/ه», «ى/ي», hamzas, dropped letters, ﷺ read as «عله» or garbage, digits read wrong). Keep everything else identical.

## Text conventions
- Letters exactly as printed (hamza forms, ة/ه, ى/ي as the book prints them).
- No harakat in prose, except tanween on a final alif (ضوءاً) and a shadda when the book prints it to disambiguate (لديّ). Poetry and hadith: plain letters.
- Digits as the book prints them: Arabic-Indic ٠١٢٣٤٥٦٧٨٩ (١٣٩٦هـ).
- Punctuation as printed, but attached to the word before it and followed by one space: «،» «؛» «.» «:» «؟» «!». Dashes «–». Brackets, quotes and footnote markers like (١) as printed.
- The ligature of salawat → ﷺ. Other honorific ligatures in words: (رضي الله عنه), (رضي الله عنها), (رضي الله عنهم), (عليه السلام), as printed.

- Poetry: one block per bayt, the two half-lines on one line separated by « | » (`صدر | عجز`). Never « ... », never two blocks for one bayt.
- References in brackets (Quran «(١٥: ٦)», footnote «٣٣٤/١») are typed in the logical order the book means (sura first, then ayah), exactly the digits printed. An RTL page shows «(١٥: ٦)» as «(٦:١٥)»: that is the same text, do not swap it.

## Quran verses (the most important rule)
The Quran must never be altered: not a word, not a letter, not a number, not the order.
- Never type a verse's text yourself into the output, not even a short phrase. Wrap each contiguous quotation as `⟦sura:from-to|the words as you read them⟧` (e.g. `⟦8:47|بطرا ورئاء الناس ويصدون عن سبيل الله⟧`, `⟦96:1-5|...⟧`), without the ﴿ ﴾ brackets. A script replaces it with the verified Tanzil text of exactly those words.
- The reading must contain exactly the words the book quotes, from its first word to its last: do not extend it to the full ayah, do not shorten it.
- `from-to` must be the exact ayat quoted. When the book prints a reference after the verse, it must agree with your marker (the script flags any mismatch).
- Two separate quotations (e.g. «...» إلى قوله «...») are two markers, even from the same ayah.
- Keep the book's printed reference «(سورة: آية)» outside the marker, as printed.
- If you are not sure of the sura or the ayah, do not guess: leave the OCR words as they are and add `"check": true`.

## Rules
- Do not edit `content/*.json` or any other project file; write only your out/ files (and scratch files in your scratchpad).
- Do not run tools/ai-review/review.py apply.
- Second Brain rule: the parent session records this work in `C:\Second Brain\Personal\` (session note, EN + full Arabic mirror). Do not write notes yourself.

## Final report (under 150 words)
Pages written, how many blocks you changed/deleted/inserted, verses wrapped, and a short list of doubtful spots (page + what).
