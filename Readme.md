# PLANNER.AI // Human-Centric Ambient Agentic Scheduler

An advanced full-stack task scheduling and habit cultivation suite powered by an offline-simulated or Gemini-backed AI agent architecture. Designed with a striking, clean, human-centric ambient white and slate dashboard, **PLANNER.AI** leverages multi-user local partitioning to link each user's workspaces directly to their email ID with zero cross-leakage.

```
+---------------------------------------------------------------------------------+
|                                   PLANNER.AI                                    |
|                                                                                 |
|   +-----------------------+   +------------------------+   +----------------+   |
|   |   Agent Terminal      |   |   Work Calendar        |   | Tasks & Habits |   |
|   |                       |   |                        |   |                |   |
|   |  - Prompt input       |   |  - Swimlane visualizer |   | - Priority list|   |
|   |  - Multi-agent traces |   |  - Reserve blocks      |   | - Streak logs  |   |
|   |  - Action undo queue  |   |  - Overlap alarms      |   | - Goal tracker |   |
|   +-----------+-----------+   +-----------+------------+   +--------+-------+   |
+---------------+---------------------------+-------------------------+-----------+
                |                           |                         |
                +---------------------------+-------------------------+
                                            |  HTTP API (x-user-email Header)
                                            v
                               +------------+------------+
                               |     Express.js Server   |
                               |        (Port 3000)      |
                               +------------+------------+
                                            |
                         +------------------+------------------+
                         |                                     |
                         v                                     v
           +-------------+-------------+         +-------------+-------------+
           |    Local Database Store   |         |      Google Gemini API    |
           |     `_db_store.json`      |         |      (`gemini-3.5-flash`) |
           |  (Partitioned by Email)   |         |      (Smart orchestrator) |
           +---------------------------+         +---------------------------+
```

---

## 🚀 Tech Stack Overview

| Layer | Technology | Selection Rationale |
| :--- | :--- | :--- |
| **Frontend Runtime** | React 18+ & TypeScript | Strong structural type safety, robust state composition, and predictable rendering pipelines. |
| **Bundling & Dev** | Vite | Ultra-fast Hot Module Replacement (HMR) simulation, clean production asset builds, and rapid loading. |
| **Styling Paradigm** | Tailwind CSS | Utility-first, expressive responsive layout classes. Custom frosted glass backdrops, border gradients, and gorgeous typographic hierarchies. |
| **Icons Library** | Lucide React | High-legibility, standard, clean SVG geometric outline vectors. |
| **Backend Service**| Express.js & tsx | Fast modular JSON endpoints serving both static UI shells and full-stack API proxy routes on Port 3000. |
| **Database Store** | Local Partitioned JSON Store (`_db_store.json`) | Durable local state synchronization with standard CJS operations, zero-config overhead, and immediate local portability. |
| **AI Processing** | Google GenAI SDK (`@google/genai`) | Streamlined orchestration, task dependency modeling, and smart-nudges via Gemini model aliases, backed by a seamless fallback sandbox simulator. |

---

## 🎨 Design Philosophy & Aesthetic Decisions

### 1. The Transition to Human-Centric Design
We consciously departed from blocky, rigid neo-brutalist structures and heavy dark themes to craft a highly polished, clean, and elegant **Ambient White & Slate Theme**:
*   **The Vibe:** A clean, eye-safe, and airy minimalist light palette featuring a soft off-white canvas, sophisticated slate borders (`border-slate-200/80`), subtle indigo accents, and modern hover effects.
*   **Aesthetic Balance:** Rigid borders and dark canvases are replaced with delicate shadow accents (`shadow-sm`), subtle indigo radial backgrounds, and a high-readability typographic layout. The pairing of expressive geometric headings with monospaced indicator tags ensures structured priority parsing without cognitive fatigue.

### 2. Multi-User Secure Partitioning
To transition from a sandbox mockup to a production-ready application, we introduced a robust secure storage mapping engine:
*   **The Challenge:** Multiple users accessing the same hosted dev instance must never view each other's schedules or task pipelines.
*   **The Solution:** An elegant **Auth Matrix** (`/src/components/AuthScreen.tsx`) where users register/sign-in with any email ID. All mail types are permitted and tested against strict email pattern verification regexes.
*   **User Headers:** The app maintains state separation by injecting a custom headers middleware payload `x-user-email` on all outgoing API fetches. The Express server parses this header, lazily initializing an isolated data volume segment for that specific normalized email within `_db_store.json`.

### 3. Tabbed Multi-Screen Workspace Layout
To enhance productivity and prevent cognitive overload, the interface was re-architected into modular, navigatable panels on a single page, avoiding distracting layout reflows:
*   **Agent Terminal Tab:** Direct terminal portal to interact with the planning coordinator, review raw traces, and trigger bulk scheduling. Houses the **Action Queue** where users can safely rollback (undo) bulk schedule or task deferral actions.
*   **Work Calendar Tab:** A fully custom timeline visualizing focus blocks, task-links, and AI-scheduled slots. Includes a neat modal to insert manual calendar blocks.
*   **Tasks & Habits Tab:** Home of the custom priority-scoring matrix. Dynamically computes task urgency, impact, and effort ratings alongside custom habit completion streaks to keep users disciplined.

---

## 🌟 Key Features & Capabilities

### ⚡ Smart Multi-Agent Coordinator (Gemini Proxy)
*   Accepts natural language command strings like:
    *   *"Help me prioritize my overdue tasks"*
    *   *"Insert deep focus blocks for my backend API task tomorrow"*
    *   *"Defer my low-impact tasks to free up my evening"*
