import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const root=resolve(import.meta.dirname,"..");const files=["main.js","info.json","icon.svg","README.md","qwen-tts-helper.ps1","LICENSE","SECURITY.md","CHANGELOG.md"];const patterns=[/sk-[A-Za-z0-9_-]{8,}/g,/Bearer\\s+[A-Za-z0-9._-]{12,}/gi,/C:\\\\Users\\/gi,/AppData/gi,/codex-clipboard/gi];
for(const file of files){const bytes=await readFile(resolve(root,file));if(bytes[0]===239&&bytes[1]===187&&bytes[2]===191)throw Error(file+" contains BOM");const text=bytes.toString("utf8");for(const pattern of patterns){pattern.lastIndex=0;if(pattern.test(text))throw Error(file+" matched privacy pattern "+pattern);}}
const info=JSON.parse(await readFile(resolve(root,"info.json"),"utf8"));if(info.id!=="plugin.com.pot-app.qwen3-tts-realtime-bailian")throw Error("Unexpected plugin id");console.log("Checks passed");
