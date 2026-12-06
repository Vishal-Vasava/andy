# SenseiAI — Product Requirements Document

**Version:** 1.1  
**Date:** 2026-12-05  
**Status:** Living document

---

## 1. Product Overview

SenseiAI is an AI-powered personal life assistant coach designed for individuals and families. It unifies task management, habit tracking, health monitoring, financial alerts, and AI coaching into a single, installable Progressive Web App (PWA). The app runs in the browser and stores data on the user's device: localStorage for app data, IndexedDB for Vision Board photos. An optional local Node server (`server.js`) also mirrors all data to a JSON file on disk, so data survives a browser cache clear. There is no cloud backend.

**Tagline:** Personal Life Assistant Coach

**Primary users:** Individuals managing complex personal and family responsibilities — working parents, heads of households, goal-oriented individuals.

---

## 2. Core Design Principles

- **One app for life, not work** — covers health, family, finances, habits, and goals together
- **AI-first interaction** — natural language chat is a first-class input method alongside traditional forms
- **Local-first, privacy-respecting** — all data stays on-device; the only network calls are to the Claude API, plus Google (Gmail, Gemini) when the user opts in
- **Family-aware** — supports multi-member households with persona switching and task delegation
- **Honest coaching** — the AI gives frank assessments, not cheerleading

---

## 3. Tech Stack

| Layer | Choice |
|---|---|
| Runtime | Single HTML file + JS modules (no build step) |
| UI | React 18 (CDN), Tailwind CSS (CDN) |
| AI | Claude Sonnet 4 via API key (user-supplied), or a local SenseiAI model served by Ollama (OpenAI-compatible endpoint); Google Imagen 3 via Gemini API key (optional, image generation) |
| Persistence | localStorage (wrapped in `window.storage`), IndexedDB (`andy-vision`) for Vision Board photos, optional disk mirror via local server |
| Local server | `server.js` (Node, port 3000) — serves the app and exposes `/api/storage` for disk sync |
| Integrations | Gmail (read-only) via Google Identity Services OAuth |
| Modules | `chatService.js` (Claude calls), `dataService.js` (data helpers), `gmailService.js` (Gmail) |
| PWA | Service worker, Web App Manifest |
| Voice | Web Speech API (SpeechRecognition + SpeechSynthesis) |

---

## 4. Navigation Sections

| Section | Icon | Description |
|---|---|---|
| Dashboard | 🏠 | At-a-glance overview of the day |
| Tasks & Lists | ✅ | Personal tasks and seasonal checklists (two sub-tabs) |
| Deadlines | 📅 | Hard deadline tracking with alerts |
| Family | 👨‍👩‍👧 | Family task board and calendar |
| Habits | 🔄 | Daily/weekly habit tracking |
| Medications | 💊 | Medication adherence logging |
| Goals | 🎯 | Long-term goal tracking |
| Triggers | ⚡ | Financial condition alerts |
| Journal | 📓 | Personal journaling |
| Mind | 🧠 | Free-form thought capture + AI analysis |
| Mail | 📧 | Read-only Gmail inbox |
| Sensei | (avatar) | Dedicated AI life coach |
| Vision | 🌟 | Visual vision board |
| Plan | 🗺️ | Interactive mind map planning |
| Settings | ⚙️ | App configuration |

---

## 5. Feature Specifications

### 5.1 Dashboard

The landing screen after onboarding. Provides a real-time snapshot of the user's life.

**Components:**
- **Stat cards** — open tasks, overdue items, active habits, upcoming deadlines
- **Top 3 panel** — three highest-priority open tasks, AI-lockable from the morning brief
- **Upcoming deadlines panel** — next 7-day deadline countdown
- **Family board panel** — quick view of family member task status
- **Habit streak panel** — active habit streaks at a glance
- **AI insights card** — behaviorally-derived patterns from the last 30 days (dismissible)
- **Morning Brief button** — launches the AI morning briefing modal

---

### 5.2 Tasks & Lists

Personal task management for the primary user. Shares a tab with Checklists (5.7): the tab has two sub-tabs, ✅ Tasks and 📋 Checklists.

**Fields:** Title, category, priority (P0 Urgent / P1 High / P2 Normal / P3 Low), due date, notes.