*   **Intelligent Fallback:** If API keys are unconfigured, a robust local state simulation engine takes over to resolve task urgency, insert scheduled blocks, and emit notifications, guaranteeing flawless execution without roadblocks.

### 📝 Dynamic Rich-Markdown Text Formatter (`FormattedText`)
*   Fully resolves raw markdown formatting printed by the LLM/simulation layers.
*   Autodetects and formats headers (`##`, `###`), list bullets (`- `, `* `), inline code (`` `code` ``), and bold text (`**text**`) into elegant React nodes natively with no third-party package bulk.
*   Enforces gorgeous typographic rhythm inside agent reasoning loops, actions, results, and speech banners.

### ⏱️ Urgency × Impact Priority Scoring
*   Dynamic background prioritization algorithm:
    $$\text{Priority Score} = \text{Min}\left(100, \text{Max}\left(5, \frac{\text{Urgency} \times \text{Impact} \times 10}{0.7 + \text{Effort} \times 0.05}\right)\right)$$
*   Tasks automatically shift visually between **High Priority** (glowing red badge), **Medium Priority** (amber badge), and **Low Priority** (slate badge) as deadlines grow closer.

### 🚨 Deadline Rescue Mode
*   Emergency intervention triggers with a single click or prompt on at-risk tasks.
*   Instantly books **Emergency Focus Blocks** (e.g. 6:00 AM to 8:00 AM) specifically targeting immediate deliverables.
*   Freezes/defers low-impact items and drafts stakeholder progress notifications to defend focus windows.

### 🧠 Why-Now Priority Diagnostician
*   An interactive diagnostic detail drawer for every task providing high-readability explanations of recommendation confidence scores.
*   Dissects primary urgency drivers, impact weights, effort mitigations, and tracked rank-progression deltas since the last scan cycle.
*   Recommends smart "Next Best Actions" (e.g. task decomposition vs booking blocks).

### 📊 Outcome & Agent Analytics Dashboard
*   Users can instantly toggle between standard operational lists and an high-impact metric dashboard.
*   Displays critical outcome statistics: **Deadlines Saved by Agent**, **Intervention Success Rate**, **Protected Focus Hours (Deep Work)**, and **Weekly Adherence Rates**.

### 🔄 Multi-Tier Action Undo Pipeline (Rollback Engine)
*   Every agent action or bulk mutation registers as a distinct record in the **Action Queue**.
*   Users can review exactly what payloads were altered (e.g. email draft targets, task list restructures, scheduled focus block IDs).
*   Pressing **Rollback** reconstructs and applies the exact state snapshots prior to that operation.

---

## 🔌 API Route Reference

All API calls require the `x-user-email` header to identify the corresponding isolated workspace sandbox partition.

### Authentication
*   `POST /api/auth/login` - Authenticates user. Requires `{ email, password }`. Matches format against standard regexes.
*   `POST /api/auth/signup` - Registers a new user. Initializes `defaultState` values on registration under `_db_store.json`.

### Workspace State Management
*   `GET /api/db/get` - Retrieves the user's isolated workspace. Returns preferences, tasks, goals, habits, schedule blocks, notifications, and logs.
*   `POST /api/db/update-preferences` - Updates user configurations (workHoursStart, workHoursEnd, autoReplan).

### Tasks CRUD
*   `POST /api/db/tasks` - Creates a new task. Can optionally link to a Goal.
*   `PUT /api/db/tasks/:id` - Updates task properties (status, title, deadline, impact, effort). Automatically computes linked Goal progress metrics.
*   `DELETE /api/db/tasks/:id` - Removes task and drops linked calendar focus blocks.

### Goals & Milestones
*   `POST /api/db/goals` - Creates a new macro goal.
*   `PUT /api/db/goals/:id` - Updates goal metadata.
*   `DELETE /api/db/goals/:id` - Deletes a goal.

### Consistency Loops (Habits)
*   `POST /api/db/habits` - Creates a tracked habit.
*   `POST /api/db/habits/:id/toggle` - Records a checklist log for today, dynamically updating streaks and generating success notifications.
*   `DELETE /api/db/habits/:id` - Drops a tracked habit.

### Focus Planning Calendar
*   `POST /api/db/schedule-blocks` - Reserves manual block time linked to any active task.
*   `DELETE /api/db/schedule-blocks/:id` - Deletes a focus block.

### Multi-Agent Interaction & Rollbacks
*   `POST /api/agent/command` - Passes natural language directives to the Multi-Agent team (Orchestrator, Prioritizer, Scheduler, Executor, Nudge). Supports raw Gemini execution or sandbox simulation fallback.
*   `POST /api/action/:id/undo` - Rollback engine triggers. Undoes bulk postponements, bulk deferrals, and created focus blocks.
*   `POST /api/agent/clear-logs` - Resets and clears reasoning trace logs.

---

## 🛠️ How to Set Up & Run Local Environment

### 1. Declaring Environment Variables
If you wish to use live Google AI intelligence rather than our robust fallback simulator, copy `.env.example` to `.env` and configure your API credentials:

```env
# .env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Development Server (Port 3000)
```bash
npm run dev
```

### 4. Build & Compile for Production
```bash
npm run build
```

This production build compiles the frontend static assets under `/dist` and bundles the backend TypeScript Express app into a self-contained CommonJS file `/dist/server.cjs` using `esbuild`. Run the compiled application using:

```bash
npm run start
```

---

*PLANNER.AI - Built with structural elegance, a polished light ambient aesthetic, and absolute user isolation.*
