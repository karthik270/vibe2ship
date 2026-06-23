# The Last-Minute Life Saver — System Architecture

## 1. Overview

An AI-powered productivity companion built on an **agentic foundation** — autonomous AI agents that continuously perceive the user's context, reason over goals and deadlines, plan sequences of actions, execute those actions through tools, and iterate based on outcomes. This is not a chatbot with reminders; it is a team of specialized agents working autonomously on behalf of the user.

### Core Agentic Principle

> The system does not wait to be asked. It observes, decides, acts, and learns — closing the loop between intention and completion.

```mermaid
flowchart LR
    P[Perceive\nContext · Events · Deadlines] --> R
    R[Reason\nPrioritize · Plan · Decide] --> A
    A[Act\nSchedule · Notify · Execute Tools] --> O
    O[Observe\nOutcomes · User Feedback] --> L
    L[Learn\nUpdate Weights · Refine Models] --> P
```

---

## 2. Multi-Agent System Design

The core AI layer is a **multi-agent system** where specialized agents collaborate through a shared message bus and memory store. Each agent has a defined role, a set of tools, and autonomy to act within its domain.

```mermaid
graph TD
    U[User Input\nText · Voice · Event] --> ORC

    subgraph Orchestrator["Orchestrator Agent — Central Brain"]
        ORC[Routes intent\nCoordinates sub-agents\nResolves conflicts]
    end

    ORC --> PLAN[Planner Agent\nDecomposes goals → subtasks]
    ORC --> PRI[Prioritizer Agent\nUrgency × Impact scoring]
    ORC --> SCH[Scheduler Agent\nFinds & books time slots]
    ORC --> EXEC[Executor Agent\nTakes autonomous action]
    ORC --> NUD[Nudge Agent\nDecides intervention timing & tone]
    ORC --> HAB[Habit Agent\nTracks streaks · Suggests recovery]
    ORC --> CAL[Calendar Agent\nOAuth sync · Conflict detection]
    ORC --> VOICE[Voice Agent\nNLP intent parsing]
    ORC --> LEARN[Learning Agent\nUpdates user model from behavior]

    PLAN --> KB[(Knowledge Base\nTasks · Goals · Habits)]
    SCH --> CALINT[Calendar Integration\nGoogle · Outlook · iCal]

    EXEC --> TL[Tool Layer]
    TL --> EMAIL[Email / Notify\nSendGrid · Twilio]
    TL --> DOCS[Document Generator\nReport · Template drafts]
    TL --> WEB[Web Search\nContext enrichment]
    TL --> VOICEOUT[Voice Response\nWhisper STT · ElevenLabs TTS]

    subgraph Memory["Shared Agent Memory"]
        WKMEM[Working Memory\nRedis — current session state]
        LTMEM[Long-Term Memory\nVector DB — user history & preferences]
        EPIMEM[Episodic Memory\nMongoDB — past agent actions & outcomes]
    end

    KB --> ANALYTICS[Analytics &\nPersonalization Engine]
    ANALYTICS --> ORC

    ORC --> Memory
    LEARN --> Memory
    PRI --> Memory
```

### Agent Responsibilities

