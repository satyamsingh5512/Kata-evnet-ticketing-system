import { calculateTotalInCents, findBookingBlocker } from './booking-rules.js';

describe('calculateTotalInCents', () => {
  it('multiplies the ticket price by the number of tickets', () => {
    expect(calculateTotalInCents(150000, 3)).toBe(450000);
  });

  it('is zero for a free event', () => {
    expect(calculateTotalInCents(0, 4)).toBe(0);
  });
});

describe('findBookingBlocker', () => {
  const now = new Date('2026-12-10T10:00:00Z');
  const upcoming = { startsAt: new Date('2026-12-11T10:00:00Z'), seatsAvailable: 5 };

  it('allows a booking that fits the seats of an upcoming event', () => {
    expect(findBookingBlocker(upcoming, 5, now)).toBeNull();
  });

  it('blocks when the event does not exist', () => {
    expect(findBookingBlocker(null, 1, now)).toBe('EVENT_NOT_FOUND');
  });

  it('blocks when the event starts right now', () => {
    expect(findBookingBlocker({ ...upcoming, startsAt: now }, 1, now)).toBe('EVENT_STARTED');
  });

  it('blocks when the event has already started, even if seats are left', () => {
    const started = { ...upcoming, startsAt: new Date('2026-12-10T09:00:00Z') };

    expect(findBookingBlocker(started, 1, now)).toBe('EVENT_STARTED');
  });

  it('blocks when more tickets are asked for than seats are left', () => {
    expect(findBookingBlocker(upcoming, 6, now)).toBe('NOT_ENOUGH_SEATS');
  });
});
