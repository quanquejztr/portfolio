import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import GraduationBoardValue from './GraduationBoardValue';
let matchMedia;
beforeEach(() => {
  jest.useFakeTimers();
  matchMedia = window.matchMedia;
  window.matchMedia = jest.fn(() => ({matches:false,addEventListener:jest.fn(),removeEventListener:jest.fn()}));
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); window.matchMedia = matchMedia; });
test('replays after 30 seconds and keeps the readable value intact', () => {
  const { container } = render(<GraduationBoardValue value="Alex Nguyen" />);
  act(() => jest.advanceTimersByTime(1500));
  expect(container.querySelectorAll('.is-flipping')).toHaveLength(0);
  expect(screen.getByText('Alex Nguyen')).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(28501));
  expect(container.querySelectorAll('.is-flipping').length).toBeGreaterThan(0);
  act(() => jest.advanceTimersByTime(1500));
  expect(container.querySelectorAll('.is-flipping')).toHaveLength(0);
});
test('skips periodic motion for hidden tabs and reduced-motion preferences', () => {
  const { container, unmount } = render(<GraduationBoardValue value="Tampa" />);
  act(() => jest.advanceTimersByTime(1500));
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  act(() => jest.advanceTimersByTime(30000));
  expect(container.querySelectorAll('.is-flipping')).toHaveLength(0);
  unmount();
  window.matchMedia.mockReturnValue({matches:true});
  const reduced = render(<GraduationBoardValue value="Tampa" />);
  act(() => jest.advanceTimersByTime(60000));
  expect(reduced.container.querySelectorAll('.is-flipping')).toHaveLength(0);
});


test('keeps decomposed Vietnamese accents attached to their letter', () => {
  window.matchMedia.mockReturnValue({matches:true});
  const {container}=render(<GraduationBoardValue value={'Nguyễn'.normalize('NFD')} />);
  expect(container.querySelectorAll('.grad-board-char')).toHaveLength(6);
  expect([...container.querySelectorAll('.grad-board-char')].some(e=>e.textContent.includes('e\u0302\u0303'))).toBe(true);
});