| Agent | Responsibility | Trigger | Autonomy Level | Key Tools Used |
|---|---|---|---|---|
| **Orchestrator** | Routes user intent, coordinates all sub-agents, resolves conflicts | Every planning cycle, user request, threshold event | Full | All |
| **Planner** | Breaks down goals into ordered subtasks with deadlines | New goal / user request | High — decomposes without user input | `fetch_tasks`, `search_user_history`, `write_subtasks` |
| **Prioritizer** | Ranks tasks using urgency × impact scoring, re-ranks continuously | Task created / deadline updated / 15-min cron | High | `fetch_tasks`, `search_user_history` |
| **Scheduler** | Finds optimal free slots, blocks calendar, resolves conflicts | Post-prioritization, calendar change | High — proposes blocks, writes with approval | `fetch_calendar`, `write_schedule_block` |
| **Executor** | Takes autonomous action — drafts emails, creates docs, books slots | Orchestrator dispatch on actionable tasks | Medium — acts, then confirms with user | `draft_email`, `generate_document`, `web_search`, `call_external_api` |
| **Nudge Agent** | Decides when, how, and with what tone to intervene | Deadline proximity, inactivity, missed check-in | High | `send_notification`, `query_habit_streak` |
| **Habit Agent** | Tracks streaks, detects breaks, suggests recovery actions | Daily cron, task completion event | Medium | `query_habit_streak`, `update_task_status` |
| **Calendar Agent** | OAuth sync with Google/Outlook, detects scheduling conflicts | OAuth event push, sync interval | High | `fetch_calendar`, `call_external_api` |
| **Voice Agent** | Parses spoken/typed intent, hands structured payload to Orchestrator | User speech / text input | Medium | NLP pipeline, Whisper STT |
| **Learning Agent** | Updates user behavioral model from completions, skips, snoozes | Task completed / skipped / snoozed events | Fully autonomous | `search_user_history`, vector embedding writes |

---

## 3. ReAct Agent Loop (Reasoning + Acting)

Each agent follows the **ReAct** pattern: interleaving reasoning steps with tool calls, observing results, and iterating until a goal is satisfied.

```mermaid
sequenceDiagram
    participant Trigger as Trigger\n(Cron / Event / User)
    participant ORC as Orchestrator Agent
    participant MEM as Agent Memory
    participant TOOL as Tool Registry
    participant EXT as External System

    Trigger->>ORC: Activate with context payload

    loop ReAct Loop
        ORC->>MEM: Load working memory + long-term context
        ORC->>ORC: THINK: What is the current goal?\nWhat information is missing?\nWhat action should I take next?
        ORC->>TOOL: ACT: Call tool (e.g. fetch_tasks)
        TOOL->>EXT: Execute (DB query / API call)
        EXT-->>TOOL: Raw result
        TOOL-->>ORC: OBSERVE: Structured result
        ORC->>ORC: Is the goal satisfied? → If no, loop again
    end

    ORC->>MEM: Write outcome to episodic memory
    ORC->>EXT: Emit final actions (schedule / notify / update)
```

### Example ReAct Trace — "Plan my Monday"

```
THINK  → User has 7 pending tasks. Monday has 3 calendar events. 
          Free slots: 09:00–11:00 and 14:00–17:00.
ACT    → fetch_tasks(status=pending, sort=priority_score DESC)
OBSERVE→ Top tasks: [Report (P=0.94), Tax form (P=0.87), Email client (P=0.72)]
THINK  → Report deadline is 48h away. Needs 2h. Slot it first.
ACT    → write_schedule_block(task=Report, start=Mon 09:00, end=Mon 11:00)
OBSERVE→ Block created. Conflict check: clear.
THINK  → Tax form needs 1h. Afternoon slot available.
ACT    → write_schedule_block(task=Tax form, start=Mon 14:00, end=Mon 15:00)
OBSERVE→ Block created.
THINK  → Email client is lower priority, no hard deadline. Defer to Tuesday.
ACT    → send_notification(user, "Your Monday plan is ready. 2 tasks scheduled.")
OBSERVE→ Notification sent. Session complete.
WRITE  → Episodic memory: planned 2 tasks, deferred 1, user notified.
```

---

## 4. Key Agentic Behaviors

### 4.1 Proactive Deadline Watch

The system monitors task lists continuously — without user prompting. When it detects a deadline is at risk (insufficient time allocated relative to estimated effort), it triggers an **autonomous replan**.

