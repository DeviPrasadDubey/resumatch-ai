/**
 * Client-side score utilities for charts and badges.
 */

/**
 * @param {number} score - 0-100
 * @returns {'success'|'warning'|'danger'}
 */
export function getScoreVariant(score) {
  if (score >= 75) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
}

/**
 * @param {number} score
 * @returns {string}
 */
export function getScoreLabel(score) {
  if (score >= 85) return 'Excellent Match';
  if (score >= 70) return 'Good Match';
  if (score >= 50) return 'Moderate Match';
  return 'Needs Improvement';
}

/**
 * @param {Object} scores
 * @returns {Array<{ name: string, value: number }>}
 */
export function scoresToChartData(scores) {
  if (!scores) return [];
  return [
    { name: 'Overall', value: scores.overall ?? 0 },
    { name: 'Semantic', value: scores.semantic ?? 0 },
    { name: 'Keywords', value: scores.keyword ?? 0 },
    { name: 'ATS', value: scores.ats ?? 0 },
  ];
}

/**
 * @param {string[]} matched
 * @param {string[]} missing
 * @returns {Array<{ skill: string, status: string }>}
 */
export function buildSkillGapData(matched = [], missing = []) {
  const matchedItems = matched.map((skill) => ({ skill, status: 'matched' }));
  const missingItems = missing.map((skill) => ({ skill, status: 'missing' }));
  return [...matchedItems, ...missingItems].slice(0, 20);
}
