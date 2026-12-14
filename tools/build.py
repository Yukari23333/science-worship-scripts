#!/usr/bin/env python3
"""Build the 1.1.x card-compatible distributions and standalone Tavern Helper plugins."""
import argparse, hashlib, json, re, subprocess, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REPO='Yukari23333/science-worship-scripts'
FILES=['status-bar.js','opening.js']
CARD_VERSIONS=['20261214']
META={'status-bar.js':('科学崇拜 · 远程状态栏','76b3bf7a-e31c-4608-970f-66c02b40a95d',['检查状态栏更新','应用状态栏更新']),'opening.js':('科学崇拜 · 远程开局','27f051b3-04ba-4b3f-9876-156fadd78058',['检查开局更新','应用开局更新','诊断开局'])}
def dump(obj): return json.dumps(obj,ensure_ascii=False,indent=2)+'\n'
def version(v):
    if not re.fullmatch(r'1\.1\.(0|[1-9]\d{0,5})',v): raise ValueError('本分支仅构建 1.1.x；旧版请使用对应旧标签')
    return v
def loader(v,file):
    version(v)
    r=(ROOT/'tools/compat-resolver.js').read_text(encoding='utf-8')
    t=(ROOT/'tools/compat-loader-template.js').read_text(encoding='utf-8')
    return t.replace('__RESOLVER__',json.dumps(r,ensure_ascii=False),1).replace('__FILE__',json.dumps(file),1)
def plugin(v,file):
    name,uid,buttons=META[file]
    return {'type':'script','enabled':True,'name':name,'id':uid,'info':'全局启用；按角色卡版本选择兼容更新渠道。20261214 使用 1.1.x，其他版本保留 1.0.14。请同时替换两个旧加载器。','content':loader(v,file),'button':{'enabled':True,'buttons':[{'name':n,'visible':True} for n in buttons]},'data':{},'export_with':{'data':True,'button':True}}
def build(v):
    v=version(v); manifest={'format':1,'version':v,'compatibility':{'cardVersions':CARD_VERSIONS},'files':{}}
    for sub in ('dist','loaders'): (ROOT/sub).mkdir(exist_ok=True)
    for f in FILES:
        source=(ROOT/'src'/f).read_text(encoding='utf-8-sig')
        content=f'// Science Worship remote {f} {v}\n'+source.rstrip()+'\n// Science Worship remote end\n'
        data=content.encode('utf-8'); (ROOT/'dist'/f).write_bytes(data)
        manifest['files'][f]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
        (ROOT/'loaders'/f.replace('.js','-loader.txt')).write_bytes(loader(v,f).encode('utf-8'))
        (ROOT/'loaders'/f.replace('.js','-plugin.json')).write_bytes(dump(plugin(v,f)).encode('utf-8'))
        if shutil.which('node'):
            for code in (content,loader(v,f)):
                subprocess.run(['node','--input-type=module','--check'],input=code.encode(),check=True)
    (ROOT/'dist/release.json').write_bytes(dump(manifest).encode('utf-8'))
    print('构建完成：'+v)
def patch_card(v,path,out):
    d=json.loads(Path(path).read_text(encoding='utf-8-sig'))
    cv=d.get('data',{}).get('character_version')
    if cv not in CARD_VERSIONS or (d.get('character_version') and d['character_version']!=cv): raise ValueError('角色卡版本不兼容：'+str(cv))
    scripts=d['data']['extensions']['tavern_helper']['scripts']
    for f in FILES:
        n=META[f][0]
        hits=[s for s in scripts if s.get('name')==n and s.get('type')=='script']
        if len(hits)>1: raise ValueError('脚本名称重复：'+n)
        if hits: hits[0].update(content=loader(v,f),enabled=True)
        else: scripts.append(plugin(v,f))
    for s in scripts:
        if s.get('name') in ('悬浮状态栏','自由开局 · 命运建档'): s['enabled']=False
    Path(out).write_bytes(dump(d).encode('utf-8'))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('version');p.add_argument('--card');p.add_argument('--out');a=p.parse_args()
    if bool(a.card)!=bool(a.out):p.error('--card 和 --out 必须同时使用')
    build(a.version)
    if a.card:patch_card(a.version,a.card,a.out)
