#!/usr/bin/env python3
"""Build tagged distributions and the two Tavern Helper loaders. No network access."""
import argparse, hashlib, json, re, subprocess, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REPO='Yukari23333/science-worship-scripts'
FILES=['status-bar.js','opening.js']
CDNS=['https://testingcf.jsdelivr.net/gh/','https://cdn.jsdelivr.net/gh/','https://fastly.jsdelivr.net/gh/']
def dump(obj): return json.dumps(obj,ensure_ascii=False,indent=2)+'\n'
def version(v):
    if not re.fullmatch(r'(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)',v): raise ValueError('使用 x.y.z 格式的版本号，不加 v')
    return v

def loader(v,file):
    cfg={'repo':REPO,'major':int(v.split('.')[0]),'min':'1.0.2' if v.split('.')[0]=='1' and tuple(map(int,v.split('.')))>=(1,0,2) else v,'files':FILES,'file':file,'wait':4000,'downloadWait':25000,'channels':['https://raw.githubusercontent.com/'+REPO+'/main/channels.json']+[x+REPO+'@main/channels.json' for x in CDNS],'bases':[x+REPO+'@{version}' for x in CDNS]+['https://raw.githubusercontent.com/'+REPO+'/{version}']}
    resolver=(ROOT/'tools/resolver.js').read_text(encoding='utf-8')
    return '''// Science Worship 远程加载器；由 tools/build.py 自动生成。
const SW_REMOTE_CFG = %s;
const SW_REMOTE_RESOLVER = %s;
await (async cfg=>{
  const W=window.parent;
  const R=W.__SW_REMOTE_V1__||(W.__SW_REMOTE_V1__=new W.Function(SW_REMOTE_RESOLVER)());
  let alive=true;const onHide=()=>{alive=false};window.addEventListener('pagehide',onHide,{once:true});
  try {
    const b=await R.pick(cfg);if(!alive)return;
    const f=b.files[cfg.file];
    const blob=URL.createObjectURL(new Blob([f.source,'\\n//# sourceURL='+f.url+'\\n'],{type:'text/javascript'}));
    try{await import(blob)}finally{URL.revokeObjectURL(blob)}
    R.note(cfg.file,{version:b.version,url:f.url,at:Date.now()});
    console.info('[Science Worship remote] '+cfg.file+' '+b.version+' ← '+f.url);
  }catch(e){
    if(!alive)return;
    R.note(cfg.file,{error:String(e),at:Date.now()});
    console.error('[Science Worship remote]',cfg.file,e);
    if(R.shouldToast()&&typeof toastr!=='undefined')toastr.error('远程脚本加载失败，请检查网络或版本发布情况。详情见控制台。','Science Worship',{timeOut:10000});
    throw e;
  }finally{window.removeEventListener('pagehide',onHide)}
})(SW_REMOTE_CFG);
'''%(json.dumps(cfg,ensure_ascii=False,separators=(',',':')),json.dumps(resolver,ensure_ascii=False))

def build(v):
    v=version(v); manifest={'format':1,'version':v,'files':{}}
    for sub in ('dist','loaders'): (ROOT/sub).mkdir(exist_ok=True)
    for f in FILES:
        source=(ROOT/'src'/f).read_text(encoding='utf-8-sig')
        content=f'// Science Worship remote {f} {v}\n'+source.rstrip()+'\n// Science Worship remote end\n'
        data=content.encode('utf-8'); (ROOT/'dist'/f).write_bytes(data)
        manifest['files'][f]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
        (ROOT/'loaders'/f.replace('.js','-loader.txt')).write_bytes(loader(v,f).encode('utf-8'))
        if shutil.which('node'):
            for code in (content,loader(v,f)):
                subprocess.run(['node','--input-type=module','--check'],input=code.encode(),check=True)
    (ROOT/'dist/release.json').write_bytes(dump(manifest).encode())
    print('构建完成：'+v)

def patch_card(v,path,out):
    d=json.loads(Path(path).read_text(encoding='utf-8-sig'))
    scripts=d['data']['extensions']['tavern_helper']['scripts']
    names={'悬浮状态栏':'status-bar.js','自由开局 · 命运建档':'opening.js'}
    for name,file in names.items():
        hits=[s for s in scripts if s.get('name')==name and s.get('type')=='script']
        if len(hits)!=1: raise ValueError('无法唯一定位：'+name)
        hits[0]['content']=loader(v,file)
    Path(out).write_bytes(dump(d).encode('utf-8'))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('version');p.add_argument('--card');p.add_argument('--out');a=p.parse_args();build(a.version)
    if bool(a.card)!=bool(a.out):p.error('--card 和 --out 必须同时使用')
    if a.card:patch_card(a.version,a.card,a.out)
