# Runtime Integration

Use the session task panel only as an ephemeral mirror of `TODO.md`.

1. Load task tools when they are available.
2. Use `TaskCreate` to create the selected TODO item and retain its task id.
3. Use `TaskUpdate` with status `in_progress` for that task id before implementation.
4. After updating `TODO.md` and `CHANGELOG.md`, use `TaskUpdate` with status `completed`.
5. If task tools are unavailable, continue without the mirror; never block durable TODO progress.
