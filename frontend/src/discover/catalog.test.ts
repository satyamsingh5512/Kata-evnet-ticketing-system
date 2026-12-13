import { formatPriceFrom, formatVotes, loadCatalog, selectForCity, suggest } from './catalog';

describe('Discovery catalog', () => {
  it('has at least 10 movies and 8 events in every row for every city', async () => {
    const catalog = await loadCatalog();

    for (const city of catalog.cities) {
      const selection = selectForCity(catalog, city);
      expect(selection.movies.length, `${city} movies`).toBeGreaterThanOrEqual(10);
      expect(selection.premieres.length, `${city} premieres`).toBeGreaterThanOrEqual(8);
      expect(selection.laughter.length, `${city} laughter`).toBeGreaterThanOrEqual(8);
      expect(selection.outdoor.length, `${city} outdoor`).toBeGreaterThanOrEqual(8);
      expect(selection.sports.length, `${city} sports`).toBeGreaterThanOrEqual(8);
    }
  });

  it('filters city-only titles to their city', async () => {
    const catalog = await loadCatalog();
    const titles = (city: string) => selectForCity(catalog, city).movies.map((movie) => movie.title);

    expect(titles('Bengaluru')).toContain('Silk Board Standstill');
    expect(titles('Mumbai')).not.toContain('Silk Board Standstill');
    expect(titles('Mumbai')).toContain('Local Fast to Churchgate');
  });

  it('suggests movies and events for the chosen city once two letters are typed', async () => {
    const catalog = await loadCatalog();

    expect(suggest(catalog, 'Bengaluru', 'l')).toEqual([]);
    expect(suggest(catalog, 'Bengaluru', 'LEDGER')).toEqual([{ id: 'm-01', title: 'The Monsoon Ledger', kind: 'Movie' }]);
    expect(suggest(catalog, 'Bengaluru', 'traffic')).toEqual([{ id: 'e-l07', title: 'Traffic Jam Tales', kind: 'Event' }]);
    expect(suggest(catalog, 'Mumbai', 'traffic')).toEqual([]);
    expect(suggest(catalog, 'Bengaluru', 'a').length).toBe(0);
    expect(suggest(catalog, 'Bengaluru', 'an').length).toBeLessThanOrEqual(6);
  });

  it('formats votes and prices the way the cards print them', () => {
    expect(formatVotes(42100)).toBe('42.1K Votes');
    expect(formatVotes(42000)).toBe('42K Votes');
    expect(formatVotes(950)).toBe('950 Votes');
    expect(formatPriceFrom(499)).toBe('₹499 onwards');
    expect(formatPriceFrom(2499)).toBe('₹2,499 onwards');
    expect(formatPriceFrom(0)).toBe('Free');
  });
});
