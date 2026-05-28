/**
 * AI optimization and streaming chat service.
 */

import apiClient from './api.js';

/**
 * Request AI resume optimization.
 * @param {{ resume_id: number, job_id: number, focus_areas?: string[] }} payload
 * @returns {Promise<object>}
 */
export async function optimizeResume(payload) {
  const { data } = await apiClient.post('/api/v1/ai/optimize', payload);
  return data;
}

/**
 * Suggest natural insertions for a missing keyword.
 * @param {{ keyword: string, resume_section: string, context: object }} payload
 * @returns {Promise<{keyword: string, suggestions: Array<{text: string, example: string, section: string}>}>}
 */
export async function keywordSuggest(payload) {
  const { data } = await apiClient.post('/api/v1/ai/keyword-suggest', payload);
  return data;
}

/**
 * Stream section-level resume optimization.
 * @param {{ section_type: string, original_text: string, job_description: string, tone: string }} payload
 * @param {(chunk: string) => void} onChunk
 * @param {() => void} [onDone]
 * @param {(error: Error) => void} [onError]
 */
export async function streamOptimizeSection(payload, onChunk, onDone, onError) {
  const base = import.meta.env.VITE_API_URL || '';
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_API_KEY;
  if (apiKey) headers['X-API-Key'] = apiKey;

  try {
    const response = await fetch(`${base}/api/v1/ai/optimize-section`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!response.ok || !response.body) {
      throw new Error(`Optimize section failed: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      onChunk(decoder.decode(value, { stream: true }));
    }
    onDone?.();
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error(String(err)));
  }
}

/**
 * Stream chat via SSE.
 * @param {{ message: string, resume_id?: number, job_id?: number }} payload
 * @param {(chunk: string) => void} onChunk
 * @param {() => void} [onDone]
 * @param {(error: Error) => void} [onError]
 */
export async function streamChat(payload, onChunk, onDone, onError) {
  const base = import.meta.env.VITE_API_URL || '';
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_API_KEY;
  if (apiKey) headers['X-API-Key'] = apiKey;

  try {
    const response = await fetch(`${base}/api/v1/ai/chat/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Chat failed: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const payloadStr = line.slice(6).trim();
        if (payloadStr === '[DONE]') {
          onDone?.();
          return;
        }
        try {
          const parsed = JSON.parse(payloadStr);
          if (parsed.text) onChunk(parsed.text);
        } catch {
          /* ignore malformed chunks */
        }
      }
    }
    onDone?.();
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error(String(err)));
  }
}

/**
 * Stream chat with explicit context (no DB lookup).
 * Uses claude-sonnet-4-20250514 and streams SSE or raw chunks.
 *
 * @param {{
 *   message: string,
 *   context: { resume_summary: string, job_title: string, match_score: string, missing_keywords: string[] },
 *   model?: string
 * }} payload
 * @param {(chunk: string) => void} onChunk
 * @param {() => void} [onDone]
 * @param {(error: Error) => void} [onError]
 */
export async function streamChatWithContext(payload, onChunk, onDone, onError) {
  const base = import.meta.env.VITE_API_URL || '';
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_API_KEY;
  if (apiKey) headers['X-API-Key'] = apiKey;

  const body = {
    message: payload.message,
    context: payload.context,
    model: payload.model ?? 'claude-sonnet-4-20250514',
  };

  try {
    const response = await fetch(`${base}/api/v1/ai/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText);
      throw new Error(`Chat failed (${response.status}): ${errText}`);
    }
    if (!response.body) {
      throw new Error('Response body is not readable');
    }

    const contentType = response.headers.get('Content-Type') ?? '';
    const isSSE = contentType.includes('text/event-stream');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      if (isSSE) {
        // Parse server-sent events
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') { onDone?.(); return; }
          try {
            const parsed = JSON.parse(data);
            const text = parsed.text ?? parsed.delta ?? parsed.content ?? '';
            if (text) onChunk(text);
          } catch {
            // plain-text SSE line
            if (data) onChunk(data);
          }
        }
      } else {
        // Raw streaming — flush buffer directly
        if (buffer) {
          onChunk(buffer);
          buffer = '';
        }
      }
    }

    // flush any remaining SSE buffer
    if (isSSE && buffer) {
      for (const line of buffer.split('\n')) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (data && data !== '[DONE]') {
          try { const p = JSON.parse(data); if (p.text) onChunk(p.text); } catch { onChunk(data); }
        }
      }
    }

    onDone?.();
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error(String(err)));
  }
}

/**
 * Stream a tailored cover letter.
 * @param {{ resume_text: string, job_description: string, job_title: string, company_name: string, tone?: string }} payload
 * @param {(chunk: string) => void} onChunk
 * @param {() => void} [onDone]
 * @param {(error: Error) => void} [onError]
 */
export async function streamCoverLetter(payload, onChunk, onDone, onError) {
  const base = import.meta.env.VITE_API_URL || '';
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = import.meta.env.VITE_API_KEY;
  if (apiKey) headers['X-API-Key'] = apiKey;

  try {
    const response = await fetch(`${base}/api/v1/ai/cover-letter`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText);
      throw new Error(`Cover letter failed (${response.status}): ${errText}`);
    }

    if (!response.body) {
      throw new Error('Cover letter response body is not readable');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunkText = decoder.decode(value, { stream: true });
      if (chunkText) onChunk(chunkText);
    }

    onDone?.();
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error(String(err)));
  }
}

/**
 * Create a resume-job match.
 * @param {{ resume_id: number, job_id: number }} payload
 * @returns {Promise<object>}
 */
export async function createMatch(payload) {
  const { data } = await apiClient.post('/api/v1/match/', payload);
  return data;
}

/**
 * Compare resume against multiple jobs.
 * @param {{ resume_id: number, job_ids: number[] }} payload
 * @returns {Promise<object>}
 */
export async function compareJobs(payload) {
  const { data } = await apiClient.post('/api/v1/match/compare', payload);
  return data;
}

/**
 * Download PDF report URL for a match.
 * @param {number} matchId
 * @returns {string}
 */
export function getReportPdfUrl(matchId) {
  const base = import.meta.env.VITE_API_URL || '';
  return `${base}/api/v1/reports/match/${matchId}/pdf`;
}
