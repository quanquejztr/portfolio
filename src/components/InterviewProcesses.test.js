import '@testing-library/jest-dom';
import { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TextEncoder } from 'util';
import InterviewProcesses from './InterviewProcesses';

const expectedDigest = '17ade5c1bc087ff75d6ec34f57b56ba7b09e941d40c7df6b61d43826fbf951c1';
const digestBytes = hex => Uint8Array.from(hex.match(/../g), byte => parseInt(byte, 16)).buffer;
const digest = jest.fn();

beforeAll(() => {
  global.TextEncoder = TextEncoder;
  Object.defineProperty(window, 'crypto', { configurable: true, value: { subtle: { digest } } });
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});
beforeEach(() => { digest.mockReset(); });

function Harness() {
  const [open, setOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  return <><button onClick={() => setOpen(true)}>More content</button><InterviewProcesses open={open} unlocked={unlocked} onClose={() => setOpen(false)} onUnlock={() => { setOpen(false); setUnlocked(true); }} /></>;
}

function openPrompt() {
  const trigger = screen.getByRole('button', { name: 'More content' });
  trigger.focus();
  fireEvent.click(trigger);
}

test('content is absent until an accepted digest unlocks it; all interviews appear in one newest-first list', async () => {
  digest.mockResolvedValue(digestBytes(expectedDigest));
  render(<Harness />);
  expect(screen.queryByRole('heading', { name: 'RECRUITING STATS' })).not.toBeInTheDocument();
  openPrompt();
  fireEvent.change(screen.getByLabelText('Enter Birth of Date'), { target: { value: 'arbitrary test input' } });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
  expect(await screen.findByRole('heading', { name: 'RECRUITING STATS' })).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const chart = screen.getByRole('figure', { name: 'Application status chart' });
  expect(chart).toHaveTextContent('600');
  expect(chart).toHaveTextContent('240');
  expect(within(chart).getByText('6', { exact: true })).toBeVisible();
  fireEvent.click(within(chart).getByRole('button', { name: 'In process: 6, 1% of applications' }));
  expect(chart.querySelector('.recruiting-ring-center')).toHaveTextContent('6In process1% of applications');
  expect(screen.getByRole('img', { name: 'OPSWAT' })).toBeVisible();
  expect(screen.getByRole('img', { name: 'ZipRecruiter' })).toBeVisible();
  expect(screen.getAllByText('Offer')).toHaveLength(3);
  expect(within(screen.getByRole('table')).getAllByText('Rejected')).toHaveLength(10);
  expect(screen.getAllByRole('row')).toHaveLength(14);
  expect(screen.getAllByRole('img').map(image => image.alt)).toEqual(['McKinsey QuantumBlack', 'Figma', 'Tesla', 'Susquehanna International Group', 'ZipRecruiter', 'Notion', 'eBay', 'CrowdStrike', 'Apple', 'Capital One', 'Bloomberg', 'OPSWAT', 'Delta Airlines']);
  expect(screen.queryByRole('button', { name: 'Current' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Past' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('columnheader').map(node => node.textContent)).toEqual(['Company', 'Role', 'Stage']);
});

test('wrong input keeps the content locked and hashes the exact bytes without normalization', async () => {
  digest.mockResolvedValue(new Uint8Array(32).buffer);
  render(<Harness />);
  openPrompt();
  const entered = ' CaseSensitive ';
  fireEvent.change(screen.getByLabelText('Enter Birth of Date'), { target: { value: entered } });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Try again');
  expect(digest).toHaveBeenCalledWith('SHA-256', new TextEncoder().encode(entered));
  expect(screen.queryByRole('heading', { name: 'RECRUITING STATS' })).not.toBeInTheDocument();
});

test('closing clears the input on reopen and restores focus and body scrolling', async () => {
  render(<Harness />);
  openPrompt();
  fireEvent.change(screen.getByLabelText('Enter Birth of Date'), { target: { value: 'unfinished' } });
  expect(document.body.style.overflow).toBe('hidden');
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'More content' })).toHaveFocus());
  expect(document.body.style.overflow).not.toBe('hidden');
  openPrompt();
  expect(screen.getByLabelText('Enter Birth of Date')).toHaveValue('');
});
