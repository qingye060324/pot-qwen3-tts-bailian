const DEFAULT_WS_URL = "wss://dashscope.aliyuncs.com/api-ws/v1/realtime?model=qwen3-tts-flash-realtime";
const DEFAULT_VOICES = { zh:"Cherry", en:"Aiden", ja:"Chelsie", ko:"Momo", fr:"Serena", es:"Ethan", de:"Moon", ru:"Ethan", it:"Serena", pt:"Cherry" };
function detectLanguage(text) {
  const counts={ja:0,ko:0,zh:0,ru:0,ar:0,latin:0};
  for(const char of text){const code=char.codePointAt(0); if((code>=0x3040&&code<=0x30ff)||(code>=0x31f0&&code<=0x31ff)) counts.ja++; else if(code>=0xac00&&code<=0xd7af) counts.ko++; else if((code>=0x4e00&&code<=0x9fff)||(code>=0x3400&&code<=0x4dbf)) counts.zh++; else if(code>=0x0400&&code<=0x04ff) counts.ru++; else if(code>=0x0600&&code<=0x06ff) counts.ar++; else if(/[A-Za-zÀ-ÿ]/.test(char)) counts.latin++;}
  if(counts.ja) return "ja"; if(counts.ko) return "ko"; if(counts.zh) return "zh"; if(counts.ru) return "ru"; if(counts.ar) return "ar";
  const lower=" "+text.toLowerCase()+" ";
  const scores={fr:[" le "," la "," les "," des "," une "," est "," et "," je "," vous ","ç","é","è","à"],es:[" el "," la "," los "," una "," es "," que "," y ","¿","¡","ñ"],de:[" der "," die "," das "," und "," ist "," nicht "," ich ","ä","ö","ü","ß"],it:[" il "," lo "," gli "," una "," che "," e "," non ","zione"],pt:[" o "," os "," uma "," que "," não ","ção","ões"," você "]};
  let best="en",bestScore=0; for(const [language,markers] of Object.entries(scores)){const score=markers.reduce((n,m)=>n+(lower.includes(m)?1:0),0); if(score>bestScore){best=language;bestScore=score;}} return best;
}
function base64ToBytes(base64,CryptoJS){const data=CryptoJS.enc.Base64.parse(base64);const bytes=[];for(let i=0;i<data.sigBytes;i++)bytes.push((data.words[i>>>2]>>>(24-(i%4)*8))&255);return bytes;}
async function tts(text, lang, options={}) {
  const {config,utils}=options; const {run,CryptoJS}=utils; const apiKey=(config.apiKey||"").trim(); if(!apiKey) throw "请填写百炼 API Key";
  const detected=config.languageMode==="pot"?(lang||"en"):detectLanguage(text); const voice=config[detected+"Voice"]||DEFAULT_VOICES[detected]||config.fallbackVoice||"Cherry";
  const wsUrl=(config.wsUrl||DEFAULT_WS_URL).trim(); const key64=CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(apiKey)); const text64=CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(text));
  const result=await run("powershell.exe",["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-File","qwen-tts-helper.ps1","-ApiKeyBase64",key64,"-TextBase64",text64,"-Voice",voice,"-WsUrl",wsUrl]);
  if(result.status!==0) throw "Qwen3 TTS 辅助程序失败\n"+(result.stderr||result.stdout); const output=(result.stdout||"").trim(); if(!output) throw "Qwen3 TTS 未返回音频"; return base64ToBytes(output,CryptoJS);
}
