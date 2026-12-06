import '@testing-library/jest-dom';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import GraduationDownload from './GraduationDownload';
import {createGraduationInvitation,invitationFilename} from './graduationInvitationImage';
jest.mock('./graduationInvitationImage',()=>({createGraduationInvitation:jest.fn(),invitationFilename:jest.requireActual('./graduationInvitationImage').invitationFilename}));
const location={id:1,name:'Tampa',latitude:27.95,longitude:-82.45};
beforeEach(()=>{URL.createObjectURL=jest.fn(()=>'blob:invitation');URL.revokeObjectURL=jest.fn();jest.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});});
afterEach(()=>{jest.restoreAllMocks();jest.clearAllMocks();});
test('exports the selected guest and language to a downloadable PNG',async()=>{
 const blob=new Blob(['image'],{type:'image/png'});createGraduationInvitation.mockResolvedValue({blob,filename:'cuong-graduation-nguyen-an.png'});
 render(<GraduationDownload name="Nguyễn An" location={location} language="vi"/>);
 fireEvent.click(screen.getByRole('button',{name:/Tải thiệp mời/}));
 await screen.findByText('Thiệp mời đã sẵn sàng để lưu.');
 expect(createGraduationInvitation).toHaveBeenCalledWith({name:'Nguyễn An',location,language:'vi'});
 expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
 expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
 expect(screen.getByRole('button')).toBeEnabled();
});
test('a failed export can be retried without losing guest information',async()=>{
 createGraduationInvitation.mockRejectedValueOnce(new Error('Photo failed')).mockResolvedValueOnce({blob:new Blob(['image']),filename:'invitation.png'});
 render(<GraduationDownload name="Alex" location={location} language="en"/>);
 fireEvent.click(screen.getByRole('button'));
 expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
 fireEvent.click(screen.getByRole('button'));
 await waitFor(()=>expect(screen.queryByRole('alert')).not.toBeInTheDocument());
 await screen.findByText('Your invitation is ready to save.');
 expect(createGraduationInvitation).toHaveBeenCalledTimes(2);
});
test('download filenames remain safe with accented and punctuation-heavy names',()=>{
 expect(invitationFilename('Đặng Nguyễn / An')).toBe('cuong-graduation-dang-nguyen-an.png');
 expect(invitationFilename('你好')).toBe('cuong-graduation-guest.png');
});
