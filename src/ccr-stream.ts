import { ChatPanelManager } from './panel-manager';

/**
 * Streams a chat completion from CCR
 */
export async function streamChatCompletion(
    prompt: string,
    panelId: string,
    manager: typeof ChatPanelManager
): Promise<void> {
    try {
        const response = await fetch('http://127.0.0.1:3456/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer e13accf79050b2dfff16910078204c63'
            },
            body: JSON.stringify({
                model: 'glm,glm-4.7',
                messages: [{ role: 'user', content: prompt }],
                stream: true
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
            throw new Error('Failed to get response reader');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') {
                        manager.postToPanel(panelId, { type: 'streamEnd' });
                        return;
                    }

                    try {
                        const parsed = JSON.parse(data);
                        const content = parsed.choices?.[0]?.delta?.content;
                        if (content) {
                            manager.postToPanel(panelId, {
                                type: 'streamChunk',
                                content
                            });
                        }
                    } catch (e) {
                        console.error('Failed to parse SSE data:', data);
                    }
                }
            }
        }

        manager.postToPanel(panelId, { type: 'streamEnd' });
    } catch (error) {
        console.error('Stream error:', error);
        manager.postToPanel(panelId, {
            type: 'streamError',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
}
