import '@testing-library/jest-dom';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import GraduationAdmin from './GraduationAdmin';
import {adminStatus,adminSignIn,adminGuests,createGuest} from './invitationApi';
jest.mock('./invitationApi',()=>({adminStatus:jest.fn(),adminSignIn:jest.fn(),adminGuests:jest.fn(),createGuest:jest.fn(),editGuest:jest.fn(),adminSignOut:jest.fn()}));
jest.mock('./GraduationDownload',()=>()=>null);
const location={id:4164138,name:'Tampa',country:'United States',latitude:27.95,longitude:-82.45};
beforeEach(()=>{jest.clearAllMocks();adminGuests.mockResolvedValue({guests:[]});AbortSignal.timeout=jest.fn(()=>new AbortController().signal);global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({results:[location]})});});
test('production without credentials has no public setup or guest form',async()=>{
 adminStatus.mockResolvedValue({configured:false,authenticated:false,localSetup:false});render(<GraduationAdmin/>);
 expect(await screen.findByText('Admin setup required')).toBeVisible();expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();expect(screen.queryByLabelText('Guest name')).not.toBeInTheDocument();
});
test('sign-in is required before any guest data is requested',async()=>{
 adminStatus.mockResolvedValue({configured:true,authenticated:false,localSetup:false});adminSignIn.mockResolvedValue({authenticated:true});render(<GraduationAdmin/>);
 fireEvent.change(await screen.findByLabelText('Password'),{target:{value:'private-test-password'}});expect(adminGuests).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Sign in'}));expect(await screen.findByLabelText('Guest name')).toBeVisible();await waitFor(()=>expect(adminGuests).toHaveBeenCalledTimes(1));
});
test('a duplicate username preserves the form and can be corrected',async()=>{
 adminStatus.mockResolvedValue({configured:true,authenticated:true});createGuest.mockRejectedValueOnce(Object.assign(Error('That invitation username is already in use.'),{status:409})).mockResolvedValueOnce({});render(<GraduationAdmin/>);
 fireEvent.change(await screen.findByLabelText('Guest name'),{target:{value:'Friend Nguyen'}});fireEvent.change(screen.getByLabelText('Instagram username'),{target:{value:'friend.nguyen'}});fireEvent.change(screen.getByLabelText('City'),{target:{value:'Tampa'}});
 fireEvent.click(screen.getByRole('button',{name:'Create invitation'}));expect(await screen.findByRole('alert')).toHaveTextContent('already in use');expect(screen.getByLabelText('Guest name')).toHaveValue('Friend Nguyen');
 fireEvent.change(screen.getByLabelText('Instagram username'),{target:{value:'friend.other'}});fireEvent.click(screen.getByRole('button',{name:'Create invitation'}));
 await waitFor(()=>expect(createGuest).toHaveBeenLastCalledWith({name:'Friend Nguyen',slug:'friend.other',location,language:'en',enabled:true}));await waitFor(()=>expect(screen.getByLabelText('Guest name')).toHaveValue(''));
});
