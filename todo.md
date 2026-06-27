# PLANNER.AI TODO

Actionable implementation checklist derived from product roadmap and feature gaps.

## Phase 1 - Core Reliability

- [ ] Add strict validation for `x-user-email` on all API routes.
- [ ] Add isolation tests to verify zero cross-user data leakage.
- [ ] Add rollback correctness tests for bulk schedule and deferral actions.
- [ ] Add API contract tests for auth, tasks, goals, habits, and schedule blocks.
- [ ] Add baseline metric collection (deadline misses, completion rate, adherence).
- [ ] Add structured error handling with user-safe messages.
- [ ] Add request logging for agent actions and undo events.

## Phase 2 - Product Differentiators

- [ ] Implement Deadline Rescue Mode trigger logic for at-risk tasks.
- [ ] Implement Rescue Mode action pipeline:
- [ ] Freeze/defer low-priority tasks.
- [ ] Allocate immediate deep-work blocks.
- [ ] Generate execution checklist for rescue task.
- [ ] Draft stakeholder progress or delay messages.
- [ ] Trigger midpoint and T-30 follow-up checks.
- [ ] Build Why-Now panel for transparent priority explanations.
- [ ] Show score contributors: urgency, impact, effort, dependency.
- [ ] Show rank-delta since last scoring cycle.
- [ ] Show recommendation confidence and next-best action.

## Phase 3 - Learning and Personalization

- [ ] Track completion vs snooze vs skip behavior events.
- [ ] Learn preferred focus block duration by task type.
- [ ] Learn optimal nudge channel and timing per user.
- [ ] Auto-adjust priority and reminder strategy using learned signals.
- [ ] Add user-facing controls to reset or tune personalization.

## Phase 4 - Guardrails and Trust

- [ ] Add per-action autonomy policies (always ask vs auto-apply).
- [ ] Add allowlist and denylist for autonomous operations.
- [ ] Add one-click rollback entry points in all action confirmations.
- [ ] Add action audit trail view with payload diffs.
- [ ] Add confidence threshold fallback to manual approval.

## Phase 5 - Outcome Analytics

- [ ] Build outcome dashboard (not just activity dashboard).
- [ ] Show deadlines saved by agent interventions.
- [ ] Show rescue intervention success rate.
- [ ] Show hours protected from interruptions.
- [ ] Show weekly trend and risk forecast.

## Phase 6 - Integrations

- [ ] Add Gmail and Outlook email drafting/sending integration.
- [ ] Add Slack and Teams notification/action integration.
- [ ] Add calendar deep sync improvements and conflict auto-resolution rules.
- [ ] Add bill reminder and payment confirmation workflow.
- [ ] Add interview preparation playbooks with material gathering.

## Demo Readiness

- [ ] Prepare Student Rescue demo script.
- [ ] Prepare Professional Conflict demo script.
- [ ] Prepare Entrepreneur Sprint demo script.
- [ ] Add quick reset script to seed deterministic demo data.

## Documentation

- [ ] Keep [README.md](README.md) and [ARCHITECTURE.md](ARCHITECTURE.md) in sync.
- [ ] Add implementation status tags per major feature.
- [ ] Add KPI definitions and measurement methodology.
- [ ] Add known limitations and next milestone section.
