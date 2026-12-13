import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

const asha = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' };

describe('Login', () => {
  it('sends logged-out visitors to the login page', async () => {
    renderApp('/events');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('shows field errors and sends nothing when the form is empty', async () => {
    const api = fakeApi({});
    renderApp('/login');

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it('shows the server message when the credentials are wrong', async () => {
    fakeApi({ 'POST /api/auth/login': { status: 401, body: { message: 'Invalid email or password' } } });
    renderApp('/login');

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('logs in and opens the home page with their events', async () => {
    const api = fakeApi({
      'POST /api/auth/login': { body: { accessToken: 'token-123', user: asha } },
      'GET /api/events/search': { body: aPage([]) },
    });
    renderApp('/login');

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('region', { name: 'Recommended events' })).toBeInTheDocument();
    expect(api.requests[0].body).toEqual({ email: 'asha@example.com', password: 'correct-horse' });
    const eventsRequest = api.requests.find((request) => request.path === '/api/events/search');
    expect(eventsRequest?.headers.get('Authorization')).toBe('Bearer token-123');
  });
});

describe('Register', () => {
  it('checks the password length before sending', async () => {
    const api = fakeApi({});
    renderApp('/register');

    await userEvent.type(screen.getByLabelText('Name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it('shows the server message when the email is taken', async () => {
    fakeApi({ 'POST /api/auth/register': { status: 409, body: { message: 'Email is already registered' } } });
    renderApp('/register');

    await userEvent.type(screen.getByLabelText('Name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
  });

  it('creates the account, logs in and opens the home page', async () => {
    const api = fakeApi({
      'POST /api/auth/register': { status: 201, body: asha },
      'POST /api/auth/login': { body: { accessToken: 'token-123', user: asha } },
      'GET /api/events/search': { body: aPage([]) },
    });
    renderApp('/register');

    await userEvent.type(screen.getByLabelText('Name'), 'Asha Rao');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('region', { name: 'Recommended events' })).toBeInTheDocument();
    expect(api.requests.map((request) => request.path)).toContain('/api/auth/login');
  });
});

describe('Session', () => {
  it('logs the user out', async () => {
    signInAs();
    fakeApi({ 'GET /api/events/search': { body: aPage([]) } });
    renderApp('/events');

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
  });

  it('sends the user back to login when the API says the session expired', async () => {
    signInAs();
    fakeApi({ 'GET /api/events/search': { status: 401, body: { message: 'Your session has expired, log in again' } } });
    renderApp('/events');

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument());
    expect(screen.getByText('Your session has expired, log in again')).toBeInTheDocument();
  });
});