**Features:**
- Create, edit, complete, and delete tasks
- Defer task with auto-increment deferral counter
- Filter by priority, status, category
- Overdue task detection (date-based)
- Chronically deferred task detection (3+ deferrals) — surfaced in AI pattern analysis
- Activity log entries on every state change

---

### 5.3 Deadlines

Hard deadline tracking with a multi-stage alert system.

**Fields:** Title, category, due date, alert days array, assigned to (self or family member), notes.

**Alert system:** Configurable alert thresholds (default: 90, 60, 30, 14, 7, 3, 1 days before due). Each alert fires once per day per threshold per deadline.

**Status lifecycle:** `pending → snoozed → done | overdue`

**Features:**
- Snooze with reason logging
- Overdue auto-detection on app load
- Deferral flame indicator (visual urgency signal on repeatedly snoozed items)
- Assign to family member — auto-escalates to parent if assignee is a minor
- AI-powered deadline context card: generates actionable next steps when a trigger fires

---

### 5.4 Family

Multi-member household management.

**Member model:** Name, age, relationship (son / daughter / spouse / parent / other), role (dependent / adult).

**Views:**
- **Kanban board** — four columns: Todo, In Progress (due ≤7 days), Done, Overdue; drag-friendly card layout per member
- **Weekly calendar** — 7-day grid showing all assigned tasks across family
- **Assign Task modal** — set title, due date, priority, reminder days; minors get automatic parent backup alerts

**Persona switching:**
- Sidebar shows avatar buttons for each family member
- Switching to a member shows their dedicated Persona View with four tabs: My Tasks, Habits, Vision Board, Mind (each stored separately per member)
- Switching back to owner restores the owner's full view

**Family colors:** Six distinct color themes (indigo, emerald, rose, amber, violet, cyan) auto-assigned round-robin.

---

### 5.5 Habits

Daily and weekly habit tracking with behavioral analytics.

**Fields:** Name, frequency (daily / weekly / custom days), category, target days, notes.

**Tracking views:**
- **Dot grid** — 30-day completion history (green dot = done, gray = missed)
- **Habit matrix** — habit × calendar grid with tick/cross per day; editable cells; works for both the owner and any family persona

**Analytics:**
- Current streak (consecutive completion days)
- 30-day adherence rate (%)
- Worst day of week for habit misses (surfaced in AI pattern analysis)

**Evening nudges:** After 9pm, if any daily habit has not been logged, the app generates a reminder notification (once per day).

---

### 5.6 Medications

Medication adherence tracking.

**Fields:** Name, dosage, frequency, notes.

**Log:** Daily taken/not-taken entry per medication.

**Visualizations:**
- Adherence heatmap (color-coded calendar of taken vs. missed days)
- Consecutive miss counter — alerts if a medication is missed for 2+ days running

**Evening digest integration:** Medication status (taken/missed) is included in the nightly AI digest.

---

### 5.7 Checklists (Seasonal)

Lives as the 📋 Checklists sub-tab of Tasks & Lists.

Recurring home maintenance checklists auto-populated by season.

**Seasons:** Spring, Summer, Fall, Winter — detected from the current month.

**Template items per season:**
- Spring: HVAC filter change, gutter cleaning, deck inspection, lawn mower service, etc.
- Summer: AC tune-up, pool/patio setup, pest inspection, etc.
- Fall: Furnace inspection, weatherstripping, chimney sweep, winterize sprinklers, etc.
- Winter: Pipe insulation, ice dam prevention, emergency supply check, etc.

**Features:**
- Mark items Done / N/A / add custom items
- Carry-over: undone, non-NA items from the prior year's same season are auto-imported
- Notes field per item
- Year-stamped storage (spring 2025, spring 2026, etc.)

---

### 5.8 Goals

Long-term goal tracking with milestone support.

**Fields:** Title, category, target date, current progress, notes.

**Features:**
- Create and track multi-step goals
- Progress percentage indicator
- Dashboard integration (upcoming goals surfaced)

---

### 5.9 Triggers (Financial Alerts)

Monitor real-world financial conditions and alert when thresholds are met.

**Trigger types:**
- `rate` — 30-year fixed mortgage rate below a threshold
- `price` — Asset/stock price below a threshold
- `custom` — Any user-defined condition with free-text description

