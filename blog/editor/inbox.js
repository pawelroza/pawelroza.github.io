// The key is imported locally, never sent to GitHub. No publishing token is needed.
const check = 'Mu4DIG2T2FTvCNoef4VtwzLILqnYfwnsXT+M3ZdDvT3ubhCbR7VweiIDnpV4uPE9HkwFFZyGiNE1zWeiK/Awx9QeNEyFDBpWMqXgTt4rpUt5Cvz3S5WPcdu3HZMkx8a4380+p6KwVsttND67PR6I4L8l5XL7YuwQ4GyWehhGfzIm6EhbaAJ/S3dS0gEXq3AwpoH69JpqBUMKbHRYr4xDZiNnhCnsHscLOoMNj5HO+bYf2/PxOA9bHbvkraQ0Yo7dgywpHvRCiWxxEodXBtdamjh5AxdxNBp+OEZ9LrNRCaiJQIl/GJb99C+IOn0tqIplzjVHrSe3tV0sdIpXmF7Juf0/Qr4EyYcI7NwT2HWEWUxzW65hiHlY/1t2GMVC8lfyiGAti9Pa4ATjAdCrNO5oBvgTk1vUzrjqm1fFn//eqoRyvvmvS3cduOSRdducO5di8NBPU/LuJwVgjFMCDzGxZ9+j5xBYFhAoz1NyTYpe9rtbsXzfA+tIqjEPKDHiuCbr';
const decode = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const utf8 = new TextDecoder('utf-8',{fatal:true});
const bytes = new TextEncoder();
const namePattern = /^\d{4}-\d{2}-\d{2}\.json$/;
const algorithm = {name:'RSA-OAEP',hash:'SHA-256'};
export async function readKey(pem){
 if(!pem.includes('-----BEGIN PRIVATE KEY-----')||pem.length>8192)throw Error('key');
 const der=decode(pem.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g,''));
 const key=await crypto.subtle.importKey('pkcs8',der,algorithm,false,['decrypt']);
 const test=await crypto.subtle.decrypt({name:'RSA-OAEP'},key,decode(check));
 if(utf8.decode(test)!=='pr-editor-v1')throw Error('key');
 return key;
}
export async function keyStore(value){
 const db=await new Promise((ok,no)=>{
  const req=indexedDB.open('pr-inbox-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('keys');
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
 });
 try{
  return await new Promise((ok,no)=>{
   const tx=db.transaction('keys',value===undefined?'readonly':'readwrite'), store=tx.objectStore('keys');
   const request=value===undefined?store.get('reader'):value===null?store.delete('reader'):store.put(value,'reader');
   tx.oncomplete=()=>ok(request.result);tx.onabort=()=>no(tx.error);
  });
 }finally{db.close()}
}
export async function unseal(key,name,packet){
 if(!namePattern.test(name)||packet.v!==1||typeof packet.data!=='string'||packet.data.length>400000)throw Error('format');
 const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},key,decode(packet.key));
 const aes=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(packet.iv),additionalData:bytes.encode(name)},aes,decode(packet.data));
 return utf8.decode(plain);
}
const api='https://api.github.com/repos/pawelroza/pawelroza.github.io/contents/inbox';
async function fetchJSON(name=''){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(api+(name?'/'+name:'')+'?ref=editor-inbox',{
    headers:{Accept:name?'application/vnd.github.raw+json':'application/vnd.github+json'},
    credentials:'omit',cache:'no-store',signal:controller.signal
  });
  if(!response.ok)throw Error('fetch');
  return await response.json();
 }finally{clearTimeout(timeout)}
}
export async function listIssues(){
 const entries=await fetchJSON();
 return entries.filter(o=>o.type==='file'&&namePattern.test(o.name)).map(o=>o.name).sort().reverse();
}
export async function readIssue(key,name){
 if(!namePattern.test(name))throw Error('name');
 return parseIssue(await unseal(key,name,await fetchJSON(name)));
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function inline(s){
 let html='',pos=0;
 for(const match of s.matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^\s<>"()]+(?:\([^()\s]*\)[^\s<>"()]*)*)\)/gi)){
  html+=escape(s.slice(pos,match.index))+'<a href="'+escape(match[2])+'">'+escape(match[1])+'</a>';
  pos=match.index+match[0].length;
 }
 return html+escape(s.slice(pos));
}
// Accept a small, deliberately HTML-free subset of Markdown.
export function parseIssue(md){
 const [first,second,...body]=md.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!/^# Пятничный отчёт № \d+$/.test(first)||!second||!body.some(x=>x.startsWith('## ')))throw Error('article');
 const content=body.map(line=>line.startsWith('## ')?'<h2>'+escape(line.slice(3))+'</h2>':'<p>'+inline(line)+'</p>').join('');
 return {title:first.slice(2),subtitle:second.replace(/^\*|\*$/g,''),kind:'Пятничный отчёт',content};
}
