import { getBookingBlocker } from './bookability';

describe('getBookingBlocker', () => {
  const now = new Date('2027-01-10T10:00:00Z');

  it('allows booking an upcoming event with seats left', () => {
    expect(getBookingBlocker({ startsAt: '2027-01-11T10:00:00Z', seatsAvailable: 3 }, now)).toBeNull();
  });

  it('blocks a sold-out event', () => {
    expect(getBookingBlocker({ startsAt: '2027-01-11T10:00:00Z', seatsAvailable: 0 }, now)).toBe('sold-out');
  });

  it('blocks an event that starts now or earlier', () => {
    expect(getBookingBlocker({ startsAt: '2027-01-10T10:00:00Z', seatsAvailable: 3 }, now)).toBe('started');
  });

  it('reports started before sold out, since that is what stops the booking for good', () => {
    expect(getBookingBlocker({ startsAt: '2027-01-09T10:00:00Z', seatsAvailable: 0 }, now)).toBe('started');
  });
});
