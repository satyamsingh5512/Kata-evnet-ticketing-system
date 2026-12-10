// The event fields the API exposes. Shared by events and bookings so both return the same shape.
export const publicEventFields = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  priceInCents: true,
  seatsAvailable: true,
} as const;
