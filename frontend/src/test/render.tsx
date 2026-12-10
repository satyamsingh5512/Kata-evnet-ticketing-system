import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { User } from '../api/types';
import { App } from '../App';
import { AppProviders } from '../AppProviders';

const SESSION_KEY = 'box-office-session';

export function signInAs(user: Partial<User> = {}) {
  const session = {
    accessToken: 'test-token',
    user: { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER', ...user },
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProviders>
        <App />
      </AppProviders>
    </MemoryRouter>,
  );
}