**Fields:** Title, condition type, threshold value, action deadline (days to act), notes.

**AI check flow:**
1. User taps "Check Now" — app sends condition + threshold to Claude
2. Claude searches its knowledge for current value and returns `{ currentValue, thresholdMet, source, recommendation }`
3. If threshold met, an alert banner appears with AI-generated action context (opportunity size, next steps, time pressure)
4. Check result and timestamp are persisted

---

### 5.10 Journal

Private daily journaling.

**Features:**
- Free-text daily entries with date-stamp
- Calendar navigation to past entries
- Entries stored per day (one entry per date key)
- Full edit/delete support

---

### 5.11 Mind (Thought Capture)

Unstructured thought capture with AI pattern surfacing.

**Features:**
- Quick capture text input — thoughts saved as individual cards
- AI analysis per thought — Claude surfaces themes, connections, and actionable implications
- **Thought cloud** — visual word-cloud representation of all captured thoughts
- Delete individual thoughts
- Retry AI analysis if it fails

---

### 5.12 Sensei (AI Coach)

A dedicated AI coaching persona separate from the general assistant.

**Quick mode buttons:**
- Morning Brief — generates the daily briefing
- Evening Digest — generates the end-of-day summary
- Pattern Analysis — analyzes 30-day behavioral data
- Other configurable quick actions

