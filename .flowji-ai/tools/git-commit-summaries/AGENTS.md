# Git Commit Summaries - Essentials

**Version:** 0.5.4

## What this does
- Post-commit hook writes Markdown summaries to `.flowji-ai/memory/git-summaries/` (created/edited/deleted file lists + stats).
- The `/gc` prompt generates Flowji-formatted commit messages; use heredoc so commit bodies never contain literal `\n`.

## Commit format (short)
- Subject ≤72 chars.
- Body sections (use only what applies): Context (1–3 sentences on intent/impact/risk), Added, Moved, Updated, Ensured, Verified, Removed, Refactored, Extra Notes.
- In Updated: bold filenames, add 2–5 specific sub-bullets per file.

## Atomic Commit Guidelines

**CRITICAL: One commit = one logical concern**

Before committing, verify changes represent a SINGLE concern:
- Do these changes serve one clear purpose/intent?
- Would a reviewer understand them as "one logical thing"?
- Can any be reverted independently without breaking the others?

**Red flags for scope creep:**
- Multiple feature/fix categories (additions + deprecations + refactoring)
- Changes to unrelated systems/modules
- Mix of major changes + minor changes
- Changes affecting more than 2-3 logical domains
- More than ~200 lines changed (unless justified)

**If you detect multiple concerns:**
1. DO NOT commit everything at once
2. Unstage unrelated changes: `git reset HEAD <file>`
3. Commit by concern (one at a time)
4. Re-run `/gc` for remaining changes

**Example:**
```bash
# ✗ WRONG - multi-concern commit
git commit -m "Retire system, graduate specs, add tools, update configs"

# ✓ RIGHT - atomic commits
git commit -m "Retire Beads agent memory system"
git commit -m "Graduate mature spec seeds to formal Specs Kit"
git commit -m "Discover and seed TESSL integration"
```

## Safe commit command (heredoc)
```bash
git commit -m "Subject line" -m "$(cat <<'EOF'
## Commit Body

### Context
- Why this change exists (1–3 sentences)

### Added
- ...

### Updated
- Updated **file.ext** to ...
  - Detail 1
  - Detail 2
EOF
)"
```

## Hooks and summaries
- Summaries live in `.flowji-ai/memory/git-summaries/` (one file per commit).
- If you skip hooks (`--no-verify`), run: `python3 .flowji-ai/tools/git-commit-summaries/post_commit_summary.py`.
- Escaped `\n` in commit messages will be rejected; heredoc avoids that.

## Scripts
- Install/update hooks in a repo: `./.flowji-ai/tools/git-commit-summaries/install_post_commit_hook.sh`
- Global /gc prompt: `./.flowji-ai/tools/git-commit-summaries/install_gc_command.sh`
- Single-repo update/copy: `./.flowji-ai/tools/git-commit-summaries/update_repo.sh` (expects existing .flowji-ai)
- New repo deployment: `./.flowji-ai/tools/git-commit-summaries/deploy_new_repo.sh` (copies toolkit, installs hooks)
- Mass update (uses deployment-registry.md in the source repo): `./.flowji-ai/tools/git-commit-summaries/update_all.sh`

```bash
export GIT_SUMMARY_DIR="docs/summaries"
./.flowji-ai/tools/git-commit-summaries/install_post_commit_hook.sh
```

### Retention Policy

Edit `post_commit_summary.py`:
```python
apply_retention_policy(output_dir, days=180)  # Change days value
```

### Commit Template

Edit template sections:
```
.flowji-ai/tools/git-commit-summaries/templates/commit-template.md
```

## Troubleshooting

### Summaries Not Generating

1. **Check hook exists and is executable:**
   ```bash
   ls -la .git/hooks/post-commit
   chmod +x .git/hooks/post-commit
   ```

2. **Test manually:**
   ```bash
   python3 ./.flowji-ai/tools/git-commit-summaries/post_commit_summary.py
   ```

3. **Check for `--no-verify`:**
   - Hooks skipped if you used `git commit --no-verify`
   - Run Python script manually after commit

### `/gc` Command Not Working

1. **Verify installation:**
   ```bash
   python3 ./.flowji-ai/tools/git-commit-summaries/verify_gc_deployment.py
   ```

2. **Check file locations:**
   - Claude Code: `~/.claude/commands/gc.md`
   - Opencode: `~/.config/opencode/command/gc.md`
   - Codex: `~/.codex/prompts/gc.md`
   - Copilot: `.vscode/settings.json` (per-project)

3. **Auto-fix global commands:**
   ```bash
   python3 ./.flowji-ai/tools/git-commit-summaries/verify_gc_deployment.py --fix
   ```

4. **Scan for Copilot projects:**
   ```bash
   python3 ./.flowji-ai/tools/git-commit-summaries/verify_gc_deployment.py --scan-copilot /path/to/search
   ```

### Escaped Newlines in Commits

**Problem:** Literal `\n` appears instead of actual line breaks, usually when heredoc syntax was not used.

**Detection (preferred):**
```bash
python3 ./.flowji-ai/tools/git-commit-summaries/post_commit_summary.py --validate-only
```
- Prints `✓ Validation skipped` for merge commits or `[git-summary]` auto-commits
- Exits with an error and step-by-step instructions if escaped newlines are found

**Detection (quick check / Step 5):**
```bash
git log -1 --format=%B | grep -c '\\n'
```
Expected output is `0`. Anything greater than zero means the commit message must be fixed.

**Prevention:** Always follow the heredoc workflow in [Safe Commit Execution](#safe-commit-execution) and the Step 5 validation in the `/gc` prompt.

**Fix:**
```bash
# Option 1: Amend the commit message in place
git commit --amend
# Edit the message manually and save

# Option 2: Reset and recommit with heredoc syntax
git reset HEAD~1
git add <files>
git commit -m "Subject" -m "$(cat <<'EOF'
Body text here
EOF
)"
```

**Hook behavior:** When escaped newlines are detected, the post-commit hook prints a loud error, skips summary generation, and exits 0 so the developer can amend or reset without being blocked. Validation automatically skips merge commits and `[git-summary]` auto-commits.

## Deployment Verification

Use the verification script to check all deployments:

```bash
# Check global commands
python3 ./.flowji-ai/tools/git-commit-summaries/verify_gc_deployment.py

# Auto-fix out-of-sync commands
python3 ./.flowji-ai/tools/git-commit-summaries/verify_gc_deployment.py --fix

# Find all Copilot projects
python3 ./.flowji-ai/tools/git-commit-summaries/verify_gc_deployment.py --scan-copilot ~/projects
```

Output shows:
- ✓/✗ installation status for each agent
- Checksum verification
- Copilot project status
- Action items for fixes

## File Structure Reference

```
repo-root/
├── .flowji-ai/
│   ├── memory/
│   │   └── git-summaries/
│   │       └── YYYY-MM-DD--HHMMSSZ.md
│   └── tools/
│       └── git-commit-summaries/
│           ├── post_commit_summary.py
│           ├── verify_gc_deployment.py
│           ├── install_gc_command.sh
│           ├── install_post_commit_hook.sh
│           ├── deploy_to_repo.sh
│           ├── bootstrap_git_summaries.sh
│           ├── hooks/
│           │   ├── post-commit
│           │   └── prepare-commit-msg
│           └── templates/
│               ├── commit-template.md
│               ├── gc-command.md
│               └── session-start-protocol.md
└── .git/
    └── hooks/
        ├── post-commit
        └── prepare-commit-msg
```

## Version History

See [CHANGELOG.md](CHANGELOG.md) for detailed version history.

Current: v0.5.4 - Multi-concern commit detection with scope assessment
