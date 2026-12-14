#!/usr/bin/env python3
"""Build the immutable migration release on its dedicated branch, never on main."""
import json, hashlib, subprocess, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
V='1.0.15'
branch=subprocess.check_output(['git','branch','--show-current'],cwd=ROOT,text=True).strip()
if branch!='release-1.0.15': raise SystemExit('Run only on release-1.0.15')
resolver=(ROOT/'tools/compat-resolver.js').read_text(encoding='utf-8')
loader=(ROOT/'tools/compat-loader-template.js').read_text(encoding='utf-8')
template=(ROOT/'tools/bridge-template.js').read_text(encoding='utf-8')
manifest={'format':1,'version':V,'compatibility':{'mode':'migration','targetChannels':['1.0.14','1.1.x']},'files':{}}
for f in ['opening.js','status-bar.js']:
    compat=loader.replace('__RESOLVER__',json.dumps(resolver,ensure_ascii=False),1).replace('__FILE__',json.dumps(f),1)
    body=template.replace('__FILE__',json.dumps(f),1).replace('__COMPAT_LOADER__',compat,1)
    code=f'// Science Worship remote {f} {V}\n'+body.rstrip()+'\n// Science Worship remote end\n'
    data=code.encode('utf-8')
    (ROOT/'dist'/f).write_bytes(data)
    manifest['files'][f]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
    if shutil.which('node'):subprocess.run(['node','--input-type=module','--check'],input=data,check=True)
(ROOT/'dist/release.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