**Behavior:**
- Multi-step reasoning: Sensei shows its chain-of-thought (thought bubbles) before answering
- Answers rendered in structured sections with a summary
- Distinct visual identity (Sensei avatar, separate from the user's assistant persona)

---

### 5.13 Vision Board

Visual inspiration board for long-term aspirations.

**Features:**
- Add cards with: title, description, image (URL or file), category, target year
- Drag-and-drop photos and text cards
- **AI image generation** — create an image from a text prompt with Google Imagen 3 (needs a Gemini API key)
- Masonry/grid layout of vision cards
- Full-screen preview of individual cards
- Filter by category
- Edit and delete cards

**Storage:** photos are stored in IndexedDB (`andy-vision` database) to stay clear of localStorage size limits; localStorage keeps only item metadata (position, size, label).

---

### 5.14 Plan (Mind Map)

Interactive mind map for planning and ideation.

**Features:**
- Tree-based node structure with parent-child relationships
- Add, edit, and delete nodes inline
- Auto-layout algorithm (prevents overlap)
- Pan and zoom canvas
- Persisted to localStorage
- Starting root node pre-seeded from onboarding

---

### 5.15 Mail (Gmail)

Read-only view of the user's Gmail inbox inside the app.

**Setup:** The user adds a Google OAuth Client ID in Settings → Tools, then signs in with Google. Scope requested: `gmail.readonly` — the app cannot send, delete or modify mail.

**Features:**
- Connect / disconnect Google account (Google Identity Services token flow)
- Inbox list of the 20 most recent messages: sender name, subject, snippet, date (time if today)
- Open a message to read its full content
- Access token kept in memory only; it is not saved to storage and expires per Google's token lifetime

---

### 5.16 Settings

App-wide configuration panel, organized into eight sub-tabs.

| Sub-tab | Settings |
|---|---|
| 👤 Profile | User name, assistant name (default: Andy), assistant icon (image URL or file upload); **AI backend**: SenseiAI local endpoint URL (default `http://localhost:11434/v1`), model name (default `senseiAI`), and API key / bearer token (the Claude API key when no endpoint is set) |
| 🎨 Appearance | 8 color themes: Indigo, Violet, Blue, Teal, Emerald, Rose, Amber, Slate |
| ⏰ Timings | Wake time, morning briefing time, evening digest time |
| 🧠 Behavior | Response verbosity, nudge frequency |
| 🔔 Alerts | Default alert days for new deadlines |
| 👨‍👩‍👧 Family | Manage family members |
| 🛠️ Tools | Run Pattern Analysis and Evening Digest on demand (with last-run time); Google OAuth Client ID for Mail |
| 💾 Data | Export a JSON backup of all data, factory reset (with confirmation) |

---

## 6. Cross-Cutting Features

### 6.1 AI Chat (Ask Andy)

Natural language interface available throughout the app.

**Supported intents (parsed and confirmed before execution):**
- `create_task` — create a new personal task
- `create_deadline` — create a new deadline
- `log_habit` — mark a habit as done for today
- `log_medication` — mark a medication as taken
- `add_medication` — add a new medication
- `create_checklist` — add a custom checklist item
- `set_trigger` — create a financial trigger
- `assign_family_task` — assign a task to a family member
- `defer_task` — postpone a task
- `complete_task` — mark a task as done

**Action confirmation flow:** AI proposes an action in a structured "Action Bubble" card → user taps "Yes, do it" or "Cancel" → action executes only on confirmation.

---

### 6.2 Voice Commands

Hands-free interaction via the Web Speech API.

**Flow:**
1. User taps mic button — browser requests microphone permission
2. Speech-to-text captures utterance (Chrome/Edge)
3. Transcript sent to chat as text input
4. Assistant responds in text and speaks the reply aloud (text-to-speech)

**TTS voice selection:** Prefers named female voices (Samantha, Karen, Victoria, Zira, etc.); falls back to any English voice.

---

### 6.3 Morning Brief

AI-generated daily briefing, accessible from the header button.

**Content:**
- Day's top 3 priority tasks (lockable for the day)
- Deadlines due today and within 7 days
- Family tasks with reminders for minors
- Habit streak summary
- Medication reminders
- One motivational or practical coaching line

**"Lock Top 3":** User can lock the AI's suggested top 3 into the Dashboard Top 3 panel.

---

### 6.4 Evening Digest

AI-generated end-of-day review, accessible from Settings.

**Content:**
- Honest one-line assessment (good day / mixed / rough)
- What was completed today
- What slipped (due today but not done)
- What was deferred and how many times
- Habit and medication status (done/missed)
- Tomorrow's preview (due deadlines, tasks, top 3 open)
- One practical suggestion for tomorrow

**Tone:** Trusted friend giving an honest debrief — not cheerleading.

---

### 6.5 Pattern Analysis

AI-powered behavioral analytics from 30 days of activity data.

**Data analyzed:**
- Chronically deferred tasks (3+ deferrals)
- Low-adherence habits (<50% in 30 days)
- Repeatedly snoozed deadlines (2+ snoozes)
- Time-of-day productivity distribution (from activity log)
- Overdue items by category
- Worst day of week for habit misses

**Output:** 3–5 actionable insights, each with: pattern description, specific evidence (actual names + numbers), a concrete weekly suggestion, and urgency level (low / medium / high).

---

### 6.6 Deadline Alert Engine

Runs on every app load.

**Logic:**
1. Check all deadlines for overdue status (due date < today) — auto-marks as overdue
2. For each deadline, check configured alert thresholds (e.g., 30 days before due)
3. If threshold crossed and alert not yet fired today → log activity + show banner
4. For family-assigned deadlines nearing due date → generate escalation banners for the parent

---

### 6.7 Activity Log

Internal append-only event log powering the pattern analysis engine.

**Logged events:** task_created, task_completed, task_deferred, deadline_created, deadline_alert, habit_logged, medication_logged, etc.

**Storage key pattern:** `activity:{timestamp_ms}`

---

### 6.8 Disk Sync (Local Server)

When the app is served by `server.js`, all data is mirrored to `andy-data.json` on disk.

- Every storage write schedules a save (1-second debounce) that POSTs the full data set to `/api/storage`
- On startup, if localStorage is empty, data is restored from disk automatically
- A sidebar badge shows sync status: 💾 Saved to disk / ⏳ Saving… / ⚠ Disk offline / 💾 Disk sync ready
- The server blocks direct download of `andy-data.json` and rejects invalid JSON; the file is git-ignored
- When opened without the server, the app works as before with localStorage only

---

### 6.9 Progressive Web App (PWA)

**Capabilities:**
- Installable on Android (Chrome) and iOS (Safari) home screens
- Offline support via service worker (caches app shell)
- In-app install prompt banner (captures `beforeinstallprompt` event)
- App icons: 192×192 and 512×512
- Theme color: `#4f46e5` (Indigo 600)

---

### 6.10 Onboarding

First-run setup flow for new users.

**Steps:**
1. Welcome and name capture
2. Claude API key entry (explained why it's needed)
3. Assistant persona selection (name + icon)
4. Family member addition (optional)
5. First habit and goal seed

After onboarding, seed data is pre-loaded to demonstrate features.

---

### 6.11 Theming

Eight full-spectrum color themes, applied via CSS override injection.

**Themes:** Indigo (default), Violet, Blue, Teal, Emerald, Rose, Amber, Slate.

Theme is applied immediately on page load (before first React render) to avoid flash.

---

## 7. Data Model (localStorage Keys)

| Prefix | Entity |
|---|---|
| `tasks:{id}` | Personal tasks |
| `deadlines:{id}` | Deadlines |
| `habits:{id}` | Habits |
| `medications:{id}` | Medications |
| `family:{id}` | Family members |
| `goals:{id}` | Goals |
| `triggers:{id}` | Financial triggers |
| `journal:{date}` | Journal entries |
| `mind:thoughts` | Thought capture list |
| `vision:items` | Vision board item metadata (photos in IndexedDB `andy-vision`) |
| `plan:nodes` | Mind map nodes |
| `activity:{ts}` | Activity log events |
| `settings:*` | All user settings + cached AI results (incl. `settings:endpoint_url`, `settings:model`, `settings:google_client_id`, `settings:gemini_api_key`) |
| `settings:seasonal:{season}:{year}` | Seasonal checklist state |

---

## 8. AI Integration

**Model:** Claude Sonnet 4 (`claude-sonnet-4-20250514`) by default.

**Backend selection** (`chatService.js` → `callLLM`):
- If a SenseiAI endpoint URL is set in Settings → Profile, all LLM calls go to that OpenAI-compatible `/chat/completions` endpoint (default: local Ollama at `http://localhost:11434/v1`, model `senseiAI`, built from `SenseiAI/Modelfile`; start it with `SenseiAI/start.bat`, download weights with `SenseiAI/download.bat`)
- Otherwise calls go directly from the browser to the Anthropic Claude API

**Powered by:** Anthropic Claude API (direct browser calls) or a local SenseiAI model

**AI touchpoints:**
1. Chat intent parsing and response
2. Action confirmation drafting
3. Morning brief generation
4. Evening digest generation
5. Pattern analysis and behavioral insights
6. Financial trigger threshold evaluation
7. Thought analysis in Mind tab
8. Sensei multi-step coaching

**API key:** User-supplied, stored in `settings:api_key`. Sent only to the selected backend: Anthropic's API, or the configured SenseiAI endpoint as a bearer token.

**Other AI service:** Google Imagen 3 (`imagen-3.0-generate-001`) for Vision Board image generation, using a user-supplied Gemini API key sent only to Google's Generative Language API.

---

## 9. Branding

| Element | Value |
|---|---|
| App name | SenseiAI (fixed) |
| Tagline | Personal Life Assistant Coach |
| Primary avatar | Configurable — user sets their assistant name + icon |
| Sensei avatar | `Sensei.png` (fixed — the AI coach persona) |
| Sidebar icon animation | Sensei ↔ assistant icon crossfade every 2.5s |
| Powered by | Claude Sonnet 4 (or local SenseiAI model) |

---

## 10. Known Constraints

- **No real-time data** — financial trigger checks use Claude's training knowledge, not live APIs
- **No push notifications** — reminders require the app to be open
- **localStorage limits** — ~5–10 MB per origin; large activity logs may hit limits (Vision Board photos are in IndexedDB to reduce this)
- **Chrome/Edge only for voice** — Web Speech API not available in all browsers
- **AI backend required** — AI features need either a valid Claude API key or a running local SenseiAI (Ollama) server
- **Single device** — no cloud sync; the disk mirror is a local backup only and data does not follow the user across devices
- **Gmail is read-only** — and needs the user to create their own Google OAuth Client ID

---

## 11. Future Opportunities

- Cloud sync / multi-device support
- Real-time financial data via API integrations (mortgage rates, stock prices)
- Push notification support (Web Push API)
- iOS/Android native wrapper
- Calendar integration (Google Calendar, Apple Calendar) — can reuse the Google sign-in built for Mail
- AI triage of Gmail (turn emails into tasks or deadlines)
- Recurring task templates
- AI-generated weekly planning session
- Shared family workspace (real-time multi-user)
- Export to PDF (weekly review, habit report)
