import { act, renderHook } from '@testing-library/react';
import useGraduationReady from './useGraduationReady';
import { loadCityOutline } from './cityOutlineStore';
jest.mock('./cityOutlineStore', () => ({ loadCityOutline: jest.fn() }));
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
test('warms the destination outline and keeps the loading screen for 2.5 seconds', async () => {
  loadCityOutline.mockResolvedValue({rings:[]});
  const { result } = renderHook(() => useGraduationReady());
  expect(loadCityOutline).toHaveBeenCalledWith(expect.objectContaining({name:'Tampa'}));
  await act(async () => { jest.advanceTimersByTime(2499); });
  expect(result.current).toBe(false);
  await act(async () => { jest.advanceTimersByTime(1); });
  expect(result.current).toBe(true);
});
test('slow resources cannot block the invitation beyond 3 seconds', async () => {
  loadCityOutline.mockReturnValue(new Promise(() => {}));
  const { result } = renderHook(() => useGraduationReady());
  await act(async () => { jest.advanceTimersByTime(2999); });
  expect(result.current).toBe(false);
  await act(async () => { jest.advanceTimersByTime(1); });
  expect(result.current).toBe(true);
});
