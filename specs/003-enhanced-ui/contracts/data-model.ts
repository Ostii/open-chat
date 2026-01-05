/**
 * Data Model Type Definitions
 *
 * TypeScript interfaces for all entities defined in data-model.md
 */

/**
 * User's permission preferences for controlling file modifications and tool execution
 */
export interface PermissionModeConfig {
  mode: 'ask' | 'auto' | 'plan';
  alwaysAllowPatterns: string[];
  yoloMode: boolean;
  lastModified: Date;
}

/**
 * Reference to a workspace file with optional line range
 */
export interface FileReference {
  filePath: string;
  relativePath: string;
  lineStart: number | null;
  lineEnd: number | null;
  language: string;
  content: string;
  exists: boolean;
}

/**
 * Available slash command (built-in or custom)
 */
export interface CommandDefinition {
  name: string;
  description: string;
  usage: string;
  category: 'builtin' | 'global' | 'workspace';
  allowedTools: string[];
  model: string | null;
}

/**
 * User's selected model for a chat session
 */
export interface ModelPreference {
  modelId: string;
  displayName: string;
  selectionTime: Date;
  sessionId: string;
}

/**
 * File modification information for inline diff rendering
 */
export interface DiffDisplayData {
  filePath: string;
  relativePath: string;
  language: string;
  diffString: string;
  hunks: DiffHunk[];
  truncated: boolean;
  totalLines: number;
  displayedLines: number;
}

/**
 * Parsed diff hunk (section of changes)
 */
export interface DiffHunk {
  oldStart: number;      // @@ -oldStart,oldLines +newStart,newLines @@
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: DiffLine[];
}

/**
 * Individual line in a diff
 */
export interface DiffLine {
  type: 'context' | 'add' | 'remove';
  content: string;
  oldLineNo: number | null;
  newLineNo: number | null;
}
