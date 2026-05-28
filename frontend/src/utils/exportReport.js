/**
 * Export match analysis as JSON or trigger PDF download.
 */

import { getReportPdfUrl } from '../services/aiService.js';

/**
 * Download PDF report from backend.
 * @param {number} matchId
 */
export function downloadPdfReport(matchId) {
  const url = getReportPdfUrl(matchId);
  const link = document.createElement('a');
  link.href = url;
  link.download = `resumatch_report_${matchId}.pdf`;
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export match data as JSON file.
 * @param {Object} match
 * @param {string} [filename]
 */
export function exportMatchJson(match, filename = 'match-analysis.json') {
  const blob = new Blob([JSON.stringify(match, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
