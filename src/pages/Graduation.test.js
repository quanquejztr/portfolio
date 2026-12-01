import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import Graduation from './Graduation';
jest.mock('./useGraduationReady', () => () => true);
jest.mock('./GraduationCursorTrail', () => () => null);

const city = { id: 1, name: 'Ho Chi Minh City', country: 'Vietnam', latitude: 10.8231, longitude: 106.6297 };
beforeEach(() => {
  window.localStorage.clear();
  window.PointerEvent = MouseEvent;
  global.fetch = jest.fn(url => Promise.resolve({ ok: true, json: async () => String(url).startsWith('/api/city-outline') ? { rings: [[[0,0],[1,0],[1,1],[0,0]]], credit:'OpenStreetMap', creditUrl:'https://www.openstreetmap.org/copyright' } : { results: [city] } }));
  AbortSignal.timeout = jest.fn(() => new AbortController().signal);
});
afterEach(() => jest.restoreAllMocks());
function traceSeam() {
  const seam = screen.getByRole('slider', { name: /Tear open/ });
  jest.spyOn(seam, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 300, left: 0, right: 44, width: 44, height: 300 });
  fireEvent.pointerEnter(seam, { clientX: 22, clientY: 2 });
  for (const clientY of [60,120,180,240,299]) fireEvent.pointerMove(seam, { clientX: 22, clientY });
}
async function checkIn() {
  fireEvent.change(screen.getByLabelText('Your full name'), { target: { value: 'Alex Nguyen' } });
  fireEvent.change(screen.getByLabelText('Where are you coming from?'), { target: { value: 'Ho Chi Minh City, Vietnam' } });
  traceSeam();
  await screen.findByRole('region', { name: 'Your boarding pass' });
}
test('prompts for guest information with the requested heading', () => {
  render(<Graduation />);
  expect(screen.getByRole('heading', { name: 'YOU’RE INVITED.' })).toBeVisible();
  expect(screen.queryByText('A little departure from the ordinary.')).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(screen.queryByRole('complementary', {name:'Photo of Cuong'})).not.toBeInTheDocument();
  expect(screen.queryByText(/City lookup by/)).not.toBeInTheDocument();
});
test('tearing reveals both city maps and all six ticket fields', async () => {
  const { container } = render(<Graduation />);
  expect(screen.getByRole('slider', { name: /Tear open/ })).toBeVisible();
  expect(screen.getByLabelText('Your full name').closest('.grad-ticket')).not.toBeNull();
  await checkIn();
  expect(screen.getByRole('complementary', {name:'Photo of Cuong'})).toBeVisible();
  expect(container.querySelectorAll('.grad-tear-paper')).toHaveLength(1);
  expect(container.querySelectorAll('.grad-tear-piece')).toHaveLength(0);
  expect(screen.getByRole('region', { name: 'Your boarding pass' })).toHaveFocus();
  expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  expect(await screen.findByRole('img', { name: 'City outline map of Ho Chi Minh City' })).toBeVisible();
  expect(screen.getByRole('img', { name: 'City outline map of Tampa' })).toBeVisible();
  for (const label of ['Full name', 'Origin', 'Event', 'Date', 'Destination', 'Degree']) expect(screen.getByText(label, { selector: 'dt' })).toBeVisible();
  expect(screen.getByText('December 12, 2026')).toBeVisible();
  expect(screen.queryByText('See you there!')).not.toBeInTheDocument();
  expect(fetch.mock.calls[0][0]).not.toContain('Alex');
  expect(fetch.mock.calls.filter(([url]) => String(url).startsWith('/api/city-search'))).toHaveLength(1);
  expect(container.querySelectorAll('canvas')).toHaveLength(0);
  expect(screen.getByText('FROM')).toBeVisible();
  expect(screen.getByText('TO')).toBeVisible();
});
test('asks guests to choose when city names have multiple matches', async () => {
  fetch.mockImplementation(url => Promise.resolve({ ok:true, json:async()=>String(url).startsWith('/api/city-outline') ? {rings:[[[0,0],[1,0],[1,1],[0,0]]],credit:'OpenStreetMap',creditUrl:'https://www.openstreetmap.org/copyright'} : {results:[city,{...city,id:2,name:'Other city'}]} }));
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'), { target: { value: 'Alex' } });
  fireEvent.change(screen.getByLabelText('Where are you coming from?'), { target: { value: 'Ho Chi Minh City' } });
  traceSeam();
  const select = await screen.findByLabelText('Choose your city');
  expect(screen.getByLabelText('Your full name')).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Cuong’s Graduation' })).not.toBeInTheDocument();
  fireEvent.keyDown(select, {key:'ArrowDown'});
  expect(screen.getAllByRole('option')).toHaveLength(2);
  fireEvent.keyDown(select, {key:'Enter'});
  expect(await screen.findByRole('region', { name: 'Your boarding pass' })).toBeVisible();
  expect(fetch.mock.calls.filter(([url]) => String(url).startsWith('/api/city-search'))).toHaveLength(1);
});
test('lookup failures keep the guest on the form with an actionable error', async () => {
  fetch.mockRejectedValue(new Error('offline'));
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'), { target: { value: 'Alex' } });
  fireEvent.change(screen.getByLabelText('Where are you coming from?'), { target: { value: 'Tampa' } });
  traceSeam();
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
});

