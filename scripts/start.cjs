const {spawn}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
let closing=false;
const children=[
 spawn(process.execPath,['--watch',path.join(__dirname,'dev-city-api.mjs')],{cwd:root,stdio:'inherit',env:process.env}),
 spawn(process.execPath,[require.resolve('react-scripts/bin/react-scripts'),'start'],{cwd:root,stdio:'inherit',env:process.env}),
];
function stop(code){if(closing)return;closing=true;process.exitCode=code;for(const child of children)if(child.exitCode===null)child.kill('SIGTERM');setTimeout(()=>process.exit(code),300).unref();}
for(const child of children){child.on('error',error=>{console.error(error.message);stop(1);});child.on('exit',code=>{if(!closing)stop(code||0);});}
process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0));
