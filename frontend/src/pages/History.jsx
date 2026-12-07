import RunsTable from '../components/RunsTable.jsx';
import { useExecutions } from '../liveData.js';
import { useSystems } from '../systemsContext.jsx';

/** Execution history: every run of yours the server still holds in memory. */
export default function History() {
  const { data, error, loading } = useExecutions();
  const { systems } = useSystems();
  return (
    <div className="ov">
      <section className="ov-block">
        <div className="ov-head">
          <div>
            <h2>Execution history</h2>
            <p className="muted small">Your runs held in server memory. They expire after a while and clear when the server restarts.</p>
          </div>
        </div>
        <RunsTable runs={data} loading={loading} error={error} systems={systems} />
      </section>
    </div>
  );
}
