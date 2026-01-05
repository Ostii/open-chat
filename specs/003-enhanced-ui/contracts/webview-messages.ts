/**
 * Webview → Extension Message Contracts
 *
 * These are messages sent from the webview (media/webview.js) to the extension (src/*.ts)
 * via vscode.postMessage() API.
 */

/**
 * User changed permission mode via UI toggle
 */
export interface PermissionModeChangedMessage {
  type: 'permissionModeChanged';
  mode: 'ask' | 'auto' | 'plan';
  yoloMode: boolean;
}

/**
 * User dragged and dropped files into chat input
 */
export interface FilesDroppedMessage {
  type: 'filesDropped';
  filePaths: string[];  // Absolute paths from drag event
}

/**
 * User clicked "Open in Diff Editor" button in a message
 */
export interface OpenDiffEditorMessage {
  type: 'openDiffEditor';
  originalPath: string;       // Absolute path to original file
  modifiedContent: string;    // Modified content to compare against
}

/**
 * User selected a model from the dropdown
 */
export interface ModelSelectedMessage {
  type: 'modelSelected';
  modelId: string;  // e.g., "sonnet", "opus", "haiku"
}

/**
 * User selected a command from the command palette
 */
export interface CommandSelectedMessage {
  type: 'commandSelected';
  commandName: string;  // e.g., "commit", "help"
}

/**
 * User typed "@" to open file picker
 *
 * Extension responds with list of workspace files
 */
export interface OpenFilePickerMessage {
  type: 'openFilePicker';
  searchQuery?: string;  // Optional initial search query
}

/**
 * User selected a file from the file picker
 */
export interface FileSelectedMessage {
  type: 'fileSelected';
  filePath: string;       // Absolute path
  lineRange?: {           // Optional line range
    start: number;        // 1-indexed
    end: number;          // 1-indexed
  };
}

/**
 * User requested command list (for command palette)
 */
export interface RequestCommandsMessage {
  type: 'requestCommands';
}

/**
 * User requested model list (for model dropdown)
 */
export interface RequestModelsMessage {
  type: 'requestModels';
}

/**
 * User requested current permission mode state
 */
export interface RequestPermissionStateMessage {
  type: 'requestPermissionState';
}

/**
 * User clicked "Expand" on a truncated diff
 */
export interface ExpandDiffMessage {
  type: 'expandDiff';
  diffId: string;  // Unique identifier for the diff
}

/**
 * User configured "Always Allow" patterns
 */
export interface UpdateAlwaysAllowPatternsMessage {
  type: 'updateAlwaysAllowPatterns';
  patterns: string[];  // e.g., ["Bash(git:*)", "Read"]
}

/**
 * Union type of all webview-to-extension messages
 */
export type WebviewMessage =
  | PermissionModeChangedMessage
  | FilesDroppedMessage
  | OpenDiffEditorMessage
  | ModelSelectedMessage
  | CommandSelectedMessage
  | OpenFilePickerMessage
  | FileSelectedMessage
  | RequestCommandsMessage
  | RequestModelsMessage
  | RequestPermissionStateMessage
  | ExpandDiffMessage
  | UpdateAlwaysAllowPatternsMessage;
