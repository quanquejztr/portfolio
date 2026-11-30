import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import GraduationEvent, { remainingTime, graduationTime } from './GraduationEvent';
afterEach(() => jest.useRealTimers());
test('counts down to 9am Tampa time and never becomes negative', () => {
  expect(graduationTime).toBe(Date.parse('2026-12-12T14:00:00Z'));
  expect(remainingTime(graduationTime - 90061000)).toEqual([1,1,1,1]);
  expect(remainingTime(graduationTime + 1000)).toEqual([0,0,0,0]);
});
test('updates the countdown and provides a pinned venue map and directions', () => {
  jest.useFakeTimers();jest.setSystemTime(graduationTime - 2000);
  const { container, unmount } = render(<GraduationEvent />);
  expect(container.querySelector('.grad-countdown-digits > div:last-child dd')).toHaveTextContent('02');
  act(() => jest.advanceTimersByTime(1000));
  expect(container.querySelector('.grad-countdown-digits > div:last-child dd')).toHaveTextContent('01');
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByRole('heading', {name:'Date'})).toBeVisible();
  expect(screen.getByTitle('Map pinned at USF Yuengling Center').src).toContain('Yuengling+Center');
  expect(screen.getByRole('link', {name:/Open directions/})).toHaveAttribute('target','_blank');
  unmount();expect(jest.getTimerCount()).toBe(0);
});
