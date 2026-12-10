import { apiRequest } from '../api/client';
import type { Booking, BookingWithEvent } from '../api/types';

export function fetchMyBookings() {
  return apiRequest<BookingWithEvent[]>('/api/bookings/me');
}

export function cancelBooking(bookingId: string) {
  return apiRequest<Booking>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
}