```mermaid
flowchart LR
    WATCH[Continuous Monitor\nCron every 15 min] --> DETECT{Deadline at risk?}
    DETECT -->|No| WATCH
    DETECT -->|Yes| REPLAN[Autonomous Replan\nShuffle schedule]
    REPLAN --> MOVE[Move low-priority tasks]
    MOVE --> BLOCK[Block time for at-risk task]
    BLOCK --> ALERT[Alert user with action context]
    ALERT --> WATCH
```

### 4.2 Context-Aware Prioritization

Every task is continuously scored using two complementary formulas:

**Simplified scoring** (real-time re-ranking):

$$\text{Priority Score} = \frac{\text{Urgency} \times \text{Impact}}{\text{Effort} + \varepsilon}$$

**Weighted model** (learned per user over time):

$$\text{Score} = w_1 \cdot U + w_2 \cdot I + w_3 \cdot (1 - E) + w_4 \cdot D$$

Where:
- $U$ = Urgency — time remaining vs. estimated effort (0–1)
- $I$ = Impact — user-defined or inferred from past behavior
- $E$ = Effort — estimated time cost (normalized)
- $D$ = Dependency penalty — blocked tasks deprioritized
- $\varepsilon$ = small constant to avoid division by zero
- $w_1, w_2, w_3, w_4$ = weights learned by the Learning Agent per user

Scores update every 15 minutes or on any task/calendar event.

### 4.3 Intelligent Task Decomposition

The **Planner Agent** takes a high-level goal and breaks it into a concrete, time-ordered subtask sequence.

**Example:** User says: *"Prepare for my investor pitch next Friday"*

The Planner autonomously creates:

| Day | Subtask | Est. Time |
|---|---|---|
| Day 1 | Research investors & tailor narrative | 2h |
| Day 2 | Draft slide deck outline | 1.5h |
| Day 3 | Build financial projections | 2h |
| Day 4 | Full rehearsal + peer feedback | 1.5h |
| Day 5 | Final polish & backup slides | 1h |

Each subtask is scheduled, prioritized, and given a smart reminder — all without additional user input.

### 4.4 Autonomous Execution

The **Executor Agent** goes beyond reminders — it *acts* on behalf of the user:

| Action | Example |
|---|---|
| Draft email | "Postpone our 3pm meeting — I have a deadline conflict. Available tomorrow at 2pm." |
| Pre-fill form | Auto-complete recurring submission templates |
| Book calendar block | Insert a focused 2-hour block with Do Not Disturb |
| Generate document | Create a report outline from task notes and prior context |
| Web search | Pull relevant reference material for a research task |

The Executor always shows the user what it did and allows one-tap undo before finalizing.

---

## 6. High-Level Architecture

```mermaid
graph TB
    subgraph Client["Client Layer"]
        WEB[Web App\nReact / Next.js]
        MOB[Mobile App\nReact Native]
        VOICE[Voice Interface\nWeb Speech API]
    end

    subgraph Gateway["API Gateway Layer"]
        GW[API Gateway\nNginx / Kong]
        AUTH[Auth Service\nJWT / OAuth2]
        WS[WebSocket Server\nReal-time Alerts]
    end

    subgraph Core["Core Services Layer"]
        TASK[Task Service]
        SCHED[Scheduler Service]
        NOTIF[Notification Service]
        CAL[Calendar Service]
        HABIT[Habit & Goal Service]
    end

    subgraph AI["AI Engine Layer"]
        PRIO[Priority Ranker\nML Model]
        PLAN[Autonomous Planner\nLLM Agent]
        RECO[Recommendation Engine]
        NLP[NLP Processor\nIntent / Voice]
        CONTEXT[Context Analyzer]
    end

    subgraph Data["Data Layer"]
        PG[(PostgreSQL\nPrimary Store)]
        REDIS[(Redis\nCache & Queues)]
        MONGO[(MongoDB\nLogs & Events)]
        VECTOR[(Vector DB\nPinecone / Weaviate)]
    end

    subgraph External["External Integrations"]
        GCAL[Google Calendar]
        OUTLOOK[Outlook / MS Graph]
        SLACK[Slack / Teams]
        EMAIL[Email\nSendGrid / SES]
        PUSH[Push Notifications\nFirebase FCM]
    end

    Client --> GW
    GW --> AUTH
    GW --> WS
    GW --> Core
    Core --> AI
    Core --> Data
    AI --> Data
    Core --> External
    NOTIF --> External
```

