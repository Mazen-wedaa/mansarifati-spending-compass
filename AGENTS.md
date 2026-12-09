<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Receipt import
- OCR runs on-device with tesseract.js (ara+eng) in one lazily-loaded, reused worker (`src/lib/finance/ocr.ts`, browser-only, dynamic import) — no server/cloud OCR.
- Extraction works by value shape (`extractFromLines`), shared by OCR and pasted text, so a single extractor is the one to test and change.
- Only the last 4 digits of a receipt reference are saved; the image and raw OCR text are never stored.
