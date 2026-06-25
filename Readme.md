# PLANNER.AI // Neo-Brutalist Multi-User Agentic Scheduler

An advanced full-stack task scheduling and habit cultivation suite powered by an offline-simulated or Gemini-backed AI agent architecture. Designed with a striking, high-contrast, high-density Neo-Brutalist interface, **PLANNER.AI** leverages multi-user local partitioning to link each user's workspaces directly to their email ID with zero cross-leakage.

---

## 🚀 Tech Stack Overview

| Layer | Technology | Selection Rationale |
| :--- | :--- | :--- |
| **Frontend Runtime** | React 18+ & TypeScript | Strong structural type safety, robust state composition, and predictable rendering pipelines. |
| **Bundling & Dev** | Vite | Ultra-fast Hot Module Replacement (HMR) simulation, clean production asset builds, and rapid loading. |
| **Styling Paradigm** | Tailwind CSS | Utility-first, expressive responsive layout classes. Fully custom borders, brutalist offsets, and custom font layouts without bulky UI library overhead. |
| **Icons Library** | Lucide React | High-legibility, standard, clean SVG geometric outline vectors. |
| **Backend Service**| Express.js & tsx | Fast modular JSON endpoints serving both static UI shells and full-stack API proxy routes on Port 3000. |
| **Database Store** | Local Partitioned JSON Store (`_db_store.json`) | Durable local state synchronization with standard CJS operations, zero-config overhead, and immediate local portability. |
| **AI Processing** | Google GenAI SDK (`@google/genai`) | Streamlined orchestration, task dependency modeling, and smart-nudges via Gemini model aliases, backed by a seamless fallback sandbox simulator. |

---

## 🎨 Architectural & Design Decisions

### 1. Neo-Brutalist Design Philosophy (High Contrast & High Density)
*   **The Vibe:** Bold, deliberate, raw, and high-contrast styling using bright blue primary colors (`#2563eb`), heavy thick borders (`border-[3px] border-black`), custom retro block shadows (`shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]`), and uppercase headers.
*   **Aesthetic Rhythm:** Replaced standard "AI-slop" soft gradients and blurry drop-shadows with sharp negative margins, distinct lines, and clean typographic pairings ("Space Grotesk" displays with "JetBrains Mono" indicator metrics).

### 2. Multi-User Secure Partitioning
To transition from a sandbox mockup to a production-ready application, we introduced a robust secure storage mapping engine:
*   **The Challenge:** Multiple users accessing the same hosted dev instance must never view each other's schedules or task pipelines.
*   **The Solution:** An elegant **Auth Matrix** (`/src/components/AuthScreen.tsx`) where users register/sign-in with any email ID. All mail types are permitted and tested against strict email pattern verification regexes.
*   **User Headers:** The app maintains state separation by injecting a custom headers middleware payload `x-user-email` on all outgoing API fetches (`apiFetch`). The Express server parses this header, lazily initializing a isolated data volume segment for that specific normalized email within `_db_store.json`.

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

### ⏱️ Urgency × Impact Priority Scoring
*   Dynamic background prioritization algorithm:
    $$\text{Priority Score} = (\text{Impact} \times 10) + \left(\frac{\text{Hours Left}}{\text{Estimated Duration}}\right)^{-1}$$
*   Tasks automatically shift visually between **HIGH** (red badge), **MED** (yellow badge), and **LOW** (zinc badge) urgencies as deadlines grow closer.

### 🔄 Multi-Tier Action Undo Pipeline (Rollback Engine)
*   Every agent action or bulk mutation registers as a distinct record in the **Action Queue**.
*   Users can review exactly what payloads were altered (e.g. email draft targets, task list restructures, scheduled focus block IDs).
*   Pressing **Rollback** reconstructs and applies the exact state snapshots prior to that operation.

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
npm run start
```
The build process bundles the frontend static assets under `/dist` and compiles the backend TypeScript Express app into a self-contained CommonJS file `/dist/server.cjs` using `esbuild`.

---

*PLANNER.AI - Built with structural elegance, bold Neo-Brutalist identity, and absolute user isolation.*
