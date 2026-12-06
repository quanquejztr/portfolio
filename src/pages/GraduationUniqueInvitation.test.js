import '@testing-library/jest-dom';
import {fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import Graduation from './Graduation';
import {createGraduationInvitation} from './graduationInvitationImage';
jest.mock('./useGraduationReady',()=>()=>true);
jest.mock('./GraduationCursorTrail',()=>()=>null);
jest.mock('./graduationInvitationImage',()=>({createGraduationInvitation:jest.fn()}));
const changedCity={id:1581130,name:'Hanoi',country:'Vietnam',country_code:'VN',latitude:21.0245,longitude:105.8412};
beforeEach(()=>{
 window.history.replaceState({},'','/graduation?invite=alex.nguyen');window.localStorage.clear();
 AbortSignal.timeout=jest.fn(()=>new AbortController().signal);
 let record={slug:'alex.nguyen',name:'Alex Nguyen',language:'en',location:{id:4174757,name:'Tampa',country:'United States',country_code:'US',latitude:27.9506,longitude:-82.4572}};
 global.fetch=jest.fn((url,options={})=>{
  if(String(url).startsWith('/api/invitations/')){
   if(options.method==='PATCH')record={...record,...JSON.parse(options.body)};
   return Promise.resolve({ok:true,json:async()=>({invitation:record})});
  }
  return Promise.resolve({ok:true,json:async()=>String(url).startsWith('/api/city-outline')?{rings:[[[0,0],[1,0],[1,1],[0,0]]],credit:'OpenStreetMap',creditUrl:'https://www.openstreetmap.org/copyright'}:{results:[changedCity]}});
 });
 URL.createObjectURL=jest.fn(()=>'blob:invitation');URL.revokeObjectURL=jest.fn();jest.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
 createGraduationInvitation.mockResolvedValue({blob:new Blob(['png']),filename:'invitation.png'});
});
afterEach(()=>{window.history.replaceState({},'','/');jest.restoreAllMocks();jest.clearAllMocks();});
test('a unique-link guest opens the full ordinary invitation without the entry form',async()=>{
 render(<Graduation/>);
 expect(await screen.findByRole('region',{name:'Your boarding pass'})).toBeVisible();
 expect(screen.getByText('Alex Nguyen')).toBeVisible();
 await screen.findAllByRole('img',{name:'City outline map of Tampa'});
 expect(screen.queryByRole('button',{name:/View invitation/})).not.toBeInTheDocument();
 expect(screen.getByRole('textbox',{name:'Your warm wishes'})).toBeVisible();
 expect(screen.getByRole('link',{name:/Add to calendar/})).toBeVisible();
 fireEvent.click(await screen.findByRole('button',{name:'Edit guest details'}));
 expect(screen.getByRole('dialog',{name:'Edit guest details'})).toBeVisible();
});
test('saved guest edits update maps, distance, wishes, download data, and reload state',async()=>{
 const view=render(<Graduation/>);
 fireEvent.click(await screen.findByRole('button',{name:'Edit guest details'}));
 const editor=within(screen.getByRole('dialog'));
 fireEvent.change(editor.getByLabelText('Your full name'),{target:{value:'Jamie Nguyen'}});
 fireEvent.change(editor.getByLabelText('Where are you coming from?'),{target:{value:'Hanoi'}});
 fireEvent.click(editor.getByRole('button',{name:'Update invitation'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
 expect(screen.getByText('Jamie Nguyen')).toBeVisible();
 expect(await screen.findByRole('img',{name:'City outline map of Hanoi'})).toBeVisible();
 expect(view.container.querySelector('.grad-route-distance strong')).not.toHaveTextContent(/^0 km$/);
 expect(view.container.querySelector('form[name="graduation-wishes"] input[name="name"]')).toHaveValue('Jamie Nguyen');
 expect(view.container.querySelector('.grad-photo-entry')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:/Download invitation/}));
 await screen.findByText('Your invitation is ready to save.');
 expect(createGraduationInvitation).toHaveBeenCalledWith({name:'Jamie Nguyen',location:changedCity,language:'en',invitationUrl:'http://localhost/graduation?invite=alex.nguyen'});
 view.unmount();render(<Graduation/>);
 expect(await screen.findByText('Jamie Nguyen')).toBeVisible();
 expect(screen.queryByRole('button',{name:/View invitation/})).not.toBeInTheDocument();
});
test('cancelled edits and failed city lookup keep the existing invitation intact',async()=>{
 render(<Graduation/>);await screen.findAllByRole('img',{name:'City outline map of Tampa'});fireEvent.click(await screen.findByRole('button',{name:'Edit guest details'}));
 let editor=within(screen.getByRole('dialog'));
 fireEvent.change(editor.getByLabelText('Your full name'),{target:{value:'Not saved'}});
 fireEvent.click(editor.getByRole('button',{name:'Cancel'}));
 expect(screen.getByText('Alex Nguyen')).toBeVisible();
 fireEvent.click(await screen.findByRole('button',{name:'Edit guest details'}));editor=within(screen.getByRole('dialog'));
 fetch.mockRejectedValueOnce(new Error('offline'));
 fireEvent.change(editor.getByLabelText('Where are you coming from?'),{target:{value:'Unknown'}});
 fireEvent.click(editor.getByRole('button',{name:'Update invitation'}));
 expect(await editor.findByRole('alert')).toHaveTextContent('Please try again');
 expect(editor.getByRole('button',{name:'Update invitation'})).toBeEnabled();
 fireEvent.click(editor.getByRole('button',{name:'Cancel'}));
 expect(screen.getByText('Alex Nguyen')).toBeVisible();
});
test('ordinary guests retain the existing edit-to-entry flow',async()=>{
 window.history.replaceState({},'','/graduation');render(<Graduation/>);
 fireEvent.change(screen.getByLabelText('Your full name'),{target:{value:'Regular Guest'}});
 fireEvent.change(screen.getByLabelText('Where are you coming from?'),{target:{value:'Hanoi'}});
 fireEvent.click(screen.getByRole('button',{name:/View invitation/}));
 await screen.findByRole('region',{name:'Your boarding pass'});
 fireEvent.click(await screen.findByRole('button',{name:'Edit guest details'}));
 expect(screen.getByRole('button',{name:/View invitation/})).toBeVisible();
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('a real invitation loads from the server and saves popup edits to its record',async()=>{
 window.history.replaceState({},'','/graduation?invite=real.friend');
 const record={slug:'real.friend',name:'Server Guest',location:changedCity,language:'en'};
 fetch.mockImplementation((url,options={})=>String(url).startsWith('/api/invitations/')?Promise.resolve({ok:true,json:async()=>({invitation:options.method==='PATCH'?{...record,...JSON.parse(options.body)}:record})}):Promise.resolve({ok:true,json:async()=>({rings:[[[0,0],[1,0],[1,1],[0,0]]]})}));
 const view=render(<Graduation/>);
 expect(await screen.findByText('Server Guest')).toBeVisible();
 fireEvent.click(screen.getByRole('button',{name:'Edit guest details'}));
 const editor=within(screen.getByRole('dialog'));
 fireEvent.change(editor.getByLabelText('Your full name'),{target:{value:'Updated Friend'}});
 fireEvent.click(editor.getByRole('button',{name:'Update invitation'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
 expect(screen.getByText('Updated Friend')).toBeVisible();
 expect(fetch).toHaveBeenCalledWith('/api/invitations/guest/real.friend',expect.objectContaining({method:'PATCH',credentials:'same-origin',body:JSON.stringify({name:'Updated Friend',location:changedCity})}));
 expect(view.container.querySelector('.grad-wishes-form input[name="name"]')).toHaveValue('Updated Friend');
});

test('missing or deactivated server records show an unavailable invitation',async()=>{
 fetch.mockImplementation(url=>String(url).startsWith('/api/invitations/')?Promise.resolve({ok:false,status:404,json:async()=>({error:'This invitation is not available.'})}):Promise.resolve({ok:true,json:async()=>({})}));
 render(<Graduation/>);
 expect(await screen.findByText('Invitation unavailable')).toBeVisible();
 expect(screen.queryByRole('region',{name:'Your boarding pass'})).not.toBeInTheDocument();
});
