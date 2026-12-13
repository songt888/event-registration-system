import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { api, ApiError, dateTime } from './api';

type Participant = { name: string; email: string };
type Report = {
  event: { id: string; title: string; startsAt: string; status: string };
  windowEnded: boolean;
  counts: { registered: number; checkedIn: number; notYetCheckedIn: number; noShow: number; cancelled: number };
  attendees: { registrationId: string; participant: Participant; attendance: 'CHECKED_IN' | 'NOT_YET_CHECKED_IN' | 'NO_SHOW'; checkedInAt: string | null }[];
  cancelled: { registrationId: string; participant: Participant; cancelledAt: string; checkedInAt: string | null }[];
};

const time = dateTime;

// F-11: shows the counts and lists exactly as the API returns them.
export function AttendancePage() {
  const { id } = useParams();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    api<Report>(`/events/${id}/attendance`).then(setReport, (err: ApiError) => setError(err));
  }, [id]);

  if (error?.status === 401) return <Navigate to="/login" replace />;
  if (error?.status === 404) return <main><p>Not found</p></main>;
  if (error) return <main><p role="alert">{error.status === 403 ? 'You do not have access to this' : error.message}</p></main>;
  if (!report) return <main><p>Loading...</p></main>;

  const { counts, attendees, cancelled } = report;
  return (
    <main>
      <h1>
        {report.event.title}: {time(report.event.startsAt)}
      </h1>
      <ul>
        <li>Registered {counts.registered}</li>
        <li>Checked in {counts.checkedIn}</li>
        <li>Not yet checked in {counts.notYetCheckedIn}</li>
        <li>No-show {counts.noShow}</li>
        <li>Cancelled {counts.cancelled}</li>
      </ul>
      {attendees.length === 0 && cancelled.length === 0 ? (
        <p>No registrations yet.</p>
      ) : (
        <>
          <div className="table-scroll">
            <table>
              <caption>Attendees</caption>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Attendance</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map((a) => (
                  <tr key={a.registrationId}>
                    <td>{a.participant.name}</td>
                    <td>{a.participant.email}</td>
                    <td>
                      {a.attendance === 'CHECKED_IN' ? `Checked in ${time(a.checkedInAt!)}` : a.attendance === 'NO_SHOW' ? 'No-show' : 'Not yet checked in'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* D-41 (AC-144, G3): no empty table when nothing was cancelled */}
          {cancelled.length === 0 ? (
            <p>No cancelled registrations.</p>
          ) : (
            <div className="table-scroll">
            <table>
              <caption>Cancelled registrations</caption>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Cancelled at</th>
                  <th>Checked in at</th>
                </tr>
              </thead>
              <tbody>
                {cancelled.map((c) => (
                  <tr key={c.registrationId}>
                    <td>{c.participant.name}</td>
                    <td>{c.participant.email}</td>
                    <td className="date">{time(c.cancelledAt)}</td>
                    <td className="date">{c.checkedInAt && time(c.checkedInAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </>
      )}
    </main>
  );
}
