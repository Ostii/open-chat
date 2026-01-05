import * as vscode from 'vscode';
import { ChatPanel } from './types';
import { streamChatCompletion } from './ccr-stream';

/**
 * Manages multiple chat panels
 */
export class ChatPanelManager {
    private static panels: Map<string, ChatPanel> = new Map();
    private static panelCounter = 0;

    /**
     * Creates a new chat panel
     */
    public static createPanel(extensionUri: vscode.Uri): void {
        const panelId = `chat-${Date.now()}-${++this.panelCounter}`;
        const agentId = `agent-${panelId}`;

        const panel = vscode.window.createWebviewPanel(
            'openChat',
            `Chat ${this.panelCounter}`,
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'media')]
            }
        );

        // Set panel icon
        panel.iconPath = {
            light: vscode.Uri.parse('data:image/svg+xml;base64,' + Buffer.from('<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="6" stroke="#7e183c" stroke-width="1.5" fill="none"/><circle cx="5" cy="7" r="1" fill="#7e183c"/><circle cx="11" cy="7" r="1" fill="#7e183c"/><path d="M5 10 Q8 12 11 10" stroke="#7e183c" stroke-width="1.5" fill="none"/></svg>').toString('base64')),
            dark: vscode.Uri.parse('data:image/svg+xml;base64,' + Buffer.from('<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="6" stroke="#ff6b9d" stroke-width="1.5" fill="none"/><circle cx="5" cy="7" r="1" fill="#ff6b9d"/><circle cx="11" cy="7" r="1" fill="#ff6b9d"/><path d="M5 10 Q8 12 11 10" stroke="#ff6b9d" stroke-width="1.5" fill="none"/></svg>').toString('base64'))
        };

        const chatPanel: ChatPanel = { panel, panelId, agentId };
        this.panels.set(panelId, chatPanel);

        // Set HTML content
        panel.webview.html = this.getHtml(panel.webview, extensionUri, panelId, agentId);

        // Handle messages from webview
        panel.webview.onDidReceiveMessage(
            async (message) => {
                await this.handleMessage(message, panelId);
            }
        );

        // Handle panel disposal
        panel.onDidDispose(() => {
            this.panels.delete(panelId);
            console.log(`Panel ${panelId} disposed. Active panels: ${this.panels.size}`);
        });

        console.log(`Created panel ${panelId}. Active panels: ${this.panels.size}`);
    }

    /**
     * Posts a message to a specific panel
     */
    public static postToPanel(panelId: string, message: any): void {
        const chatPanel = this.panels.get(panelId);
        if (chatPanel) {
            chatPanel.panel.webview.postMessage(message);
        }
    }

    /**
     * Gets all active panels (for debugging)
     */
    public static getAll(): Map<string, ChatPanel> {
        return this.panels;
    }

    /**
     * Revives a panel after reload
     */
    public static revivePanel(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, state: any): void {
        console.log('Reviving panel with state:', state);
        const panelId = state?.panelId || `chat-${Date.now()}-${++this.panelCounter}`;
        const agentId = state?.agentId || `agent-${panelId}`;
        console.log('Reviving with panelId:', panelId, 'agentId:', agentId);

        // Set panel icon
        panel.iconPath = {
            light: vscode.Uri.parse('data:image/svg+xml;base64,' + Buffer.from('<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="6" stroke="#7e183c" stroke-width="1.5" fill="none"/><circle cx="5" cy="7" r="1" fill="#7e183c"/><circle cx="11" cy="7" r="1" fill="#7e183c"/><path d="M5 10 Q8 12 11 10" stroke="#7e183c" stroke-width="1.5" fill="none"/></svg>').toString('base64')),
            dark: vscode.Uri.parse('data:image/svg+xml;base64,' + Buffer.from('<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="6" stroke="#ff6b9d" stroke-width="1.5" fill="none"/><circle cx="5" cy="7" r="1" fill="#ff6b9d"/><circle cx="11" cy="7" r="1" fill="#ff6b9d"/><path d="M5 10 Q8 12 11 10" stroke="#ff6b9d" stroke-width="1.5" fill="none"/></svg>').toString('base64'))
        };

        const chatPanel: ChatPanel = { panel, panelId, agentId };
        this.panels.set(panelId, chatPanel);

        // Set HTML content
        console.log('Setting HTML for revived panel');
        panel.webview.html = this.getHtml(panel.webview, extensionUri, panelId, agentId);
        console.log('HTML set for revived panel');

        // Handle messages from webview
        panel.webview.onDidReceiveMessage(
            async (message) => {
                await this.handleMessage(message, panelId);
            }
        );

        // Handle panel disposal
        panel.onDidDispose(() => {
            this.panels.delete(panelId);
            console.log(`Panel ${panelId} disposed. Active panels: ${this.panels.size}`);
        });

        console.log(`Revived panel ${panelId}. Active panels: ${this.panels.size}`);
    }

    /**
     * Handles messages from webview
     */
    private static async handleMessage(message: any, panelId: string): Promise<void> {
        switch (message.command) {
            case 'chat':
                await streamChatCompletion(message.prompt, panelId, this);
                break;
            case 'stop':
                // TODO: Implement stop functionality
                console.log('Stop command received');
                break;
            default:
                console.log('Unknown command:', message.command);
        }
    }

    /**
     * Generates HTML for the webview
     */
    private static getHtml(webview: vscode.Webview, extensionUri: vscode.Uri, panelId: string, agentId: string): string {
        const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'webview.js'));
        const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'style.css'));
        const nonce = this.getNonce();

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="${styleUri}" rel="stylesheet">
    <title>Open Chat</title>
</head>
<body>
    <div id="chat-container">
        <div id="messages"></div>
        <div id="input-area">
            <div id="input-wrapper">
                <textarea id="prompt-input" placeholder="Esc to focus or unfocus chat" rows="1"></textarea>
                <button id="send-button" class="icon-button" title="Send message">↑</button>
            </div>
            <div id="toolbar">
                <div id="toolbar-left">
                </div>
                <div id="toolbar-right">
                </div>
            </div>
        </div>
    </div>
    <script nonce="${nonce}">
        const PANEL_ID = '${panelId}';
        const AGENT_ID = '${agentId}';
    </script>
    <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
    }

    private static getNonce(): string {
        let text = '';
        const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        for (let i = 0; i < 32; i++) {
            text += possible.charAt(Math.floor(Math.random() * possible.length));
        }
        return text;
    }
}
