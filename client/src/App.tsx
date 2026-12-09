import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AttendancePage } from './AttendancePage';
import { AuthProvider } from './auth';
import { CreateEventPage } from './CreateEventPage';
import { Desktop3D } from './Desktop3D';
import { Sparkles } from './Sparkles';
import { SummaryPage } from './SummaryPage';
import { EventRegistrationsPage } from './EventRegistrationsPage';
import { EventDetailPage, EventsPage } from './EventsPage';
import { MyEventsPage } from './MyEventsPage';
import { MyRegistrationsPage } from './MyRegistrationsPage';
import { Layout } from './Layout';
import { LoginPage } from './LoginPage';

export function App() {
  return (
    <BrowserRouter>
      <Desktop3D />
      <Sparkles />
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Layout />}>
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/my/registrations" element={<MyRegistrationsPage />} />
            <Route path="/organizer/events" element={<MyEventsPage />} />
            <Route path="/organizer/events/new" element={<CreateEventPage />} />
            <Route path="/organizer/events/:id/edit" element={<CreateEventPage />} />
            <Route path="/organizer/events/:id/registrations" element={<EventRegistrationsPage />} />
            <Route path="/organizer/events/:id/attendance" element={<AttendancePage />} />
            <Route path="/organizer/summary" element={<SummaryPage />} />
            <Route path="*" element={<main><h1>Not found</h1></main>} />
          </Route>
          <Route path="/" element={<Navigate to="/events" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
