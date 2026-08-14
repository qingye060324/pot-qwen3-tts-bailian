import { cp, mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
const root=resolve(import.meta.dirname,"..");const dist=join(root,"dist");const stage=join(dist,"stage");const zip=join(dist,"plugin.com.pot-app.qwen3-tts-realtime-bailian.zip");const output=join(dist,"plugin.com.pot-app.qwen3-tts-realtime-bailian.potext");
await rm(dist,{recursive:true,force:true});await mkdir(stage,{recursive:true});
for(const file of ["main.js","info.json","icon.svg","README.md","qwen-tts-helper.ps1"])await cp(join(root,file),join(stage,file));
if(process.platform==="win32"){const command="Compress-Archive -Path '"+stage.replaceAll("'","''")+"\\*' -DestinationPath '"+zip.replaceAll("'","''")+"' -Force";execFileSync("powershell",["-NoProfile","-Command",command],{stdio:"inherit"});}else execFileSync("zip",["-q","-r",zip,"."],{cwd:stage,stdio:"inherit"});
await cp(zip,output);await rm(zip,{force:true});console.log("Built "+output);
