#!/usr/bin/env python3
"""Run from a local clone of the configured repository, with Git authenticated."""
import argparse, hashlib, json, subprocess, sys, urllib.request
from build import ROOT, REPO, FILES, CARD_VERSIONS, build, version, dump

def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def run(*args):subprocess.run(['git',*args],cwd=ROOT,check=True)
def verify(v):
    base=f'https://cdn.jsdelivr.net/gh/{REPO}@{v}/dist/'
    def get(f):
        with urllib.request.urlopen(base+f,timeout=30) as r:return r.read()
    manifest=json.loads(get('release.json'))
    if manifest['version']!=v or manifest.get('compatibility',{}).get('cardVersions')!=CARD_VERSIONS:raise RuntimeError('CDN 清单版本或角色卡兼容声明不匹配')
    for f in FILES:
        b=get(f); info=manifest['files'][f]
        if len(b)!=info['bytes'] or hashlib.sha256(b).hexdigest()!=info['sha256']:raise RuntimeError('CDN 校验失败：'+f)

def promote(v):
    verify(v)
    p=ROOT/'channels.json';j=json.loads(p.read_text(encoding='utf-8'))
    if j.get('1') not in ('1.0.14','1.0.15') or j.get('latest')!=j.get('1'):raise RuntimeError('旧加载器渠道必须为 1.0.14 或过渡版 1.0.15')
    mapping=j.setdefault('cardVersions',{})
    nums=lambda s:tuple(map(int,s.split('.')))
    for cv in CARD_VERSIONS:
        if cv in mapping and nums(mapping[cv])>nums(v):raise RuntimeError('拒绝倒退已有兼容渠道')
        mapping[cv]=v
    p.write_bytes(dump(j).encode('utf-8'));run('add','--','channels.json')
    if git('diff','--cached','--name-only'):run('commit','-m',f'Promote {v} for {CARD_VERSIONS}')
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
        run('add','--','src','dist','loaders','tools','data')
        if git('diff','--cached','--name-only'):run('commit','-m',f'Build {v}')
        run('tag',v);run('push','origin','main');run('push','origin',f'refs/tags/{v}')
    try:promote(v)
    except Exception as e:sys.exit(f'未更新渠道：{e}\n确认标签已推送且 CDN 可用后，执行 python tools/publish.py {v} --promote-only')
