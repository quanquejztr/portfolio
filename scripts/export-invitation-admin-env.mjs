import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
const directory=path.resolve('.invitation-admin');
try{
 const config=JSON.parse(await readFile(path.join(directory,'config.json'),'utf8'));
 if(!config.passwordHash||!config.sessionSecret)throw Error('Missing local admin credentials.');
 const file=path.join(directory,'netlify.env');
 await writeFile(file,`INVITATION_ADMIN_PASSWORD_HASH=${config.passwordHash}\nINVITATION_SESSION_SECRET=${config.sessionSecret}\n`,{mode:0o600});
 console.log('Private Netlify settings written to '+file+'. Import this file into Netlify environment variables with the Functions scope. Do not commit or share it.');
}catch(error){console.error('Open /graduation/admin locally and set your password first. '+error.message);process.exitCode=1;}
