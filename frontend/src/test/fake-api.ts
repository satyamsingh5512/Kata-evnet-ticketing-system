// A tiny stand-in for the backend: tests register responses per "METHOD /path" and can
// inspect every request the UI made.

interface FakeResponse {
  status?: number;
  body?: unknown;
}

type Handler = FakeResponse | ((request: RecordedRequest) => FakeResponse);

export interface RecordedRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
  headers: Headers;
}

export function fakeApi(routes: Record<string, Handler>) {
  const requests: RecordedRequest[] = [];

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init.method ?? 'GET').toUpperCase();
    const request: RecordedRequest = {
      method,
      path: url.pathname,
      query: url.searchParams,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
      headers: new Headers(init.headers),
    };
    requests.push(request);

    const handler = routes[`${method} ${url.pathname}`];
    if (!handler) throw new Error(`No fake response for ${method} ${url.pathname}`);
    const { status = 200, body } = typeof handler === 'function' ? handler(request) : handler;
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });

  vi.stubGlobal('fetch', fetchMock);
  return { requests };
}

export function anEvent(overrides: Partial<import('../api/types').TicketedEvent> = {}) {
  return {
    id: 'event-1',
    code: 'ROCK-01',
    name: 'Rock Night',
    venue: 'Phoenix Arena, Pune',
    category: 'CONCERT' as const,
    startsAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    priceInCents: 150000,
    seatsAvailable: 40,
    ...overrides,
  };
}

export function aPage<T>(items: T[]) {
  return { items, total: items.length, isTotalCapped: false, page: 1, pageSize: 20 };
}
