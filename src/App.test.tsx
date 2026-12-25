import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

test('focus and break controls remain available offline', async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error('Offline'));
  render(<App />);
  expect(await screen.findByText('Sessions Today')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Short Break/i })).toBeInTheDocument();
});

test("offline changes keep the timer usable and explain persistence", async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error("Offline"));
  render(<App />);
  fireEvent.click(screen.getByRole("button", {name:"Light"}));
  expect(await screen.findByRole("status")).toHaveTextContent("could not be saved");
  fireEvent.click(screen.getByRole("button", {name:/Short Break/i}));
  expect(screen.getByText("05:00")).toBeInTheDocument();
});
