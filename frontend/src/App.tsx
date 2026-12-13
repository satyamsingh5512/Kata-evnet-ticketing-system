import { Navigate, Outlet, Route, Routes } from 'react-router';
import { ManageEventsPage } from './admin/ManageEventsPage';
import { AssistantPage } from './assistant/AssistantPage';
import { LoginPage } from './auth/LoginPage';
import { RegisterPage } from './auth/RegisterPage';
import { RequireAdmin, RequireAuth } from './auth/RequireAuth';
import { MyBookingsPage } from './bookings/MyBookingsPage';
import { MoviesPage } from './discover/MoviesPage';
import { EventsPage } from './events/EventsPage';
import { HomePage } from './home/HomePage';
import { AppLayout } from './layout/AppLayout';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="movies" element={<MoviesPage />} />
        <Route
          element={
            <RequireAuth>
              <Outlet />
            </RequireAuth>
          }
        >
          <Route path="events" element={<EventsPage />} />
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
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