test('a click or stationary pointer cannot open the pass', () => {
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'), { target: { value: 'Alex' } });
  fireEvent.change(screen.getByLabelText('Where are you coming from?'), { target: { value: 'Vinh' } });
  const seam=screen.getByRole('slider');
  jest.spyOn(seam,'getBoundingClientRect').mockReturnValue({top:0,bottom:300,height:300,left:0,right:44,width:44});
  fireEvent.click(seam);
  fireEvent.pointerEnter(seam,{clientY:180});
  fireEvent.pointerMove(seam,{clientY:180});
  expect(fetch).not.toHaveBeenCalled();
  expect(seam).toHaveAttribute('aria-valuenow','0');
});
test('the tear follows downward movement and resets if the pointer leaves early', () => {
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'), {target:{value:'Alex'}});
  fireEvent.change(screen.getByLabelText('Where are you coming from?'), {target:{value:'Vinh'}});
  const seam=screen.getByRole('slider');
  jest.spyOn(seam,'getBoundingClientRect').mockReturnValue({top:0,bottom:300,height:300,left:0,right:44,width:44});
  fireEvent.pointerEnter(seam,{clientY:2});
  fireEvent.pointerMove(seam,{clientY:150});
  expect(Number(seam.getAttribute('aria-valuenow'))).toBeGreaterThan(50);
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.pointerLeave(seam);
  expect(seam).toHaveAttribute('aria-valuenow','0');
});
test('keyboard users can reveal the same invitation using Enter on the seam',async()=>{
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'),{target:{value:'Alex'}});
  fireEvent.change(screen.getByLabelText('Where are you coming from?'),{target:{value:'Vinh'}});
  fireEvent.keyDown(screen.getByRole('slider'),{key:'Enter'});
  expect(await screen.findByRole('region',{name:'Your boarding pass'})).toBeVisible();
});


test('a malformed deployment response is not reported as an unknown city', async () => {
  fetch.mockResolvedValue({ok:true,json:async()=>({error:'Function unavailable'})});
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'),{target:{value:'Alex'}});
  fireEvent.change(screen.getByLabelText('Where are you coming from?'),{target:{value:'Tampa'}});
  traceSeam();
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not look up');
  expect(screen.queryByText(/No city found/)).not.toBeInTheDocument();
});


test('mobile guests can tap the tear strip without sliding', async () => {
  const previous = window.matchMedia;
  window.matchMedia = jest.fn(query => ({matches:query.includes('max-width'),addEventListener:jest.fn(),removeEventListener:jest.fn()}));
  try {
    render(<Graduation />);
    const button = screen.getByRole('button',{name:'Tap to tear'});
    fireEvent.click(button);
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByText(/then tap/)).toBeVisible();
    fireEvent.change(screen.getByLabelText('Your full name'),{target:{value:'Alex'}});
    fireEvent.change(screen.getByLabelText('Where are you coming from?'),{target:{value:'Tampa'}});
    fireEvent.click(button);
    expect(await screen.findByRole('region',{name:'Your boarding pass'})).toBeVisible();
    expect(fetch.mock.calls.filter(([url])=>String(url).startsWith('/api/city-search'))).toHaveLength(1);
  } finally { window.matchMedia = previous; }
});


test('Vietnamese mode translates the whole invitation and preserves guest details when switching', async () => {
  render(<Graduation />);
  fireEvent.change(screen.getByLabelText('Your full name'),{target:{value:'Nguyễn An'}});
  fireEvent.click(screen.getByRole('button',{name:'Tiếng Việt'}));
  expect(screen.getByLabelText('Họ và tên')).toHaveValue('Nguyễn An');
  expect(document.documentElement.lang).toBe('vi');
  expect(window.localStorage.getItem('graduation-language')).toBe('vi');
  fireEvent.change(screen.getByLabelText('Bạn đến từ đâu?'),{target:{value:'Hà Nội'}});
  fireEvent.keyDown(screen.getByRole('slider',{name:'Xé mở thiệp mời'}),{key:'Enter'});
  expect(await screen.findByRole('region',{name:'Thẻ lên máy bay của bạn'})).toBeVisible();
  expect(screen.getByRole('heading',{name:'Địa điểm'})).toBeVisible();
  expect(screen.getByRole('link',{name:/Thêm vào lịch/})).toHaveAttribute('href','/graduation-vi.ics');
  expect(screen.getByRole('textbox',{name:'Lời chúc của bạn'})).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'English'}));
  expect(screen.getByRole('region',{name:'Your boarding pass'})).toBeVisible();
  expect(screen.getByText('Nguyễn An')).toBeInTheDocument();
});