---

## 7. Component Breakdown

### 7.1 Client Layer

| Component | Technology | Responsibility |
|---|---|---|
| Web App | Next.js 14, TypeScript, Tailwind CSS | Dashboard, task management, analytics |
| Mobile App | React Native + Expo | On-the-go access, push notifications |
| Voice Interface | Web Speech API + Whisper | Hands-free task creation and queries |

### 7.2 API Gateway Layer

| Component | Technology | Responsibility |
|---|---|---|
| API Gateway | Kong / Nginx | Rate limiting, routing, load balancing |
| Auth Service | Supabase Auth / Auth0 + JWT | SSO, OAuth2, session management |
| WebSocket Server | Socket.io | Real-time deadline alerts, live updates |

### 7.3 Core Services

```mermaid
graph LR
    subgraph TaskService["Task Service"]
        TC[CRUD Operations]
        TP[Priority Assignment]
        TD[Deadline Tracking]
    end

    subgraph SchedulerService["Scheduler Service"]
        SC[Cron Jobs]
        SQ[Job Queue\nBull / BullMQ]
        ST[Time Block Generator]
    end

    subgraph NotifService["Notification Service"]
        NE[Event Listener]
        NR[Routing Engine]
        NT[Template Engine]
    end

    TaskService --> SchedulerService
    SchedulerService --> NotifService
```

### 7.4 AI Engine — Core Intelligence

```mermaid
flowchart TD
    INPUT[User Input / Context] --> NLP

    NLP[NLP Processor\nIntent Detection] --> PLAN
    NLP --> CONTEXT

    CONTEXT[Context Analyzer\nTime · Workload · History] --> PRIO

    PRIO[Priority Ranker\nUrgency × Impact × Effort] --> PLAN

    PLAN[Autonomous Planner\nLLM Agent - GPT-4o / Claude] --> OUTPUT

    PLAN --> RECO[Recommendation Engine\nCollaborative Filtering]

    RECO --> OUTPUT[Action Plan\nSchedule · Reminders · Nudges]
```

**Priority Scoring Formula:**

$$\text{Score} = w_1 \cdot U + w_2 \cdot I + w_3 \cdot (1 - E) + w_4 \cdot D$$

Where:
- $U$ = Urgency (time to deadline, normalized 0–1)
- $I$ = Impact (user-defined or inferred importance)
- $E$ = Effort (estimated time cost)
- $D$ = Dependency penalty (blocked tasks deprioritized)
- $w_1, w_2, w_3, w_4$ = learned user-specific weights

---

## 8. Data Models

### 8.1 Core Entities (PostgreSQL)

```mermaid
erDiagram
    USER {
        uuid id PK
        string email
        string name
        jsonb preferences
        timestamp created_at
    }

    TASK {
        uuid id PK
        uuid user_id FK
        string title
        text description
        timestamp deadline
        int priority_score
        enum status
        int estimated_minutes
        uuid[] dependencies
        timestamp created_at
        timestamp updated_at
    }

    GOAL {
        uuid id PK
        uuid user_id FK
        string title
        date target_date
        float progress
        uuid[] linked_tasks
    }

    HABIT {
        uuid id PK
        uuid user_id FK
        string name
        string frequency
        int streak
        jsonb completion_log
    }

    SCHEDULE_BLOCK {
        uuid id PK
        uuid user_id FK
        uuid task_id FK
        timestamp start_time
        timestamp end_time
        boolean ai_generated
    }

    NOTIFICATION {
        uuid id PK
        uuid user_id FK
        uuid task_id FK
        string channel
        string message
        timestamp sent_at
        boolean acknowledged
    }

    USER ||--o{ TASK : owns
    USER ||--o{ GOAL : tracks
    USER ||--o{ HABIT : builds
    USER ||--o{ SCHEDULE_BLOCK : has
    TASK ||--o{ SCHEDULE_BLOCK : scheduled_in
    TASK ||--o{ NOTIFICATION : triggers
```

