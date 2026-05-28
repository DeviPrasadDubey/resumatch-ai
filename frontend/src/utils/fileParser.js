/**
 * Client-side file text extraction (TXT only; PDF/DOCX via backend).
 */

/**
 * Read plain text file in the browser.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

/**
 * @param {File} file
 * @returns {boolean}
 */
export function isTextFile(file) {
  return file.name.toLowerCase().endsWith('.txt') || file.type === 'text/plain';
}

/**
 * Format bytes for display.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
