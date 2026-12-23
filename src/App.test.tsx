import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

test('focus and break controls remain available offline', async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error('Offline'));
  render(<App />);
  expect(await screen.findByText('Sessions Today')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Short Break/i })).toBeInTheDocument();
});
