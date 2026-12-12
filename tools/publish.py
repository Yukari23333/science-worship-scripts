#!/usr/bin/env python3
"""Run from a local clone of the configured repository, with Git authenticated."""
import argparse, hashlib, json, subprocess, sys, urllib.request
from build import ROOT, REPO, FILES, build, version, dump

def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def run(*args):subprocess.run(['git',*args],cwd=ROOT,check=True)
def verify(v):
    base=f'https://cdn.jsdelivr.net/gh/{REPO}@{v}/dist/'
    def get(f):
        with urllib.request.urlopen(base+f,timeout=30) as r:return r.read()
    manifest=json.loads(get('release.json'))
    if manifest['version']!=v:raise RuntimeError('CDN 清单版本不匹配')
    for f in FILES:
        b=get(f); info=manifest['files'][f]
        if len(b)!=info['bytes'] or hashlib.sha256(b).hexdigest()!=info['sha256']:raise RuntimeError('CDN 校验失败：'+f)

def promote(v):
    verify(v)
    p=ROOT/'channels.json';j=json.loads(p.read_text(encoding='utf-8'));key=v.split('.')[0]
    nums=lambda s:tuple(map(int,s.split('.')))
    if key in j and nums(j[key])>nums(v):raise RuntimeError('拒绝倒退已有版本')
    j[key]=v;j['latest']=max((x for k,x in j.items() if k.isdigit()),key=nums)
    p.write_bytes(dump(j).encode());run('add','--','channels.json')
    if git('diff','--cached','--name-only'):run('commit','-m',f'Promote {v}')
    run('push','origin','main');print('已发布 '+v)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('version');p.add_argument('--promote-only',action='store_true');a=p.parse_args();v=version(a.version)
    if git('branch','--show-current')!='main':sys.exit('请先切换到 main 分支')
    remote=git('remote','get-url','origin').rstrip('/').removesuffix('.git')
    if remote not in (f'https://github.com/{REPO}',f'git@github.com:{REPO}',f'ssh://git@github.com/{REPO}'):sys.exit('origin 地址与配置仓库不符')
    if git('diff','--cached','--name-only'):sys.exit('请先处理已经暂存的文件')
    run('fetch','origin','main','--tags')
    if git('rev-list','--count','HEAD..origin/main')!='0':sys.exit('本地 main 落后，请先同步远程仓库')
    if a.promote_only:
        if git('status','--porcelain'):sys.exit('请先处理本地改动')
    else:
        if git('tag','--list',v):sys.exit('标签已存在；如已推送标签但尚未更新渠道，使用 --promote-only')
        if git('status','--porcelain','--','channels.json'):sys.exit('请先处理渠道文件改动')
        build(v)
        run('add','--','src','dist','loaders','tools')
        if git('diff','--cached','--name-only'):run('commit','-m',f'Build {v}')
        run('tag',v);run('push','origin','main');run('push','origin',f'refs/tags/{v}')
    try:promote(v)
    except Exception as e:sys.exit(f'未更新渠道：{e}\n确认标签已推送且 CDN 可用后，执行 python tools/publish.py {v} --promote-only')
