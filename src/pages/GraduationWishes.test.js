import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import GraduationWishes from './GraduationWishes';
import { submitContact } from './contactSubmission';
jest.mock('./contactSubmission', () => ({ submitContact:jest.fn() }));
beforeEach(() => jest.resetAllMocks());
test('sends only the wish and existing guest name without asking for name or email', async () => {
  submitContact.mockImplementation(async form => {
    const data = new FormData(form);
    expect(data.get('form-name')).toBe('graduation-wishes');
    expect(data.get('name')).toBe('Alex Nguyen');
    expect(data.get('message')).toBe('Congratulations!');
    expect(data.has('email')).toBe(false);
    return {preview:false};
  });
  render(<GraduationWishes guestName="Alex Nguyen" />);
  expect(screen.getAllByRole('textbox')).toHaveLength(1);
  fireEvent.change(screen.getByRole('textbox'), {target:{value:'Congratulations!'}});
  fireEvent.click(screen.getByRole('button', {name:'Send'}));
  expect(await screen.findByRole('status')).toHaveTextContent('wishes have been sent');
  expect(screen.getByRole('textbox')).toHaveValue('');
  expect(submitContact).toHaveBeenCalledTimes(1);
});
test('retains a wish when sending fails or the site is a local preview', async () => {
  submitContact.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({preview:true});
  render(<GraduationWishes guestName="Alex" />);
  fireEvent.change(screen.getByRole('textbox'), {target:{value:'Well done!'}});
  fireEvent.click(screen.getByRole('button', {name:'Send'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
  expect(screen.getByRole('textbox')).toHaveValue('Well done!');
  fireEvent.click(screen.getByRole('button', {name:'Send'}));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('published invitation'));
  expect(screen.getByRole('textbox')).toHaveValue('Well done!');
});
test('Netlify can detect the deployed wishes form and its fields', () => {
  const doc = new DOMParser().parseFromString(readFileSync(resolve(__dirname,'../../public/index.html'),'utf8'),'text/html');
  const form = doc.querySelector('form[name="graduation-wishes"][data-netlify="true"]');
  expect(form).not.toBeNull();
  expect([...form.querySelectorAll('[name]')].map(field => field.name).sort()).toEqual(['bot-field','message','name']);
});
