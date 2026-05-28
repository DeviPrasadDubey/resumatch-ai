import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Card from '../ui/Card.jsx';

const COLORS = ['#10b981', '#ef4444'];

/**
 * Pie chart for matched vs missing skills.
 * @param {Object} props
 * @param {string[]} [props.matched]
 * @param {string[]} [props.missing]
 */
export default function SkillGapChart({ matched = [], missing = [] }) {
  const data = [
    { name: 'Matched', value: matched.length },
    { name: 'Missing', value: missing.length },
  ].filter((d) => d.value > 0);

  return (
    <Card title="Skill Gap Overview">
      {data.length === 0 ? (
        <p className="text-muted">Run analysis to see skill gaps.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={90}
              label={({ name, value }) => `${name}: ${value}`}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
