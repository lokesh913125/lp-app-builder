# LP App Builder

Describe an app in plain words and get a working, shareable web app in seconds. Everything runs in your browser.

## Features

- **Chat to build**: describe an app, then keep chatting to change it. Code streams in live.
- **LP AI (Claude), built in**: works without any key for users. The Claude key lives only on the server (`api/generate.ts`).
- **Multiple AI models**: Claude, Gemini, Groq, DeepSeek and OpenRouter. Bring your own key (stored only in your browser).
- **Demo Engine**: works with no API key at all. Builds from 14 smart templates and understands simple edits (colors, light/dark theme, corner style, text size, app name).
- **Live preview** with desktop, tablet and phone sizes.
- **Visual edit**: click any element in the preview and tell the AI how to change only that part.
- **Screenshot / sketch to app**: attach, paste or drop an image and the AI builds a matching app (Claude, Gemini, OpenRouter).
- **Voice prompts** in English or Hindi.
- **Undo / redo** (`Ctrl+Z`, `Ctrl+Shift+Z`) across versions.
- **Error banner** with one-click "Fix with AI" when your app throws errors.
- **Code editor** with line numbers, Tab indent and `Ctrl+S` to save and run.
- **Version history**: every change is a snapshot you can restore.
- **Console + Fix with AI**: errors from your app show up in the Studio with a one-click fix.
- **Share links + QR code**: the whole app is compressed into a URL. Anyone with the link can open or remix it.
- **Export**: download a single HTML file, open in a new tab or copy the code. Import HTML files too.
- **Projects dashboard** with search, starring, duplicate, delete (with undo) and full backup / restore.
- **Template gallery** with live previews.
- **Command palette** (`Ctrl/⌘ + K`) and light/dark theme.

## Security

Generated apps run in a sandboxed iframe without same-origin access, so they cannot read the builder's storage or your API keys. A small runtime shim gives each app its own private `localStorage`, saved per project.

## Deploying

On Vercel, set the root directory to `app` and the framework to Vite. The `api/` folder becomes a serverless function.

Environment variables (Vercel → Project → Settings → Environment Variables):

| Name | Required | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes, for LP AI | Your Claude API key. Mark it **Sensitive**. Never commit it. |
| `LP_ACCESS_CODE` | no | If set, users must enter this code in Settings to use LP AI. Recommended, so strangers can't spend your credits. |
| `LP_RATE_LIMIT` | no | Requests per IP per hour (default 30). |
| `LP_MODEL` | no | Claude model id (default `claude-opus-5-5`). |

Redeploy after changing environment variables.

## Development

```bash
cd app
npm install
npm run dev      # start dev server
npm run build    # type-check and build to dist/
npm run lint
```

## Structure

```
src/
  App.tsx                 hash router
  pages/                  Landing, Studio, Projects, Templates, Share
  components/app/         app shell: top bar, settings, command palette, previews
  components/ui/          shadcn/ui components
  lib/ai.ts               AI providers and streaming
  lib/demo.ts             offline Demo Engine
  lib/templates.ts        built-in app templates
  lib/runtime.ts          sandbox runtime shim (storage + console bridge)
  lib/share.ts            share-link compression
  lib/storage.ts          projects saved in localStorage
```
