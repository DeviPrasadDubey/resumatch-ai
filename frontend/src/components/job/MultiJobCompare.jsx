import JobMatchCard from './JobMatchCard.jsx';
import Loader from '../ui/Loader.jsx';

/**
 * Display multi-job comparison results.
 * @param {Object} props
 * @param {Object|null} props.results
 * @param {boolean} [props.loading]
 */
export default function MultiJobCompare({ results, loading }) {
  if (loading) return <Loader message="Comparing jobs..." />;

  if (!results?.comparisons?.length) {
    return <p className="text-muted">Select jobs and run comparison to see results.</p>;
  }

  return (
    <div className="compare-grid">
      {results.comparisons.map((item) => (
        <JobMatchCard
          key={item.job_id}
          title={item.job_title}
          company={item.company}
          scores={item.scores}
        />
      ))}
    </div>
  );
}
