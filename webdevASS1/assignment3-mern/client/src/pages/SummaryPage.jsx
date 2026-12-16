import { useEffect } from 'react';
import { useBoard } from '../context/BoardContext';
import { AREAS } from '../constants';

export default function SummaryPage() {
  const { summary, reports, fetchSummary, fetchReports } = useBoard();

  useEffect(() => {
    fetchSummary();
    fetchReports({ limit: 100 });
  }, [fetchSummary, fetchReports]);

  return (
    <div>
      <section className="panel" aria-labelledby="summary-page-heading">
        <h2 id="summary-page-heading">Board Summary &amp; Area Breakdown</h2>
        <div className="summary-grid">
          <div className="stat-card">
            <div className="stat-value">{summary.total}</div>
            <div className="stat-label">Total Reports</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.confirmed}</div>
            <div className="stat-label">Confirmed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.unverified}</div>
            <div className="stat-label">Unverified</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.resolved}</div>
            <div className="stat-label">Resolved</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.stale}</div>
            <div className="stat-label">Stale (&gt;24h)</div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Area</th>
                <th>Total</th>
                <th>Confirmed</th>
                <th>Unverified</th>
                <th>Resolved</th>
              </tr>
            </thead>
            <tbody>
              {AREAS.map((area) => {
                const areaReports = reports.filter((r) => r.area === area);
                const confirmed = areaReports.filter((r) => r.verified).length;
                const resolved = areaReports.filter((r) => r.status === 'resolved').length;
                return (
                  <tr key={area}>
                    <td><strong>{area}</strong></td>
                    <td>{areaReports.length}</td>
                    <td>{confirmed}</td>
                    <td>{areaReports.length - confirmed}</td>
                    <td>{resolved}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
