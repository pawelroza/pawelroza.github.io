// Fixed destination. Only the authenticated Contents PUT can write to the site.
const api='https://api.github.com/repos/pawelroza/pawelroza.github.io/';
const branch='main';
const encoding=new TextEncoder();
let credential='';
export const connected=()=>Boolean(credential);
export function disconnect(){credential=''}
window.addEventListener('pagehide',disconnect);

export function validPath(path){
 return typeof path==='string' && !/^(?:index\.html$|editor[./]|reader[./](?!index\.html$))/.test(path)
  && /^(?:[a-z0-9][a-z0-9_-]*\/index|[a-z0-9][a-z0-9_-]*)\.html$/.test(path);
}
export function address(path){
 if(!validPath(path))throw Error('Проверьте адрес статьи.');
 return 'https://pavelrozanov.com/blog/'+path.replace(/\/index\.html$/,'/');
}
export function slug(title){
 const letters=['a','b','v','g','d','e','yo','zh','z','i','y','k','l','m','n','o','p','r','s','t','u','f','h','ts','ch','sh','sch','','y','','e','yu','ya'];
 const dict=Object.fromEntries([...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'].map((ch,i)=>[ch,letters[i]]));
 return [...title.toLowerCase()].map(ch=>dict[ch]??ch).join('').replace(/[^a-z0-9]+/g,'-').slice(0,68).replace(/^-|-$/g,'');
}

// Match the Git blob identifier even for large files returned as raw UTF-8.
export async function version(source){
 const data=encoding.encode(source), prefix=encoding.encode('blob '+data.length+'\0');
 const buf=new Uint8Array(prefix.length+data.length);
 buf.set(prefix);buf.set(data,prefix.length);
 const hash=await crypto.subtle.digest('SHA-1',buf);
 return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function base64(source){
 const bytes=encoding.encode(source);
 let str='';
 for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(str);
}
async function request(endpoint,{raw=false,body,token=''}={}){
 const headers={Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'};
 if(token)headers.Authorization='Bearer '+token;
 if(body)headers['Content-Type']='application/json';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),body?60000:20000);
 try{
  const result=await fetch(api+endpoint,{
   method:body?'PUT':'GET',headers,body:body?JSON.stringify(body):undefined,
   cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal
  });
  if(!result.ok){
   const code=result.status;
   const reason=code===401?'GitHub не принял токен. Проверьте срок действия и вставьте токен заново.':
    code===429||result.headers.get('x-ratelimit-remaining')==='0'?'Достигнут лимит GitHub. Повторите позже.':
    code===409||code===422?'Файл изменился или адрес уже занят. Проверьте версию перед повтором.':
    code===403||code===404?'Проверьте доступ к pawelroza.github.io и права Contents → Read and write.':
    code===413?'Файл слишком большой. Уменьшите изображения.':'GitHub временно недоступен. Повторите позже.';
   if(token&&[401,403,404].includes(code))disconnect();
   throw Object.assign(Error(reason),{code});
  }
  return await (raw?result.text():result.json());
 }catch(e){
  if(e.code>=400)throw e;
  throw Error(body?'Нет подтверждения от GitHub. Перед повтором проверьте версию на сайте.':'Не удалось связаться с GitHub. Проверьте интернет и повторите.');
 }finally{clearTimeout(timer)}
}
function file(path){
 if(!validPath(path))throw Error('Этот адрес зарезервирован.');
 return 'contents/blog/'+path;
}
export async function remote(path){
 const html=await request(file(path)+'?ref='+branch,{raw:true});
 return {html,sha:await version(html)};
}
export async function catalog(){
 const data=await request('git/trees/'+branch+'?recursive=1');
 return data.tree.filter(t=>t.type==='blob'&&t.path.startsWith('blog/'))
  .map(t=>({path:t.path.slice(5),sha:t.sha})).filter(t=>validPath(t.path));
}
export async function publish({path,html,title,previous,token}){
 const key=credential||token;
 if(!/^github_pat_[a-zA-Z0-9_]+$/.test(key))throw Error('Вставьте fine-grained токен GitHub, который начинается с github_pat_.');
 const payload={branch,content:base64(html),message:(previous?'Обновить статью «':'Опубликовать статью «')+title.trim().slice(0,100)+'»'};
 // Missing SHA means create only. GitHub rejects stale updates atomically.
 if(previous)payload.sha=previous;
 const data=await request(file(path),{body:payload,token:key});
 if(!data.content?.sha||data.content.path!=='blog/'+path)throw Error('Проверьте результат в разделе «На сайте».');
 credential=key;
 return data.content.sha;
}
