# Mansarifati Spending Compass

Build the UI/UX for Mansarifati (منصرفاتي), a polished Arabic-first expense tracking app inspired by a native Android experience. Use RTL layout by default and Sudanese context. The core workflow: user shares a Bank of Khartoum Bankak transfer receipt/image or transfer message, the app helps extract transaction details, categorizes the expense, and saves it. The app must be designed for offline-first use, but do not pretend real OCR, bank integrations, or sync are implemented unless they actually are; use realistic demo data and clearly separated service boundaries.

Product and UX requirements:
- App name: منصرفاتي / Mansarifati.
- Primary language Arabic, RTL, with a simple Arabic/English toggle in settings if feasible.
- Visual direction: modern, premium, calm personal-finance product; clean light theme, deep forest/emerald accent, neutral warm-gray surfaces, restrained borders, excellent Arabic typography (Cairo or IBM Plex Sans Arabic), Lucide icons only (no emoji), mobile-first responsive layout that also works on desktop.
- Native-app feel: bottom navigation on mobile and a compact side navigation on desktop.
- Main navigation: الرئيسية، العمليات، التصنيفات، التقارير، الإعدادات.
- Dashboard: total spending for the current month, transaction count, comparison against previous period, simple spending trend chart, category breakdown, recent transactions, quick-add action, and a prominent “شارك إيصال بنكك” / “إضافة مصروف” action.
- Transaction list: search, date filter, category filter, payment/source labels, amount in SDG, category icon, empty/loading/error states, and clear transaction details.
- Add expense flow: manual entry with amount, title/merchant, date, category, optional notes, and payment method. Include a “شارك إيصال بنكك” entry point / upload-dropzone UI for receipt image or pasted transfer text. Create a review-and-confirm screen/state for extracted data; any extraction must be clearly demo/mock unless real OCR is implemented.
- Categories: useful defaults such as groceries, transport, bills, health, education, food, shopping, family, and other; allow adding/editing categories in UI.
- Reports: monthly trends, category totals, date range selection, visual charts, and a simple understandable spending summary.
- Settings: currency SDG by default, language, theme, privacy, local data/offline status, export data UI, and app info.
- Offline-first UX: visible offline/online indicator and sync state where appropriate; explain that local data remains available offline. UI should not falsely claim actual cloud sync or encryption without implementation.
- Seed coherent sample transactions using SDG, realistic Sudanese merchant labels and dates; clearly demo data.
- Functional interactions: navigation changes pages; filters and search work on sample data; add/edit/delete transaction flows work locally in the UI; category management works; charts reflect demo data; settings toggles visibly update state; share/upload action supports selecting a file if available and shows a review UI. Persist demo UI state locally where appropriate, but never store secrets.
- Include accessible contrast, keyboard focus states, labels, validation, confirmation before destructive actions, responsive breakpoints, and useful empty/error states.
- Technical direction: use Lovable default React + TypeScript + Tailwind + shadcn/ui stack; reusable components; no giant monolithic component. Use strict types and keep business logic separate from UI. Build front-end UI/UX first with mock data; do not provision a database unless needed and explicitly justified.
- Make it feel like a real product, not a generic dashboard template. Prioritize visual hierarchy, spacing, mobile ergonomics, clear Arabic labels, and complete primary flows. Build the actual app now, not merely a plan.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mansarifati-spending-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2e1408f6-cb59-4e08-a74e-7449d5cb335f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
