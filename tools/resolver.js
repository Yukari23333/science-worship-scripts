// Constructed in the host window so shared downloads survive iframe replacement.
const memo = new Map(), loaded = Object.create(null);
const valid = (v,m) => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v) && Number(v.split('.')[0]) === m;
const cmp = (a,b) => {const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];};
const read = k => {try{return localStorage.getItem(k)}catch(_){return null}};
const write = (k,v) => {try{localStorage.setItem(k,v)}catch(_){}};
const remove = k => {try{localStorage.removeItem(k)}catch(_){}};
let lastToast = 0;
async function fetchBody(url,ms,json=false,cache='default') {
  const ac=new AbortController(), t=setTimeout(()=>ac.abort(),ms);
  try {const r=await fetch(url,{signal:ac.signal,cache});if(!r.ok)throw Error('HTTP '+r.status);return json?await r.json():await r.text();}
  finally {clearTimeout(t)}
}
function ask(c){
  const stamp=Date.now();
  const query=async u=>{
    try{
      const j=await fetchBody(u+(u.includes('?')?'&':'?')+'sw_update='+stamp,c.wait,true,'no-store');
      const v=j?.[String(c.major)];
      return valid(v,c.major)&&cmp(v,c.min)>=0?v:null;
    }catch(_){return null}
  };
  // The raw repository channel is authoritative; CDN mirrors are fallback only.
  const raw=c.channels.find(u=>u.startsWith('https://raw.githubusercontent.com/'));
  const mirrors=Promise.all(c.channels.filter(u=>u!==raw).map(query));
  return (async()=>{
    const official=raw?await query(raw):null;
    if(official)return official;
    const versions=(await mirrors).filter(Boolean).sort((a,b)=>cmp(b,a));
    return versions[0]||null;
  })();
}
async function mirror(c,ver,file,check){
  const jobs=c.bases.map(async base=>{const url=base.replace('{version}',ver)+'/dist/'+file;const value=await fetchBody(url,c.downloadWait,file==='release.json');await check(value);return {url,value};});
  try{return await Promise.any(jobs)}catch(e){throw Error(file+' @ '+ver+'：'+(e.errors||[e]).map(x=>x.message||String(x)).join(' / '))}
}
async function bundle(c,ver){
  const manifest=(await mirror(c,ver,'release.json',m=>{
    if(m?.version!==ver||m?.format!==1||!c.files.every(f=>Number.isSafeInteger(m.files?.[f]?.bytes)&&m.files[f].bytes>0&&/^[0-9a-f]{64}$/.test(m.files[f].sha256)))throw Error('发布清单不匹配');
  })).value;
  const entries=await Promise.all(c.files.map(async file=>{
    const obj=await mirror(c,ver,file,async source=>{
      if(!source.startsWith('// Science Worship remote '+file+' '+ver+'\n')||!source.endsWith('\n// Science Worship remote end\n'))throw Error('文件标识不匹配');
      const bytes=new TextEncoder().encode(source), info=manifest.files[file];
      if(bytes.length!==info.bytes)throw Error('文件长度不匹配');
      if(globalThis.crypto?.subtle){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==info.sha256)throw Error('SHA-256 不匹配');}
    });return [file,{source:obj.value,url:obj.url}];
  }));
  return {version:ver,files:Object.fromEntries(entries)};
}
function pick(c){
  const key=c.repo+'@'+c.major+'/'+c.min, ls='sw-remote:'+key;
  if(memo.has(key))return memo.get(key);
  const saved=read(ls),ok=valid(saved,c.major)&&cmp(saved,c.min)>=0;
  const p=(async()=>{
    // Resolve the current version before executing either script.
    const fresh=await ask(c);
    const candidates=[...new Set([fresh,ok?saved:null,c.min].filter(Boolean))].sort((a,b)=>cmp(b,a));
    let lastError;
    for(const ver of candidates){
      try{
        const result=await bundle(c,ver);
        // Persist only a verified bundle. Do not regress when a mirror is stale.
        if(!ok||cmp(ver,saved)>=0)write(ls,ver);
        return result;
      }catch(e){
        lastError=e;
        console.warn('[Science Worship remote] '+ver+' 下载失败，尝试其他兼容版本',e);
      }
    }
    throw lastError||Error('没有可用的兼容版本');
  })();memo.set(key,p);
  p.catch(()=>{if(memo.get(key)===p)memo.delete(key)});
  return p;
}
return {pick,loaded,note(file,info){loaded[file]=info},shouldToast(){const now=Date.now();if(now-lastToast<15000)return false;lastToast=now;return true}};
