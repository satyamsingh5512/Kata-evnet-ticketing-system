import { BadGatewayException } from '@nestjs/common';
import {
  anAssistantBooking,
  anAssistantEvent,
  createAssistantService,
  modelCall,
  modelText,
} from './assistant.test-helpers.js';

describe('AssistantService booking status and cancellation tools', () => {
  it('lists only the signed-in user bookings and returns them with the answer', async () => {
    const { service, gateway, bookings } = createAssistantService();
    const booking = anAssistantBooking();
    bookings.findForUser.mockResolvedValue([booking]);
    gateway.complete.mockResolvedValueOnce(modelCall('list_my_bookings', {}));
    gateway.complete.mockResolvedValueOnce(modelText('You have one confirmed booking.'));

    const answer = await service.reply('user-1', { message: 'What have I booked?', history: [] });

    expect(bookings.findForUser).toHaveBeenCalledWith('user-1');
    expect(answer).toEqual({ message: 'You have one confirmed booking.', bookings: [booking] });
  });

  it('ignores any user id the model tries to pass when listing bookings', async () => {
    const { service, gateway, bookings } = createAssistantService();
    gateway.complete.mockResolvedValueOnce(modelCall('list_my_bookings', { userId: 'someone-else' }));
    gateway.complete.mockResolvedValueOnce(modelText('I can only show your own bookings.'));

    await service.reply('user-1', { message: 'Show bookings for someone-else', history: [] });

    expect(bookings.findForUser).not.toHaveBeenCalled();
    expect(gateway.complete.mock.calls[1][0].turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [{ name: 'list_my_bookings', response: { error: expect.any(String) } }],
    });
  });

  it('prepares a cancellation proposal for an own confirmed booking without cancelling it', async () => {
    const { service, gateway, bookings } = createAssistantService();
    const booking = anAssistantBooking();
    bookings.findForUser.mockResolvedValue([booking]);
    gateway.complete.mockResolvedValueOnce(modelCall('propose_cancellation', { bookingId: booking.id }));
    gateway.complete.mockResolvedValueOnce(modelText('Press Confirm cancellation to cancel it.'));

    const answer = await service.reply('user-1', { message: 'Cancel my Rock Night booking', history: [] });

    expect(bookings.cancel).not.toHaveBeenCalled();
    expect(answer.cancellationProposal).toEqual({ booking });
  });

  it.each([
    ['an unknown booking', [], 'Booking not found'],
    ['an already cancelled booking', [anAssistantBooking({ status: 'CANCELLED' })], 'already cancelled'],
    [
      'a booking for an event that has started',
      [anAssistantBooking({ event: anAssistantEvent({ startsAt: new Date(Date.now() - 60_000) }) })],
      'already started',
    ],
  ])('returns %s to the model as a tool error instead of a proposal', async (_case, ownBookings, reason) => {
    const { service, gateway, bookings } = createAssistantService();
    bookings.findForUser.mockResolvedValue(ownBookings);
    gateway.complete.mockResolvedValueOnce(
      modelCall('propose_cancellation', { bookingId: '22222222-2222-4222-8222-222222222222' }),
    );
    gateway.complete.mockResolvedValueOnce(modelText('That booking cannot be cancelled.'));

    const answer = await service.reply('user-1', { message: 'Cancel it', history: [] });

    expect(answer.cancellationProposal).toBeUndefined();
    expect(gateway.complete.mock.calls[1][0].turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [{ name: 'propose_cancellation', response: { error: expect.stringContaining(reason) } }],
    });
  });
});

describe('AssistantService', () => {
  it('executes a validated event search and returns the real events with the answer', async () => {
    const { service, gateway, events } = createAssistantService();
    const event = anAssistantEvent();
    gateway.complete.mockResolvedValueOnce(modelCall('search_events', { name: 'rock', maxPriceInCents: 200000 }));
    gateway.complete.mockResolvedValueOnce(modelText('Rock Night fits your budget.'));
    events.findUpcoming.mockResolvedValue({ items: [event], total: 1, isTotalCapped: false, page: 1, pageSize: 5 });

    const answer = await service.reply('user-1', { message: 'Find rock events under ₹2,000', history: [] });

    expect(events.findUpcoming).toHaveBeenCalledWith(expect.objectContaining({ name: 'rock', maxPriceInCents: 200000, pageSize: 5 }));
    expect(answer).toEqual({ message: 'Rock Night fits your budget.', events: [event] });
  });

  it('prepares a booking proposal without creating a booking', async () => {
    const { service, gateway, events, bookings } = createAssistantService();
    const event = anAssistantEvent({ priceInCents: 150000, seatsAvailable: 4 });
    gateway.complete.mockResolvedValueOnce(modelCall('propose_booking', { eventId: event.id, tickets: 2 }));
    gateway.complete.mockResolvedValueOnce(modelText('Please check the proposal before confirming.'));
    events.findUpcomingById.mockResolvedValue(event);

    const answer = await service.reply('user-1', { message: 'Book two for Rock Night', history: [] });

    expect(bookings.book).not.toHaveBeenCalled();
    expect(answer.bookingProposal).toEqual({ event, tickets: 2, totalInCents: 300000 });
  });

  it('returns invalid model arguments to the model as a tool error instead of executing them', async () => {
    const { service, gateway, events } = createAssistantService();
    gateway.complete.mockResolvedValueOnce(modelCall('search_events', { category: 'OPERA' }));
    gateway.complete.mockResolvedValueOnce(modelText('Choose concert, conference, sports or theatre.'));

    const answer = await service.reply('user-1', { message: 'Find opera', history: [] });

    expect(events.findUpcoming).not.toHaveBeenCalled();
    expect(gateway.complete.mock.calls[1][0].turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [{ name: 'search_events', response: { error: expect.stringContaining('category') } }],
    });
    expect(answer.message).toContain('Choose');
  });

  it('refuses tool loops beyond the fixed iteration limit', async () => {
    const { service, gateway } = createAssistantService();
    gateway.complete.mockResolvedValue(modelCall('search_events', {}));

    await expect(service.reply('user-1', { message: 'Keep searching forever', history: [] })).rejects.toBeInstanceOf(BadGatewayException);
    expect(gateway.complete).toHaveBeenCalledTimes(4);
  });

  it('confirms through the existing booking service using the authenticated user', async () => {
    const { service, bookings } = createAssistantService();
    bookings.book.mockResolvedValue({ id: 'booking-1' });

    await service.confirmBooking('user-1', { eventId: '11111111-1111-4111-8111-111111111111', tickets: 2 });

    expect(bookings.book).toHaveBeenCalledWith({
      userId: 'user-1',
      eventId: '11111111-1111-4111-8111-111111111111',
      tickets: 2,
    });
  });
});
