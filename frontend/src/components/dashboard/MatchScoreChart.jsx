import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Card from '../ui/Card.jsx';
import { scoresToChartData } from '../../utils/scoreCalculator.js';

/**
 * Bar chart for match score breakdown.
 * @param {Object} props
 * @param {Object|null} props.scores
 */
export default function MatchScoreChart({ scores }) {
  const data = scoresToChartData(scores);

  return (
    <Card title="Score Breakdown">
      {data.length === 0 ? (
        <p className="text-muted">No score data available.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
            <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
