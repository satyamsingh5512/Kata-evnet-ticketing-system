import { Navigate, Route, Routes } from 'react-router';
import { ManageEventsPage } from './admin/ManageEventsPage';
import { AssistantPage } from './assistant/AssistantPage';
import { LoginPage } from './auth/LoginPage';
import { RegisterPage } from './auth/RegisterPage';
import { RequireAdmin, RequireAuth } from './auth/RequireAuth';
import { MyBookingsPage } from './bookings/MyBookingsPage';
import { EventsPage } from './events/EventsPage';
import { AppLayout } from './layout/AppLayout';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<EventsPage />} />
        <Route path="bookings" element={<MyBookingsPage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route
          path="admin/events"
          element={
            <RequireAdmin>
              <ManageEventsPage />
            </RequireAdmin>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
