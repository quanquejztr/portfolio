import { render, waitFor } from '@testing-library/react';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import GraduationVisit from './GraduationVisit';
import { submitContact } from './contactSubmission';
jest.mock('./contactSubmission', () => ({submitContact:jest.fn()}));
beforeEach(()=>{jest.resetAllMocks();submitContact.mockResolvedValue({preview:false});});
test('records the entered name, selected city, and time only after opening', async()=>{
  const location={name:'Tampa',country:'United States'};
  const {rerender}=render(<GraduationVisit opened={false} guestName="Nguyễn An" location={location} />);
  expect(submitContact).not.toHaveBeenCalled();
  submitContact.mockImplementation(async form=>{
    const data=new FormData(form);
    expect(data.get('form-name')).toBe('graduation-visits');
    expect(data.get('name')).toBe('Nguyễn An');
    expect(data.get('city')).toBe('Tampa, United States');
    expect(Number.isNaN(Date.parse(data.get('visited-at')))).toBe(false);
    return {preview:false};
  });
  rerender(<GraduationVisit opened guestName="Nguyễn An" location={location} />);
  await waitFor(()=>expect(submitContact).toHaveBeenCalledTimes(1));
  rerender(<GraduationVisit opened={false} guestName="Nguyễn An" location={location} />);
  rerender(<GraduationVisit opened guestName="Nguyễn An" location={{...location}} />);
  expect(submitContact).toHaveBeenCalledTimes(1);
});
test('the visitor form is declared for Netlify deploy detection',()=>{
  const doc=new DOMParser().parseFromString(readFileSync(resolve(__dirname,'../../public/index.html'),'utf8'),'text/html');
  const form=doc.querySelector('form[name="graduation-visits"][data-netlify="true"]');
  expect(form).not.toBeNull();
  expect([...form.querySelectorAll('[name]')].map(e=>e.name).sort()).toEqual(['bot-field','city','name','visited-at']);
});
