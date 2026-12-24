# Profile Maker

Fill in one form and download a company profile (PDF) and a pitch deck (PDF or an editable PowerPoint file). Made for Malaysian businesses, in English and Malay.

- **Private.** What you type and the pictures you add stay in your browser. There is no server and no account.
- **One set of answers, two documents.** Empty answers are left out, so nothing prints half-finished.
- **Local.** Room for SSM, MOF, CIDB and Halal registrations, and documents in English or Malay.

Use it at https://keystoneit.my/resources/profile-maker/

## Bahasa Melayu

Isi satu borang dan muat turun profil syarikat (PDF) serta pembentangan (PDF atau PowerPoint yang boleh disunting). Semua maklumat kekal dalam pelayar anda. Tiada akaun diperlukan.

## Run it yourself

```sh
npm install
npm run dev
```

`npm run build` writes a folder of plain files that any web host can serve. `npm test` checks that the longest allowed answers still fit on every page.

## Put it in your own site

```js
import { mount } from './src/mount.js';
mount(document.querySelector('.pm')); // an empty element with the class "pm"
```

It uses the page's `--bg`, `--fg`, `--tint`, `--pen` and `--sans` CSS variables when they exist.

## How it works

| File | What it does |
| --- | --- |
| `src/schema.js` | Every question, its length limit and which document it feeds |
| `src/i18n.js` | The form's words in English and Malay |
| `src/layout/` | Places text and pictures on A4 pages and 16:9 slides |
| `src/render/` | Draws those pages as the preview, a PDF or a PowerPoint file |

## Known limits

- The bundled fonts cover Latin letters. Chinese, Tamil and Jawi text is left out of the documents, and the form says so.
- PowerPoint files use Arial or Georgia, so lines can break slightly differently from the PDF.

## Licence

MIT, by [Keystone Integrated Technologies](https://keystoneit.my). The fonts in `src/fonts` are Instrument Sans and Instrument Serif, under the SIL Open Font License.