### 8.2 Event Log (MongoDB)

```json
{
  "event_id": "uuid",
  "user_id": "uuid",
  "event_type": "task_completed | task_skipped | snooze | voice_command",
  "payload": {},
  "timestamp": "ISO8601",
  "session_context": {
    "device": "mobile | web",
    "location": "optional",
    "active_tasks_count": 5
  }
}
```

---

## 9. AI Agent — Orchestrator Detail

```mermaid
sequenceDiagram
    participant U as User
    participant API as API Gateway
    participant Agent as LLM Agent
    participant Tools as Tool Registry
    participant DB as Database

    U->>API: "Plan my week" / voice / context trigger
    API->>Agent: Dispatch planning request + user context

    Agent->>Tools: fetch_tasks(user_id, status=pending)
    Tools->>DB: Query
    DB-->>Agent: Task list with deadlines

    Agent->>Tools: fetch_calendar_events(user_id, range=7d)
    Agent->>Tools: get_user_work_hours_preference()

    Agent->>Agent: Reason over tasks:\n- Rank by priority score\n- Detect conflicts\n- Estimate completion times

    Agent->>Tools: generate_schedule_blocks(tasks, free_slots)
    Agent->>Tools: set_smart_reminders(task_id, trigger_strategy)

    Agent-->>API: Structured plan + explanation
    API-->>U: Rendered schedule + AI rationale
```

### Agent Tool Registry

| Tool | Description |
|---|---|
| `fetch_tasks` | Retrieve user tasks with filters |
| `fetch_calendar_events` | Pull events from Google / Outlook |
| `generate_schedule_blocks` | Auto-assign time blocks |
| `set_smart_reminders` | Create context-aware reminders |
| `send_nudge` | Push actionable notification |
| `update_task_status` | Mark complete / defer / reschedule |
| `query_habit_streak` | Retrieve habit data for motivation |
| `analyze_productivity_patterns` | Surface behavioral insights |

---

## 10. Notification & Reminder Strategy

```mermaid
flowchart LR
    TRIGGER[Trigger Event\nCron · Deadline · Behavior] --> EVAL

    EVAL{Evaluate\nContext} -->|Urgent| PUSH[Immediate Push\nFCM / APNs]
    EVAL -->|Routine| DIGEST[Daily Digest\nEmail / In-App]
    EVAL -->|Missed pattern| ESCALATE[Escalation\nSlack / SMS]
    EVAL -->|Positive streak| REWARD[Encouragement\nIn-App Celebration]

    PUSH --> ACK{Acknowledged?}
    ACK -->|No - 15 min| REPUSH[Re-nudge with action button]
    ACK -->|Yes| DONE[Mark notified]
```

**Escalation tiers:**
1. In-app banner (T-24h before deadline)
2. Push notification (T-4h)
3. Email summary (T-1h)
4. SMS / Slack urgent alert (T-15min, configurable)

---

## 11. Calendar Integration

```mermaid
graph TD
    CAL_SVC[Calendar Service]

    CAL_SVC -->|OAuth2| GCAL[Google Calendar API]
    CAL_SVC -->|OAuth2 + Graph API| OUTLOOK[Microsoft Outlook]
    CAL_SVC -->|iCal sync| ICAL[Generic iCal Feed]

    CAL_SVC --> CONFLICT[Conflict Detector]
    CONFLICT --> RESCHED[AI Rescheduler]
    RESCHED --> NOTIFY[Notify User of Change]
```

---

