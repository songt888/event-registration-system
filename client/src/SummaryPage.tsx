import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api, ApiError, dateTime } from './api';

// F-12 (FR-14): the owner's totals and one row per own event, exactly as GET /api/organizer/summary returns them.
type Counts = { registered: number; checkedIn: number; notYetCheckedIn: number; noShow: number; cancelled: number };
type Row = Counts & { id: string; title: string; status: string; startsAt: string; capacity: number; remainingPlaces: number };

const LABELS: [keyof Counts, string][] = [
  ['registered', 'Registered'],
  ['checkedIn', 'Checked in'],
  ['notYetCheckedIn', 'Not yet checked in'],
  ['noShow', 'No-show'],
  ['cancelled', 'Cancelled'],
];

export function SummaryPage() {
  const [data, setData] = useState<{ totals: Counts; events: Row[] } | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    api<{ totals: Counts; events: Row[] }>('/organizer/summary').then(setData, (err: ApiError) => setError(err));
  }, []);

  if (error?.status === 401) return <Navigate to="/login" replace />;
  if (error) return <main><p role="alert">{error.status === 403 ? 'You do not have access to this' : error.message}</p></main>;
  if (!data) return <main><p>Loading...</p></main>;

  return (
    <main>
      <h1>Summary</h1>
      <ul className="counts">
        {LABELS.map(([key, label]) => (
          <li key={key}>
            {label} {data.totals[key]}
          </li>
        ))}
      </ul>
      {data.events.length === 0 ? (
        <p>No events yet.</p>
      ) : (
        <div className="table-scroll">
        <table aria-label="Events">
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Starts</th>
              <th>Remaining places</th>
              {LABELS.map(([key, label]) => (
                <th key={key} className={key === 'noShow' ? 'one-line' : undefined}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.events.map((e) => (
              <tr key={e.id}>
                <td>{e.title}</td>
                <td><span className={`led led-${e.status.toLowerCase()}`}>{e.status}</span></td>
                <td className="date">{dateTime(e.startsAt)}</td>
                <td>{e.remainingPlaces}</td>
                {LABELS.map(([key]) => (
                  <td key={key}>{e[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </main>
  );
}
