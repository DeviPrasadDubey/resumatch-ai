/**
 * Hook for streaming AI chat and optimization.
 */

import { useCallback, useState } from 'react';
import { streamChat, optimizeResume } from '../services/aiService.js';

/**
 * @returns {Object} Streaming AI state and handlers
 */
export function useStreamingAI() {
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [streamBuffer, setStreamBuffer] = useState('');
  const [optimization, setOptimization] = useState(null);
  const [error, setError] = useState(null);

  const sendMessage = useCallback(async (message, context = {}) => {
    setStreaming(true);
    setError(null);
    setStreamBuffer('');

    const userMsg = { role: 'user', content: message, id: Date.now() };
    setMessages((prev) => [...prev, userMsg]);

    let assistantText = '';

    await streamChat(
      { message, ...context },
      (chunk) => {
        assistantText += chunk;
        setStreamBuffer(assistantText);
      },
      () => {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: assistantText, id: Date.now() + 1 },
        ]);
        setStreamBuffer('');
        setStreaming(false);
      },
      (err) => {
        setError(err.message);
        setStreaming(false);
      },
    );
  }, []);

  const runOptimization = useCallback(async (payload) => {
    setStreaming(true);
    setError(null);
    try {
      const result = await optimizeResume(payload);
      setOptimization(result);
      return result;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setStreaming(false);
    }
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
    setStreamBuffer('');
    setError(null);
  }, []);

  return {
    messages,
    streaming,
    streamBuffer,
    optimization,
    error,
    sendMessage,
    runOptimization,
    clearChat,
  };
}