## 12. Voice Interface Flow

```mermaid
sequenceDiagram
    participant U as User
    participant V as Voice UI
    participant NLP as NLP Processor
    participant Agent as AI Agent
    participant DB as Database

    U->>V: "Add a task: submit report by Friday 5pm"
    V->>NLP: Raw audio / text
    NLP->>NLP: Intent: create_task\nEntities: title="submit report", deadline="Friday 17:00"
    NLP->>Agent: Structured intent payload
    Agent->>DB: INSERT task
    Agent->>Agent: Infer priority from context
    Agent-->>V: "Got it. I've added 'Submit report' due Friday. Want me to schedule 2 hours for it tomorrow?"
    V-->>U: Spoken response
```

---

## 13. Deployment Architecture

```mermaid
graph TB
    subgraph Cloud["AWS / GCP / Azure"]
        subgraph ECS["Container Orchestration\nKubernetes / ECS"]
            SVC1[Task Service Pod]
            SVC2[Scheduler Pod]
            SVC3[AI Engine Pod]
            SVC4[Notification Pod]
        end

        subgraph Storage["Storage"]
            RDS[(RDS PostgreSQL)]
            ELASTICACHE[(ElastiCache Redis)]
            DOCUMENTDB[(DocumentDB / MongoDB Atlas)]
            PINECONE[(Pinecone Vector DB)]
        end

        subgraph Ops["Observability"]
            PROM[Prometheus]
            GRAF[Grafana]
            SENTRY[Sentry]
        end

        CDN[CloudFront CDN] --> NEXT[Next.js\nVercel / App Runner]
        NEXT --> GW[API Gateway]
        GW --> ECS
        ECS --> Storage
        ECS --> Ops
    end
```

### Environment Strategy

| Environment | Purpose |
|---|---|
| `development` | Local Docker Compose with mocked AI |
| `staging` | Full stack on cloud, real integrations |
| `production` | Auto-scaled, multi-region |

---

## 14. Security Model

| Concern | Approach |
|---|---|
| Authentication | OAuth2 + JWT (short-lived access tokens, refresh rotation) |
| Authorization | RBAC — user data is strictly tenant-isolated |
| Data at rest | AES-256 encryption on database volumes |
| Data in transit | TLS 1.3 enforced end-to-end |
| AI prompts | Input sanitization before LLM calls; no PII in prompts |
| Rate limiting | Per-user API quotas enforced at gateway |
| Secrets | AWS Secrets Manager / HashiCorp Vault |
| OWASP Top 10 | Addressed via parameterized queries, CSP headers, output encoding |

---

## 15. Technology Stack Summary

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, shadcn/ui |
| Mobile | React Native, Expo |
| Backend | Node.js (Fastify) or Python (FastAPI) microservices |
| **Agent Framework** | **LangGraph / AutoGen / CrewAI** |
| AI / LLM | OpenAI GPT-4o / Anthropic Claude (via Azure OpenAI or direct API) |
| ML Models | scikit-learn / PyTorch for priority ranking |
| Vector Store | Pinecone (semantic task search + context) |
| Primary DB | PostgreSQL (via Prisma ORM) |
| Cache / Queue | Redis + BullMQ |
| Event Log | MongoDB Atlas |
| Auth | Supabase Auth or Auth0 |
| Notifications | Firebase FCM, SendGrid, Twilio (SMS) |
| Calendar | Google Calendar API, MS Graph API |
| **Voice STT** | **OpenAI Whisper** |
| **Voice TTS** | **ElevenLabs / Azure Cognitive TTS** |
| Infra | Docker, Kubernetes, Terraform |
| CI/CD | GitHub Actions |
| Observability | Prometheus, Grafana, Sentry |

---

## 16. Folder Structure (Monorepo)

