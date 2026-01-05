#!/bin/bash
# Safe toolkit update - only updates core git-commit-summaries files
# Does NOT touch prompts/, custom content, or memory/

set -e

if [ -z "$1" ]; then
    echo "Error: Target repository path required"
    echo "Usage: $0 /path/to/target/repo"
    exit 1
fi

TARGET_REPO="$1"

if [ ! -d "$TARGET_REPO" ]; then
    echo "Error: Directory does not exist: $TARGET_REPO"
    exit 1
fi

if [ ! -d "$TARGET_REPO/.flowji-ai" ]; then
    echo "Error: Target repo doesn't have .flowji-ai directory"
    echo "Use deploy_new_repo.sh for initial installation"
    exit 1
fi

# Get the toolkit root (3 levels up from this script)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
TOOLKIT_ROOT="$( cd "$SCRIPT_DIR/../../.." && pwd )"

echo "🔄 Updating git-commit-summaries toolkit core files..."
echo "Source: $TOOLKIT_ROOT/.flowji-ai/tools/git-commit-summaries"
echo "Target: $TARGET_REPO/.flowji-ai/tools/git-commit-summaries"
echo ""

# Create target directory if it doesn't exist
mkdir -p "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries"

# Copy only specific core files (safe, won't touch custom content)
CORE_FILES=(
    "post_commit_summary.py"
    "install_post_commit_hook.sh"
    "deploy_new_repo.sh"
    "update_repo.sh"
    "update_all.sh"
    "verify_gc_deployment.py"
    "AGENTS.md"
    "CHANGELOG.md"
    "CLAUDE.md"
    "VERSION"
)

echo "Copying core toolkit files:"
for file in "${CORE_FILES[@]}"; do
    if [ -f "$TOOLKIT_ROOT/.flowji-ai/tools/git-commit-summaries/$file" ]; then
        cp -v "$TOOLKIT_ROOT/.flowji-ai/tools/git-commit-summaries/$file" \
             "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries/$file"
    fi
done

# Copy hook templates
echo ""
echo "Copying git hook templates:"
mkdir -p "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries/hooks"
cp -v "$TOOLKIT_ROOT/.flowji-ai/tools/git-commit-summaries/hooks/"* \
     "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries/hooks/"

# Copy commit template (safe - project-specific content goes elsewhere)
echo ""
echo "Copying commit template:"
mkdir -p "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries/templates"
cp -v "$TOOLKIT_ROOT/.flowji-ai/tools/git-commit-summaries/templates/commit-template.md" \
     "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries/templates/commit-template.md"

# Copy gc-command template
cp -v "$TOOLKIT_ROOT/.flowji-ai/tools/git-commit-summaries/templates/gc-command.md" \
     "$TARGET_REPO/.flowji-ai/tools/git-commit-summaries/templates/gc-command.md"

# Update top-level AGENTS.md managed block
echo ""
echo "Updating AGENTS.md managed block..."
cd "$TARGET_REPO"
./.flowji-ai/tools/git-commit-summaries/install_post_commit_hook.sh --update-agents-only 2>/dev/null || {
    echo "Note: AGENTS.md update skipped (may not exist or hook installer doesn't support --update-agents-only)"
}

echo ""
echo "✓ Core toolkit files updated!"
echo ""
echo "📝 What was updated:"
echo "  - Python script (post_commit_summary.py)"
echo "  - Shell scripts (installers, deployers)"
echo "  - Git hooks (templates)"
echo "  - Documentation (AGENTS.md, CHANGELOG.md)"
echo "  - Commit templates"
echo ""
echo "✅ What was NOT touched:"
echo "  - .flowji-ai/memory/ (all git summaries preserved)"
echo "  - .flowji-ai/prompts/ (custom prompts preserved)"
echo "  - Any other custom directories in .flowji-ai/"
echo ""
echo "Next: Make a test commit to verify hooks still work"
