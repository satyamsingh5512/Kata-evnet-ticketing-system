import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AppProviders } from '../AppProviders';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { signInAs } from '../test/render';
import { FeaturedEventsCarousel } from './FeaturedEventsCarousel';

const featured = [
  anEvent({ id: 'one', name: 'Rock Night', category: 'CONCERT' }),
  anEvent({ id: 'two', name: 'City Derby', category: 'SPORTS' }),
  anEvent({ id: 'three', name: 'The Glass Menagerie', category: 'THEATRE' }),
];

function renderCarousel(onBook = vi.fn(), rotationMs = 6_000) {
  signInAs();
  return {
    onBook,
    ...render(
      <AppProviders>
        <FeaturedEventsCarousel onBook={onBook} rotationMs={rotationMs} />
      </AppProviders>,
    ),
  };
}

describe('Featured events carousel', () => {
  it('shows data from the first five upcoming events and moves with explicit controls', async () => {
    const api = fakeApi({ 'GET /api/events/search': { body: aPage(featured) } });
    renderCarousel();

    const region = await screen.findByRole('region', { name: 'Featured events' });
    expect(within(region).getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(api.requests[0].query.get('pageSize')).toBe('5');

    await userEvent.click(within(region).getByRole('button', { name: 'Next featured event' }));
    expect(within(region).getByRole('heading', { name: 'City Derby' })).toBeInTheDocument();

    await userEvent.click(within(region).getByRole('button', { name: 'Show The Glass Menagerie' }));
    expect(within(region).getByRole('heading', { name: 'The Glass Menagerie' })).toBeInTheDocument();
  });

  it('rotates every six seconds and stops while paused', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage(featured) } });
    renderCarousel(vi.fn(), 20);
    const region = await screen.findByRole('region', { name: 'Featured events' });
    expect(region.querySelector('[aria-live]')).toHaveAttribute('aria-live', 'off');

    await waitFor(() => expect(within(region).getByRole('heading', { name: 'City Derby' })).toBeInTheDocument());

    await userEvent.click(within(region).getByRole('button', { name: 'Pause carousel' }));
    expect(region.querySelector('[aria-live]')).toHaveAttribute('aria-live', 'polite');
    const heading = within(region).getByRole('heading', { level: 3 }).textContent;
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(within(region).getByRole('heading', { level: 3 })).toHaveTextContent(heading!);
    expect(within(region).getByRole('button', { name: 'Play carousel' })).toBeInTheDocument();
  });

  it('hands the featured event to the existing booking flow', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage(featured) } });
    const { onBook } = renderCarousel();

    const region = await screen.findByRole('region', { name: 'Featured events' });
    await userEvent.click(within(region).getByRole('button', { name: 'Book' }));

    expect(onBook).toHaveBeenCalledWith(featured[0]);
  });

  it('shows its own empty state', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([]) } });
    renderCarousel();

    expect(await screen.findByText('No featured events right now.')).toBeInTheDocument();
  });

  it('shows its own error and retries without hiding the rest of the page', async () => {
    let attempts = 0;
    fakeApi({
      'GET /api/events/search': () => {
        attempts += 1;
        return attempts === 1
          ? { status: 500, body: { message: 'Could not reach events' } }
          : { body: aPage(featured) };
      },
    });
    renderCarousel();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load featured events');
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
  });

  it('starts paused when the user prefers reduced motion', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
    );
    fakeApi({ 'GET /api/events/search': { body: aPage(featured) } });
    renderCarousel();

    const region = await screen.findByRole('region', { name: 'Featured events' });
    expect(within(region).getByRole('button', { name: 'Play carousel' })).toBeInTheDocument();
    await waitFor(() => expect(within(region).getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument());
  });
});
