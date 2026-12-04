@AGENTS.md

## Claude Code

`AGENTS.md` holds the rules of this repository for each agent tool. The
line above imports it, because Claude Code reads `CLAUDE.md` and not
`AGENTS.md`. Put a new rule in `AGENTS.md`. Put a rule in this file only
when it applies to Claude Code alone.

### Subagents

Use the `opus` model for `Explore` subagents in this repo. Pass
`model: "opus"` on every `Agent` call with `subagent_type: "Explore"`.
