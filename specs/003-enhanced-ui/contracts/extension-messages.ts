/**
 * Extension → Webview Message Contracts
 *
 * These are messages sent from the extension (src/*.ts) to the webview (media/webview.js)
 * via webviewPanel.webview.postMessage() API.
 */

import {
  PermissionModeConfig,
  FileReference,
  CommandDefinition,
  ModelPreference,
  DiffDisplayData
} from './data-model';

/**
 * Send current permission mode configuration to webview
 */
export interface PermissionModeStateMessage {
  type: 'permissionModeState';
  config: PermissionModeConfig;
}

/**
 * Send resolved file references back to webview after drop/selection
 */
export interface FileReferencesResolvedMessage {
  type: 'fileReferencesResolved';
  files: FileReference[];
}

/**
 * Send list of available commands for command palette
 */
export interface CommandsListMessage {
  type: 'commandsList';
  commands: CommandDefinition[];
}

/**
 * Send model state and available models to webview
 */
export interface ModelStateMessage {
  type: 'modelState';
  preference: ModelPreference;
  availableModels: Array<{
    id: string;
    displayName: string;
    description?: string;
  }>;
}

/**
 * Send diff data for inline rendering in chat message
 */
export interface DiffDataMessage {
  type: 'diffData';
  diff: DiffDisplayData;
  messageId: string;  // Associate with specific message
}

/**
 * Send list of workspace files for file picker
 */
export interface WorkspaceFilesMessage {
  type: 'workspaceFiles';
  files: Array<{
    path: string;           // Absolute path
    relativePath: string;   // Workspace-relative path
    language: string;       // File language
  }>;
}

/**
 * Send expanded diff content after user clicks "Expand"
 */
export interface ExpandedDiffMessage {
  type: 'expandedDiff';
  diffId: string;
  fullDiffData: DiffDisplayData;
}

/**
 * Notify webview that diff editor was opened successfully
 */
export interface DiffEditorOpenedMessage {
  type: 'diffEditorOpened';
  success: boolean;
  error?: string;
}

/**
 * Notify webview that model switch was successful
 */
export interface ModelSwitchedMessage {
  type: 'modelSwitched';
  modelId: string;
  success: boolean;
  error?: string;
}

/**
 * Notify webview of thinking/loading state
 */
export interface ThinkingStateMessage {
  type: 'thinkingState';
  state: 'idle' | 'thinking' | 'streaming';
  intensity?: 'subtle' | 'normal' | 'prominent';
}

/**
 * Send error message to display in webview
 */
export interface ErrorMessage {
  type: 'error';
  message: string;
  details?: string;
}

/**
 * Union type of all extension-to-webview messages
 */
export type ExtensionMessage =
  | PermissionModeStateMessage
  | FileReferencesResolvedMessage
  | CommandsListMessage
  | ModelStateMessage
  | DiffDataMessage
  | WorkspaceFilesMessage
  | ExpandedDiffMessage
  | DiffEditorOpenedMessage
  | ModelSwitchedMessage
  | ThinkingStateMessage
  | ErrorMessage;
