import * as vscode from 'vscode';
import { ChatPanelManager } from './panel-manager';

export function activate(context: vscode.ExtensionContext) {
    console.log('Open Chat extension is now active');

    const disposable = vscode.commands.registerCommand('openChat.newChat', () => {
        ChatPanelManager.createPanel(context.extensionUri);
    });

    context.subscriptions.push(disposable);

    // Register webview panel serializer to restore panels on reload
    if (vscode.window.registerWebviewPanelSerializer) {
        vscode.window.registerWebviewPanelSerializer('openChat', {
            async deserializeWebviewPanel(webviewPanel: vscode.WebviewPanel, state: any) {
                ChatPanelManager.revivePanel(webviewPanel, context.extensionUri, state);
            }
        });
    }
}

export function deactivate() {}