```
vibe2ship/
├── apps/
│   ├── web/                  # Next.js web application
│   ├── mobile/               # React Native app
│   └── voice/                # Voice interface module
├── services/
│   ├── task-service/         # Task CRUD + prioritization
│   ├── scheduler-service/    # Cron jobs + time blocking
│   ├── notification-service/ # Multi-channel notifications
│   ├── calendar-service/     # External calendar integration
│   └── ai-engine/            # LLM agent + ML models
├── packages/
│   ├── shared-types/         # TypeScript interfaces & DTOs
│   ├── ui-components/        # Shared design system
│   └── api-client/           # Auto-generated API client
├── infra/
│   ├── terraform/            # IaC for cloud resources
│   ├── k8s/                  # Kubernetes manifests
│   └── docker-compose.yml    # Local development stack
├── docs/
│   └── ARCHITECTURE.md       # This file
└── .github/
    └── workflows/            # CI/CD pipelines
```

---

## 17. Key Workflows at a Glance

### Task Prioritization Pipeline
1. User creates or imports task → stored in PostgreSQL
2. Scheduler triggers Priority Ranker every 15 min
3. Priority score computed from urgency, impact, effort, dependencies
4. Tasks re-ranked and surfaced to user in priority order
5. Context Analyzer watches for deadline proximity → escalates notifications

### Autonomous Planning Session
1. User requests plan (or threshold trigger fires automatically)
2. LLM Agent fetches tasks, calendar free slots, work hour preferences
3. Agent proposes time blocks with rationale
4. User approves / adjusts → blocks written back to calendar
5. Smart reminders set relative to each block

### Habit & Goal Loop
1. User defines goal + target date → decomposed into sub-tasks by AI
2. Daily check-in prompt sent at user's preferred time
3. Streak tracker updates on completion
4. Missed streak → AI suggests recovery plan, not just a reminder

### Emergency Scenario — "I have a deadline in 2 hours"

```mermaid
sequenceDiagram
    participant U as User
    participant O as Orchestrator
    participant P as Prioritizer
    participant S as Scheduler
    participant E as Executor

    U->>O: "My report is due in 2 hours, I haven't started"
    O->>P: Assess current task load & conflicts
    P->>O: 3 tasks conflict — report is critical (score 0.97)
    O->>S: Find 2-hour focused block immediately
    S->>O: Cleared 2 slots, deferred 2 low-priority tasks
    O->>E: Generate report outline + notify team of delay
    E->>U: "Calendar blocked. Here's your outline. Team notified."
```

**What the agent does autonomously in this scenario:**
- Clears conflicting calendar blocks
- Defers all non-critical tasks to tomorrow
- Drafts a "running late" email to relevant stakeholders
- Generates a structured report outline from existing task notes
- Sets a T-30min check-in to verify progress

---

## 18. Evaluation-Winning Features

| Feature | Agentic Depth |
|---|---|
| **Deadline risk detection** | Orchestrator monitors continuously — alerts before it's too late |
| **Smart rescheduling** | Scheduler autonomously moves tasks without user friction |
| **Habit tracking** | Habit Agent learns patterns; suggests recovery, not just guilt |
| **Voice commands** | Natural language task creation, querying, and replanning |
| **Personalization** | Learning Agent adapts weights based on your success/fail history |
| **Multi-step execution** | Executor chains tool calls (draft → send → block) without user intervention |
| **Goal decomposition** | Planner breaks any goal into a scheduled subtask sequence |
| **Context memory** | Vector DB ensures agents remember past behavior across sessions |

---

## 19. What Makes It Stand Out

- **Not passive** — it acts, not just reminds. The Executor drafts, books, and sends on your behalf
- **Memory-driven** — the Learning Agent builds a behavioral model from every completion, skip, and snooze
- **Multi-modal** — text, voice, calendar, and push notifications are unified under one agent graph
- **Autonomous overnight loops** — agents replan while you sleep and present a fresh optimized schedule each morning
- **Transparent agency** — every autonomous action is shown to the user with a one-tap undo before it finalizes

