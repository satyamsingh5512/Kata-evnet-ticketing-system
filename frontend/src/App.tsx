import { Outlet, Route, Routes } from 'react-router';
import { ManageEventsPage } from './admin/ManageEventsPage';
import { AssistantPage } from './assistant/AssistantPage';
import { LoginPage } from './auth/LoginPage';
import { RegisterPage } from './auth/RegisterPage';
import { RequireAdmin, RequireAuth } from './auth/RequireAuth';
import { MyBookingsPage } from './bookings/MyBookingsPage';
import { ActivityDetailPage, ExperienceDetailPage, MovieDetailPage } from './discover/DetailPages';
import { MoviesPage } from './discover/MoviesPage';
import { EventsPage } from './events/EventsPage';
import { HomePage } from './home/HomePage';
import { AppLayout } from './layout/AppLayout';
import {
  AboutPage,
  CorporatesPage,
  GiftCardsPage,
  HelpPage,
  ListYourShowPage,
  NotFoundPage,
  OffersPage,
  PrivacyPage,
  StreamPage,
  TermsPage,
} from './layout/InfoPages';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="movies" element={<MoviesPage />} />
        <Route path="movies/:movieId" element={<MovieDetailPage />} />
        <Route path="experiences/:experienceId" element={<ExperienceDetailPage />} />
        <Route path="activities/:activityId" element={<ActivityDetailPage />} />
        <Route path="stream" element={<StreamPage />} />
        <Route path="offers" element={<OffersPage />} />
        <Route path="list-your-show" element={<ListYourShowPage />} />
        <Route path="corporates" element={<CorporatesPage />} />
        <Route path="gift-cards" element={<GiftCardsPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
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
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
