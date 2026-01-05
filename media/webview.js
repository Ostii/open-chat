// @ts-check
(function () {
    const vscode = acquireVsCodeApi();

    let isStreaming = false;
    let currentAssistantMessage = null;

    const messagesDiv = document.getElementById('messages');
    const promptInput = document.getElementById('prompt-input');
    const sendButton = document.getElementById('send-button');

    // Load previous state
    const previousState = vscode.getState();
    console.log('Webview loaded. Previous state:', previousState);
    console.log('Panel ID:', PANEL_ID, 'Agent ID:', AGENT_ID);
    if (previousState && previousState.messages) {
        console.log('Restoring', previousState.messages.length, 'messages');
        previousState.messages.forEach(msg => {
            appendMessage(msg.role, msg.content, false);
        });
    } else {
        console.log('No previous messages to restore');
    }

    // Auto-grow textarea
    promptInput.addEventListener('input', () => {
        promptInput.style.height = 'auto';
        promptInput.style.height = promptInput.scrollHeight + 'px';
    });

    // Send or stop button click
    sendButton.addEventListener('click', () => {
        if (isStreaming) {
            stopStreaming();
        } else {
            sendMessage();
        }
    });

    // Send message on Enter (Shift+Enter for newline)
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isStreaming) {
                sendMessage();
            }
        }
    });

    // Handle messages from extension
    window.addEventListener('message', event => {
        const message = event.data;

        switch (message.type) {
            case 'streamChunk':
                handleStreamChunk(message.content);
                break;
            case 'streamEnd':
                handleStreamEnd();
                break;
            case 'streamError':
                handleStreamError(message.error);
                break;
        }
    });

    function sendMessage() {
        const prompt = promptInput.value.trim();
        if (!prompt || isStreaming) return;

        // Add user message to UI
        appendMessage('user', prompt, true);

        // Clear input and reset height
        promptInput.value = '';
        promptInput.style.height = 'auto';

        // Change button to stop mode
        isStreaming = true;
        sendButton.textContent = '■';
        sendButton.title = 'Stop generating';

        // Send to extension
        vscode.postMessage({
            command: 'chat',
            prompt: prompt
        });
    }

    function stopStreaming() {
        vscode.postMessage({ command: 'stop' });
        handleStreamEnd();
    }

    function handleStreamChunk(content) {
        if (!currentAssistantMessage) {
            currentAssistantMessage = appendMessage('assistant', content, true);
        } else {
            currentAssistantMessage.textContent += content;
            scrollToBottom();
        }
    }

    function handleStreamEnd() {
        isStreaming = false;
        currentAssistantMessage = null;
        sendButton.textContent = '↑';
        sendButton.title = 'Send message';
    }

    function handleStreamError(error) {
        appendMessage('assistant', `Error: ${error}`, true);
        handleStreamEnd();
    }

    function appendMessage(role, content, saveState) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        messageDiv.textContent = content;
        messagesDiv.appendChild(messageDiv);
        scrollToBottom();

        if (saveState) {
            saveMessages();
        }

        return messageDiv;
    }

    function scrollToBottom() {
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    function saveMessages() {
        const messages = Array.from(messagesDiv.children).map(div => ({
            role: div.classList.contains('user') ? 'user' : 'assistant',
            content: div.textContent
        }));
        vscode.setState({
            messages,
            panelId: PANEL_ID,
            agentId: AGENT_ID
        });
    }
})();
