uidelines for how AGENTS should approach development in this codebase.

- Aim for the smallest change that moves the codebase to a valid, non-broken state.

---


**Problem** — what's broken or missing, one short paragraph
**Non-goals** — what this plan deliberately won't do
async flow (SSE, background jobs, websocket). Label each box with its
**Alternatives considered** — at least one rejected alternative and why
**Decision log** — non-obvious choices only. Format: `Chose X over Y because Z`
**Risks & rollback** — what could go wrong, how to undo
**Open questions** — anything needed from you before coding begins




---

## Module Design (after Ousterhout)

- Don't comment things that are self-evident from the code.

---

## React + Vite (Frontend)

- Co-locate components with the routes that use them unless they're genuinely reusable.
- Server components by default; opt into client components only when you need interactivity or browser APIs.
- Data fetching belongs close to where it's rendered — avoid prop-drilling fetched data through multiple layers.

---


---

## Naming

- Names should be precise enough that a reader doesn't need to look at the implementation to understand the intent. If
you find yourself writing a comment to explain what a variable holds, the name is probably wrong.
- Avoid generic names: `data`, `result`, `info`, `handler`, `manager`, `util`. Name things by what they specifically re
present.
- Functions should be named for what they return or what they do — not how they do it. `get_active_users()` over `query
_users_with_active_flag()`.
- Boolean variables and functions should read as assertions: `is_expired`, `has_permission`, `can_publish` — not `check
_expiry` or `expiry_status`.
- Be consistent with the codebase's existing vocabulary. If the codebase calls it a `policy`, don't introduce `rule` or
 `regulation` for the same concept.
- When a name feels hard to choose, that's often a signal the abstraction itself isn't clear yet. Pause and reconsider
the design before forcing a name.

---

## Git Commit Granularity

- Commit messages should complete the sentence: _"This commit will..."_ — e.g. `add user authentication middleware`, no
t `auth stuff` or `wip`.
- Don't bundle a refactor and a feature in the same commit. If a refactor was necessary to enable a feature, commit the
 refactor first, then the feature.
- Avoid committing commented-out code, debug logs, or `print` statements.
- If a session produces work that spans multiple logical changes, flag it and suggest how to split the commits before f
inishing.

---

## General

- When in doubt between two approaches, briefly note the tradeoff and your reasoning before implementing. Don't just pi
ck one silently.
- Consistency with existing patterns in the codebase takes precedence over personal preference.
- Don't introduce a new dependency without flagging it. Prefer solving problems with what's already in the stack.
