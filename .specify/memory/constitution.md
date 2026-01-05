<!--
Sync Impact Report
==================
Version change: 0.0.0 → 1.0.0 (initial ratification)
Modified principles: N/A (first version)
Added sections:
  - Core Principles (6 principles)
  - Development Standards
  - Quality Gates
  - Governance
Removed sections: N/A
Templates requiring updates:
  - .specify/templates/plan-template.md ✅ No changes needed (Constitution Check section exists)
  - .specify/templates/spec-template.md ✅ No changes needed (compatible structure)
  - .specify/templates/tasks-template.md ✅ No changes needed (compatible structure)
Follow-up TODOs: None
-->

# AgentPlane Constitution

Central intelligence and deployment system for LLM configurations across the Forge workspace.

## Core Principles

### I. Agent-First Development

Systems MUST be designed for 95% agent-driven operation.

- Documentation MUST prioritize agent accessibility and machine readability
- Tooling (Beads, session summaries, specs) MUST enable cross-session continuity
- Human intervention is reserved for decisions, not routine operations
- All agent-facing docs MUST be actionable and scannable at session start

### II. Lean Documentation

AGENTS.md files SHOULD stay under 200 lines (warn at 150), but MAY exceed when justified.

- No directory trees in durable documentation
- Pointer-not-duplicate: link to detail, don't inline it
- Detail lives in sub-AGENTS or docs/; main AGENTS.md is routing only
- Content that doesn't aid session-start context belongs elsewhere

### III. Single Source of Truth

Master templates MUST live in one canonical location.

- Deploy outward to tool-specific paths; NEVER edit deployed copies
- Registries MUST track what's deployed where
- Sync scripts push; downstream copies are read-only
- Edits to deployed files trigger audit warnings on next deploy

### IV. Context7-First Research

Agents MUST use Context7 MCP before guessing about tools, libraries, or configs.

- State unknowns explicitly; NEVER invent details
- Research-first: read primary docs before touching subpaths
- Cite sources for any external information
- If Context7 lacks coverage, state this and ask for the correct source

### V. Use Project Tooling

Agents MUST check for existing commands before creating specs/tasks/issues manually.

- Use `/speckit.*` commands for specs, `/gc` for commits, `/session-summary` for summaries
- Ideas incubate in `spec-seeds/`; mature ideas graduate via Spec Kit
- Specs are durable implementation references — do NOT manually create spec files
- When tooling exists, use it; when it doesn't, ask before improvising

### VI. Simplicity Over Complexity

Implement only what is specified.

- Avoid over-engineering and premature abstraction
- Prefer existing patterns over new inventions
- When in doubt, ask rather than improvise
- Complexity MUST be justified in writing before implementation

## Development Standards

### Documentation Requirements

- All markdown files MUST include YAML frontmatter with `Date Created` and `Date Updated`
- Research files MUST include agent name and date in filename
- Kebab-case for folders and files; uppercase for key project files (README.md, AGENTS.md, ROADMAP.md)

### Spec Workflow

1. Capture ideas in `spec-seeds/01-discovered/`
2. Move to `02-researching/` when actively working
3. Move to `03-ready-for-spec/` when mature
4. Graduate to `specs/` via `/speckit.specify`
5. Use `/speckit.plan`, `/speckit.tasks`, `/speckit.implement` for development

### Git Workflow

- Use `/gc` command for commit messages when available
- Commit frequently — smaller commits are better
- NEVER commit without user approval
- Push to remote before ending a session

## Quality Gates

### Before Creating Files

- [ ] Confirm filename, path, and purpose with user
- [ ] Verify no existing file serves this purpose
- [ ] Check if content belongs in sub-AGENTS or separate doc

### Before Spec Creation

- [ ] Idea has matured through spec-seeds stages
- [ ] `/speckit.specify` command used (not manual file creation)
- [ ] User stories have clear acceptance criteria

### Before Session End

- [ ] All changes committed and pushed to remote
- [ ] Session summary created if significant work completed
- [ ] Open issues filed for remaining work

## Governance

This constitution supersedes all other practices within AgentPlane.

**Amendment Process:**
1. Propose changes with rationale
2. Document in constitution with version bump
3. Propagate changes to dependent templates
4. Update AGENTS.md references if principles renamed

**Compliance:**
- All agent operations MUST verify compliance with these principles
- Complexity MUST be justified against Principle VI
- Violations SHOULD be flagged and corrected immediately

**Version**: 1.0.0 | **Ratified**: 2026-01-03 | **Last Amended**: 2026-01-03