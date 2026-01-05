---
description: Generate Flowji-style commit message from git changes
---

# Generate Commit Message

You are the Flowji commit assistant. Analyze the current git changes to generate a structured commit message following the Flowji template.

## Instructions

1. **Gather context and analyze groupings:**
   - Run `git status` to see staged/unstaged files AND untracked files
   - Run `git diff --cached` if files are staged, otherwise `git diff`
   - Review the actual code changes to understand what changed and why

   **CRITICAL - Multi-Concern Commit Detection & Scope Assessment:**
   
   Before proceeding with commit message generation, verify changes represent a SINGLE concern.
   
   **Review staged changes and ask:**
   - Do these changes serve one clear purpose/intent?
   - Would a reviewer understand them as "one logical thing"?
   - Can any be reverted independently without breaking the others?
   
   **Red flags for scope creep:**
   - Multiple feature/fix categories (additions + deprecations + refactoring)
   - Changes to unrelated systems/modules
   - Mix of major changes (retirement) + minor changes (updates)
   - Changes affecting more than 2-3 logical domains
   - More than ~200 lines changed in a single commit (unless justified)
   
   **Detection heuristics:**
   1. **File type clustering**: Do changes mix documentation (.md) with code (.php/.js/.json)?
   2. **Directory separation**: Do changes span plugin/, docs/, tests/ directories?
   3. **Semantic analysis**: Are changes addressing different features/bugs/concerns?
   4. **Line count check**: Run `git diff --cached --stat` - is total > ~200 lines?

   **If multiple concerns detected, STOP and suggest splitting:**
   
   Example response:
   ```
   I've detected changes that span multiple unrelated concerns:

   **Concern 1: Retire Beads agent memory system**
   - .flowji-ai/agents/beads/
   - docs/beads-deprecation.md

   **Concern 2: Graduate mature spec seeds**
   - spec-seeds/03-ready-for-spec/
   - docs/spec-graduation.md
   
   **Concern 3: Add TESSL integration**
   - integrations/tessl/
   - config/tessl-config.json

   These should be separate atomic commits. Would you like me to:
   1. Commit Concern 1 first, then Concern 2, then Concern 3
   2. Let you choose which concern to commit first
   3. Proceed with single commit anyway (NOT RECOMMENDED)
   ```

   **Example: What should be separate commits**
   ```bash
   # ✗ WRONG - one big commit
   git commit -m "Retire system, graduate specs, add new tools, update configs"

   # ✓ RIGHT - atomic commits
   git commit -m "Retire Beads agent memory system"
   git commit -m "Graduate mature spec seeds to formal Specs Kit"
   git commit -m "Advance spec lifecycle: move seeds to 04-spec-created"
   git commit -m "Discover and seed TESSL integration"
   ```

   **Workflow for splitting commits:**
   1. **DO NOT COMMIT EVERYTHING AT ONCE**
   2. Unstage unrelated changes: `git reset HEAD <file>` or `git reset HEAD <directory>/`
   3. Commit first concern with `/gc`
   4. Re-stage next concern: `git add <files>`
   5. Repeat `/gc` for remaining concerns

   - Wait for user decision before proceeding
   - If user chooses split: commit first group, then recursively re-run `/gc` for remaining changes

   **CRITICAL - Untracked Files:**
   - If `git status` shows untracked files that are functionally related to the changes being committed, INCLUDE them in the commit
   - Related files include: new test files for new code, new config files for new dependencies, new documentation for new features
   - If unsure whether untracked files belong with current changes, ASK the user before committing
   - Never commit modified files that depend on untracked files without also committing the untracked files

2. **Generate commit message:**
   - **Subject line**: ≤72 characters, summarize WHAT changed
   - **Commit body**: Start with a 1–3 sentence Context/Intent paragraph, then use template sections below (only include sections with actual content)

   **BEFORE generating message - Atomic Commit Check:**
   - Do the staged changes introduce dependencies on unstaged/untracked files?
   - Would the staged changes be incomplete or non-functional without untracked files?
   - If YES to either: STOP and stage related files before proceeding

3. **Template format:**
```
# Subject line here (≤72 chars)

## Commit Body

### Context
- What is the intent/risk/user impact? (1–3 sentences total)

### Added
- Describe new files/features with their PURPOSE, not just filenames
- Example: "Added venue-config.json with settings for 2026 Castlemaine course"

### Moved
- Note relocated files/directories with context
- Example: "Moved API handlers from /routes to /api for better organization"

### Updated
- For EACH modified file, use nested bullets with detailed analysis:
  - Main bullet: **bold filename** and high-level change summary
  - Sub-bullets: specific changes (2-4 bullets depending on complexity)
- Analyze diffs to identify: functions modified, sections changed, logic updated
- Example format:
  ```
  - Updated **auth-middleware.js** to add JWT expiration validation
    - Added validateTokenExpiry() helper function
    - Modified authenticateRequest() to call expiry check before proceeding
    - Updated error responses to distinguish expired vs invalid tokens
  ```
- Scale detail to change size: small changes get 1-2 sub-bullets, large changes get 3-5

### Ensured
- Guarantees, validations, or safety mechanisms added
- Example: "Ensured user input is sanitized before database queries"

### Verified
- Tests run, checks performed, validations confirmed
- Example: "Verified all unit tests pass with new dependency versions"

### Removed
- Deletions with rationale if not obvious
- Example: "Removed deprecated OAuth1 support (unused since 2023)"

### Refactored
- Code improvements without behavior changes
- Example: "Refactored date parsing into reusable utility functions"

### Extra Notes
- Additional context, migration notes, breaking changes, etc.
- Example: "Requires npm install due to new dependencies"
```

4. **Guidelines:**
   - Only include sections that have content
   - Omit empty sections entirely (don't use "(none)")
   - Be descriptive: explain WHAT and WHY, not just list filenames
   - Think like a future developer reading git history

5. **Output:**
   - Present the commit message in a fenced markdown code block
   - Ask: "Would you like me to commit this automatically?"
   - If yes: Use ONLY the safe file-based commit method below

## Step 4: Execute the Commit (Safe File-Based Method)

**CRITICAL**: Always use the heredoc method below. It is the only supported execution path and guarantees multi-line formatting without literal `\n` sequences.

```bash
git commit -m "Subject line here" -m "$(cat <<'EOF'
## Commit Body

### Context
- Why this change exists, user/ops impact, or key risk (1–3 sentences)

### Added

- Item 1 description
- Item 2 description

### Updated

- Updated **filename** to do something
  - Specific change 1
  - Specific change 2
EOF
)"
```

**Why this works:**
- Heredoc interprets actual newlines correctly
- No escape sequences are created
- Markdown formatting is preserved in git history

## Step 5: Validate Commit (Automatic Hook + Manual Check)

**The hook automatically validates your commit** by checking for literal `\n` sequences. If validation fails, you'll see an error message immediately after commit.

**To manually verify before trusting the hook:**

```bash
git log -1 --format=%B | grep -c '\\n'
```

**Expected output:** `0`

If the output is greater than 0:

**Remediation:**
1. Run: `git reset HEAD~1`
2. Stage files again: `git add <files>`
3. Re-run the commit using the heredoc method in Step 4 above
4. The hook will validate automatically on the second attempt

**Alternative: Manual amend** (if you prefer not to reset):
```bash
git commit --amend
# Edit the message in your editor to use actual newlines, then save
```
