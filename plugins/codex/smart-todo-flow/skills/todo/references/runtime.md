# Runtime Integration

Use `update_plan` when available to mirror actionable TODO work into the current session plan.

- Include remaining main items and active `[temp]` sub-items.
- Keep at most one item `in_progress`.
- Mark the selected item completed only after `TODO.md` and `CHANGELOG.md` are updated.
- Treat `TODO.md` as durable state; the session plan is display-only.
- If `update_plan` is unavailable, continue without the mirror.
