import { screen } from '@testing-library/react';
import { renderApp } from './test/render';

it('renders the app shell', () => {
  renderApp();

  expect(screen.getByRole('main')).toBeInTheDocument();
});
