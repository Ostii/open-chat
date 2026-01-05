import * as vscode from 'vscode';

/**
 * Represents a single chat panel in the editor
 */
export interface ChatPanel {
    panel: vscode.WebviewPanel;
    panelId: string;
    agentId: string;
}

/**
 * Represents a chat message
 */
export interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
}

/**
 * Represents a streaming message from CCR
 */
export interface StreamMessage {
    type: 'streamChunk' | 'streamEnd' | 'streamError';
    content?: string;
    error?: string;
}
