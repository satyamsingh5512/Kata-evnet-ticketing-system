import { render, screen } from '@testing-library/react';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('disables Next on the last page of an exact total', () => {
    render(<Pagination page={2} pageCount={2} onChange={() => {}} />);

    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('keeps Next enabled past the counted pages when the server capped the total', () => {
    render(<Pagination page={50} pageCount={50} hasMorePages onChange={() => {}} />);

    expect(screen.getByText('Page 50 of 50+')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });

  it('shows the current page when it is beyond the counted pages', () => {
    render(<Pagination page={53} pageCount={50} hasMorePages onChange={() => {}} />);

    expect(screen.getByText('Page 53 of 53+')).toBeInTheDocument();
  });
});
