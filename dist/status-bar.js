// Science Worship remote status-bar.js 1.0.12
/* Science Worship / Academy City Terminal v7.7 / local design preview
 * Standalone Tavern Helper script. Read-only MVU adapter; no external assets.
 * Replace the original 悬浮状态栏 script, not MVU-ZOD / 变量结构 / 天数计算.
 * V6: four distinct art directions, dedicated environment, five nearby event chapters.
 * The dock is the only element in chat layout. Drawer never changes chat height.
 * All tabs share one fixed-size scrollable content viewport; height adapts only to available screen space.
 * Original event index retained from V3; five-chapter date window. No changes to MVU or worldbook.
 * Local fonts may fall back; actual Tavern Helper host integration requires live validation.
 */
(async function () {
  'use strict';
  const W = window.parent, D = W.document;
  const KEY = '__SCIENCE_WORSHIP_TERMINAL_V1__', ID = 'sw-terminal-v1';
  W[KEY]?.destroy?.();
  const preview = W === window && !!W.__SW_PREVIEW__;
  let disposed = false, timer = null, retry = null, observer = null, subscriptions = [];
  const openRelations=new Set();
  let expanded = false, tab = 'profile', selected = null, latest = null, current = null, historyOpen = false, signature = '', filter = '', notice = '';
  const THEMES = {
    academy: {name:'学园都市',en:'ACADEMY CITY',sub:'个人观测终端',mark:'⌬',colors:['#0a182a','#1b79c6','#77e4f2']},
    tokiwadai: {name:'常盘台',en:'TOKIWADAI',sub:'校园生活纪事',mark:'✿',colors:['#fff8f4','#b66c83','#d3af83']},
    arcana: {name:'魔法秘仪',en:'ARCANA',sub:'秘仪观测手札',mark:'✧',colors:['#1c132a','#8c71ae','#e7c68c']},
    dark: {name:'暗部档案',en:'DARK SIDE',sub:'内部情报档案',mark:'⟐',colors:['#17191e','#4e525a','#ff8c88']}
  };
  const themeKey='science-worship:terminal:theme';
  const hasTheme=v=>Object.prototype.hasOwnProperty.call(THEMES,v);
  let chosenTheme=null, themeOpen=false, revealFuture=false;
  try{const saved=W.localStorage.getItem(themeKey);if(hasTheme(saved))chosenTheme=saved;}catch(_){}
  const activeTheme=r=>chosenTheme||(r?.$能力者===false?'arcana':r?.$初始化==='C'?'tokiwadai':'academy');
  function chooseTheme(id){if(!hasTheme(id))return;chosenTheme=id;themeOpen=false;try{W.localStorage.setItem(themeKey,id);}catch(_){}render();q('[data-theme-choice="'+id+'"]')?.focus();}
  function themeMarkup(id){if(!themeOpen)return '';return `<div class="theme-picker" aria-label="主题选择"><div class="theme-head"><span>界面主题 <small>APPEARANCE</small></span><button class="control" type="button" data-command="auto-theme">自动主题</button></div><div class="theme-grid">${Object.entries(THEMES).map(([key,t])=>`<button type="button" class="theme-option ${id===key?'picked':''}" data-theme-choice="${key}" aria-pressed="${id===key}"><span class="swatches" aria-hidden="true">${t.colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span><span class="theme-option-label"><b>${t.name}</b><small>${t.en}</small></span><span class="check">${id===key?'✓':''}</span></button>`).join('')}</div></div>`;}
  const prefsKey='science-worship:terminal:appearance-v4';
  const FONTS={auto:['跟随主题',''],sans:['现代黑体','"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif'],serif:['雅致宋体','"Noto Serif CJK SC", "Songti SC", SimSun, Georgia, serif'],round:['圆润字体','"Yuanti SC", "Hiragino Maru Gothic ProN", "Microsoft YaHei", sans-serif'],mono:['终端等宽','"Cascadia Mono", Consolas, "Microsoft YaHei", monospace']};
  const defaults={font:'auto',scale:100,portraitScale:100,playerPortraitScale:100,portraits:{}};
  let prefs={...defaults,portraits:{}}, avatarTarget='@player', avatarBusy=false;
  try{const x=JSON.parse(W.localStorage.getItem(prefsKey)||'{}');if(x&&typeof x==='object'){if(Object.hasOwn(FONTS,x.font))prefs.font=x.font;if([90,100,110,120].includes(x.scale))prefs.scale=x.scale;if([75,90,100,110,125,150].includes(x.portraitScale))prefs.portraitScale=x.portraitScale;if([75,90,100,110,125,150].includes(x.playerPortraitScale))prefs.playerPortraitScale=x.playerPortraitScale;if(x.portraits&&typeof x.portraits==='object')for(const [k,v] of Object.entries(x.portraits)){if(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<400000)Object.defineProperty(prefs.portraits,k,{value:v,writable:true,enumerable:true,configurable:true});}}}catch(_){}
  function savePrefs(){try{W.localStorage.setItem(prefsKey,JSON.stringify(prefs));return true;}catch(_){notice='本地存储空间不足，当前设置仅在本次会话生效。';return false;}}
  const NPC_AVATAR_NAMES=new Set(["一方通行","上条当麻","五和","亚雷斯塔·克劳利","亲船最中","亲船素甘","伊莉莎德","伊莉莎莉娜","佐久辰彦","佐天泪子","作乐木鸣羽","克兰斯·R·察尔斯基","冥土追魂","凯兹·诺克莱本","凯莉莎","初春饰利","削板军霸","前方之风","博士","史提尔·马格努斯","右方之火","后方之水","吹寄制理","固法美伟","土御门元春","土御门舞夏","垣根帝督","埃斯特·罗森塔尔","多莉","奥索拉·阿奎纳","姬神秋沙","婚后光子","安洁莉娜","尼古拉·托尔斯泰","山手","左方之地","布束砥信","帆风润子","建宫斋字","弓箭猎虎","彼亚吉欧·普索尼","御坂妹妹","御坂美琴","心理定规","手盐惠未","操齿凉子","最后之作","月咏小萌","木原幻生","木山春生","查乐","欧提努斯","欧莉安娜·汤姆森","欧雷尔斯","泡浮万彬","泷壶理后","海原光贵","清清太郎丸","湾内绢保","滨面仕上","爱华斯","瓦希莉莎","番外个体","白井黑子","砂皿致密","神裂火织","索绮特","结标淡希","绢旗最爱","美山写影","芙兰达·塞维伦","芳川桔梗","茵蒂克丝","药丸医月","莉梅亚","莎夏·克洛伊洁芙","莎特奥拉·塞克温茨雅","萝拉·斯图亚特","蓝发耳环","蕾薇妮雅·柏德蔚","薇莉安","誉望万化","警策看取","铁网","雅妮丝·桑提斯","雪莉·克伦威尔","雷蒂丽·坦格洛德","露琪亚","风斩冰华","食蜂操祈","饭栖莉泽","马场芳郎","马太·里斯","骑士团长","鸣护艾丽莎","麦野沉利","黄泉川爱穗"]);
  const AVATAR_BASES=['https://cdn.jsdelivr.net/gh/Yukari23333/science-worship-scripts@1.0.2/avatars/','https://raw.githubusercontent.com/Yukari23333/science-worship-scripts/1.0.2/avatars/'];
  const portraitKey=n=>'npc:'+String(n);
  const npcPortraitName=n=>{let v=clean(n).replace(/\s+/g,'');const aliases={'最后之作(打止)':'最后之作','最后之作（打止）':'最后之作','打止':'最后之作','LastOrder':'最后之作','御坂10032号':'御坂妹妹'};v=aliases[v]||v;return NPC_AVATAR_NAMES.has(v)?v:null;};
  function portrait(k,name,cls=''){
    const custom=Object.hasOwn(prefs.portraits,k)?prefs.portraits[k]:'';
    const mapped=!custom&&k.startsWith('npc:')?npcPortraitName(k.slice(4)):null;
    const sources=mapped?AVATAR_BASES.map(base=>base+encodeURIComponent(mapped)+'.png'):[];
    const initial=Array.from(clean(name)||'？')[0];
    const imgSrc=custom||sources[0]||'';
    const fallback=sources.length>1?` data-fallback="${esc(sources[1])}" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;delete this.dataset.fallback}else{this.remove()}"`:' onerror="this.remove()"';
    return `<span class="portrait ${cls}" aria-label="${esc(name)}的头像"><span class="portrait-initial">${esc(initial)}</span>${imgSrc?`<img src="${esc(imgSrc)}" alt="" loading="lazy" decoding="async" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"${fallback}>`:''}</span>`;
  }
  function portraitOptions(r){const names=Object.keys(r?.关系||{});if(avatarTarget!=='@player'&&!names.some(n=>portraitKey(n)===avatarTarget))avatarTarget='@player';return `<option value="@player" ${avatarTarget==='@player'?'selected':''}>玩家 · ${esc(getUser())}</option>${names.map(n=>`<option value="${esc(portraitKey(n))}" ${avatarTarget===portraitKey(n)?'selected':''}>${esc(clean(n))}</option>`).join('')}`;}
  async function uploadPortrait(file){if(!file||avatarBusy)return;if(!/^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(file.type)||file.size>12*1024*1024){notice='请选择 12 MB 以内的常见图片格式。';render();return;}const target=avatarTarget;avatarBusy=true;let url;try{url=W.URL.createObjectURL(file);const img=new W.Image();await new Promise((ok,bad)=>{img.onload=ok;img.onerror=bad;img.src=url;});if(disposed)return;const side=Math.min(img.naturalWidth,img.naturalHeight);if(!side)throw Error('empty');const canvas=D.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#171b24';ctx.fillRect(0,0,256,256);ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);const data=canvas.toDataURL('image/jpeg',.83);Object.defineProperty(prefs.portraits,target,{value:data,writable:true,enumerable:true,configurable:true});notice='头像已更新。';savePrefs();}catch(_){notice='无法读取这张图片，请尝试 PNG 或 JPEG。';}finally{if(url)W.URL.revokeObjectURL(url);avatarBusy=false;if(!disposed)render();}}
  const UPDATE_REPO='Yukari23333/science-worship-scripts',UPDATE_FILES=['status-bar.js','opening.js'],UPDATE_PREFIX='sw-remote:'+UPDATE_REPO+'@1/';
  const UPDATE_BASES=['https://raw.githubusercontent.com/'+UPDATE_REPO+'/{version}',...['testingcf','cdn','fastly'].map(m=>'https://'+m+'.jsdelivr.net/gh/'+UPDATE_REPO+'@{version}')];
  const UPDATE_CHANNELS=['https://raw.githubusercontent.com/'+UPDATE_REPO+'/main/channels.json',...['testingcf','cdn','fastly'].map(m=>'https://'+m+'.jsdelivr.net/gh/'+UPDATE_REPO+'@main/channels.json')];
  const validUpdateVersion=v=>typeof v==='string'&&/^1\.\d+\.\d+$/.test(v);
  const compareUpdateVersions=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]};
  let updateLatest=null,updateBusy='',updateMessage='',updateCheckedAt=0,updateQueued=false;
  function runningVersions(){
    const loaded=W.__SW_REMOTE_V1__?.loaded||{};
    return UPDATE_FILES.map(f=>validUpdateVersion(loaded[f]?.version)?loaded[f].version:null);
  }
  function updateAvailable(v=updateLatest){
    const a=runningVersions();return !!v&&a.some(x=>x&&compareUpdateVersions(v,x)>0)&&!a.some(x=>x&&compareUpdateVersions(v,x)<0);
  }
  async function fetchUpdateChannel(url){
    const ac=new W.AbortController(),timer=W.setTimeout(()=>ac.abort(),4000);
    try{const r=await W.fetch(url+'?sw_update='+Date.now(),{cache:'no-store',signal:ac.signal});if(!r.ok)return null;const j=await r.json();return validUpdateVersion(j?.['1'])?j['1']:null}catch(_){return null}finally{W.clearTimeout(timer)}
  }
  async function queryUpdateChannel(){
    const mirrors=Promise.all(UPDATE_CHANNELS.slice(1).map(fetchUpdateChannel));
    const raw=await fetchUpdateChannel(UPDATE_CHANNELS[0]);if(raw)return raw;
    return (await mirrors).filter(Boolean).sort((a,b)=>compareUpdateVersions(b,a))[0]||null;
  }
  function updateMarkup(){
    const a=runningVersions(),same=a[0]&&a[0]===a[1],running=same?a[0]:a.some(Boolean)?'状态栏 '+(a[0]||'未知')+' / 开局 '+(a[1]||'未知'):'未识别';
    const remote=updateLatest||'尚未获取',available=updateAvailable();
    const msg=updateMessage||(updateBusy==='check'?'正在检查版本…':available?'发现新版本':updateLatest&&same&&a[0]===updateLatest?'已是最新版本':updateLatest&&a.some(x=>x&&compareUpdateVersions(x,updateLatest)>0)?'当前版本高于查询结果，可能存在渠道缓存。':'');
    return `<div class="version-panel"><div class="version-values"><div><small>当前版本</small><strong>${esc(running)}</strong></div><div><small>最新版本</small><strong>${esc(remote)}</strong></div></div><div class="version-actions"><button class="control" type="button" data-command="check-version" ${updateBusy?'disabled':''}>${updateBusy==='check'?'检查中…':'检查更新'}</button><button class="control ${available?'active':''}" type="button" data-command="install-version" ${updateBusy||!available?'disabled':''}>${updateBusy==='install'?'校验中…':'立即更新'}</button></div><div class="version-note" role="status">${esc(msg||'检查远程脚本版本，不影响角色卡和存档。')}</div></div>`;
  }
  async function checkVersion(){
    if(disposed||updateBusy)return;
    updateBusy='check';updateMessage='';renderUpdate();
    try{const v=await queryUpdateChannel();if(disposed)return;updateLatest=v;updateCheckedAt=Date.now();if(!v)updateMessage='无法获取最新版本，请检查网络后重试。';}
    catch(_){updateLatest=null;updateCheckedAt=Date.now();updateMessage='检查更新失败，请重试。';}
    finally{updateBusy='';if(!disposed)renderUpdate()}
  }
  function canReloadForUpdate(){
    const input=D.getElementById('send_textarea'),ctx=W.SillyTavern?.getContext?.()||{};
    return !input?.value?.trim()&&!D.body?.classList.contains('generating')&&D.body?.dataset?.generating!=='true'&&ctx.isGenerating!==true&&!D.querySelector('#sw-origin-overlay');
  }
  async function installVersion(){
    if(disposed||updateBusy||!updateAvailable())return;
    if(!canReloadForUpdate()){updateMessage='请先结束生成、关闭建档窗口并处理未发送草稿。';renderUpdate();return}
    updateBusy='install';updateMessage='正在获取版本并校验发布文件…';renderUpdate();
    try{
      const v=await queryUpdateChannel();if(disposed)return;
      updateLatest=v;updateCheckedAt=Date.now();
      if(!v)throw Error('无法获取远程版本');
      if(!updateAvailable(v)){updateMessage='没有可用的更高版本。';return}
      const loader=W.__SW_REMOTE_V1__;
      if(typeof loader?.pick!=='function')throw Error('无法识别远程加载器');
      const checked=await loader.pick({repo:UPDATE_REPO,major:1,min:v,files:UPDATE_FILES,channels:[],bases:UPDATE_BASES,wait:4000,downloadWait:25000});
      if(disposed)return;
      if(checked?.version!==v||!UPDATE_FILES.every(f=>typeof checked.files?.[f]?.source==='string'))throw Error('版本校验未通过');
      if(!canReloadForUpdate())throw Error('当前有未完成操作，请结束后重试');
      if(!W.confirm('已校验版本 '+v+' 的两份脚本。是否立即刷新酒馆以应用更新？\n\n不会删除聊天记录、建档存档、头像或外观设置。')){updateMessage='已取消刷新，当前运行版本不变。';return}
      const storage=W.localStorage,keys=new Set([UPDATE_PREFIX+'1.0.0',UPDATE_PREFIX+'1.0.2']);
      for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(UPDATE_PREFIX)&&validUpdateVersion(k.slice(UPDATE_PREFIX.length))&&compareUpdateVersions(v,k.slice(UPDATE_PREFIX.length))>=0)keys.add(k)}
      for(const k of keys)storage.setItem(k,v);
      updateMessage='校验通过，正在刷新酒馆…';renderUpdate();W.location.reload();
    }catch(err){updateMessage='更新未完成：'+String(err?.message||err)+'。当前运行版本未变。';}
    finally{updateBusy='';if(!disposed)renderUpdate()}
  }
  function queueVersionCheck(fromCover=false){
    if(preview||disposed||updateBusy||updateQueued||Date.now()-updateCheckedAt<60000)return;
    updateQueued=true;W.setTimeout(()=>{updateQueued=false;if(!disposed&&(fromCover||(expanded&&tab==='settings'))&&!updateBusy)checkVersion()},0);
  }
  function notifyVersionUI(){try{W.dispatchEvent(new W.Event('sw-version-ui-change'))}catch(_){}}
  function renderUpdate(){if(!disposed)render();notifyVersionUI()}
  function settingsPanel(r,themeId){
    const options=portraitOptions(r), name=avatarTarget==='@player'?getUser():avatarTarget.slice(4);
    return `<div class="settings-stack">
      <section class="sheet"><header class="section-head"><div class="heading"><span>界面主题</span><small>APPEARANCE</small></div><button class="control ${chosenTheme===null?'active':''}" type="button" data-command="auto-theme">${chosenTheme===null?'✓ ':''}自动主题</button></header><div class="theme-grid">${Object.entries(THEMES).map(([key,t])=>`<button type="button" class="theme-option ${themeId===key?'picked':''}" data-theme-choice="${key}" aria-pressed="${themeId===key}"><span class="theme-art" data-art="${key}" aria-hidden="true"><i></i><em></em><span>${t.mark}</span></span><span class="theme-option-label"><b>${t.name}</b><small>${t.en}</small></span><span class="check">${themeId===key?'✓':''}</span></button>`).join('')}</div></section>
      <section class="sheet"><header class="section-head"><div class="heading"><span>字体与字号</span><small>TYPOGRAPHY</small></div></header><div class="setting-fields"><label>字体<select data-pref="font">${Object.entries(FONTS).map(([k,v])=>`<option value="${k}" ${prefs.font===k?'selected':''}>${v[0]}</option>`).join('')}</select></label><label>文字大小<select data-pref="scale">${[90,100,110,120].map(n=>`<option value="${n}" ${prefs.scale===n?'selected':''}>${n}%</option>`).join('')}</select></label></div><div class="font-sample">学园都市 · 个人现实 <small>Academy City / Level 3</small></div></section>
      <section class="sheet"><header class="section-head"><div class="heading"><span>头像管理</span><small>PORTRAITS</small></div></header><div class="portrait-manager"><div class="avatar-preview">${portrait(avatarTarget,name,'settings-portrait')}</div><div class="avatar-edit-fields"><label>当前人物<select data-avatar-target aria-label="头像对象">${options}</select></label><div class="avatar-buttons"><label class="control file-button">上传头像<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" data-avatar-file></label><button type="button" class="control" data-command="clear-avatar">清除头像</button></div></div></div><div class="portrait-sizing">${[['playerPortraitScale','主角头像大小','仅影响角色页主角头像'],['portraitScale','NPC 头像大小','仅影响关系页人物头像']].map(([key,label,desc])=>`<div class="size-group"><div class="size-line"><div><b>${label}</b><small>${desc}</small></div><strong>${prefs[key]}%</strong></div><div class="size-options" role="group" aria-label="${label}">${[75,90,100,110,125,150].map(n=>`<button type="button" data-avatar-scale="${n}" data-avatar-scale-kind="${key}" class="${prefs[key]===n?'active':''}" aria-pressed="${prefs[key]===n}">${n}%</button>`).join('')}</div></div>`).join('')}</div></section>
      <section class="sheet maintenance"><div class="heading"><span>更新与维护</span><small>MAINTENANCE</small></div>${updateMarkup()}<div class="maintenance-row"><div><b>远程版本缓存</b><small>保留存档、头像及所有外观设置。</small></div><button class="control" data-command="clear-update-cache" type="button">清除缓存并刷新</button></div><div class="maintenance-row"><div><b>默认外观</b><small>仅恢复主题、字体及两类头像大小。</small></div><button class="control" data-command="reset-look" type="button">恢复默认</button></div></section>
    </div>`;
  }
  const EVENTS = [{"id":0,"title":"共通前期","start":"2019-07-11","end":"2019-07-15","dates":["2019-07-11","2019-07-12","2019-07-13","2019-07-14","2019-07-15"]},{"id":1,"title":"幻想御手 · 茵蒂克丝","start":"2019-07-16","end":"2019-07-24","dates":["2019-07-16","2019-07-17","2019-07-18","2019-07-19","2019-07-20","2019-07-21","2019-07-22","2019-07-23","2019-07-24"]},{"id":2,"title":"暑假 · 吸血杀手 · 大蜘蛛 · 工科标本 · 乱杂开放","start":"2019-07-25","end":"2019-08-09","dates":["2019-07-25","2019-07-26","2019-07-27","2019-07-28","2019-07-29","2019-07-30","2019-07-31","2019-08-01","2019-08-02","2019-08-03","2019-08-04","2019-08-05","2019-08-06","2019-08-07","2019-08-08","2019-08-09"]},{"id":3,"title":"超电磁炮量产计划","start":"2019-08-10","end":"2019-08-26","dates":["2019-08-10","2019-08-11","2019-08-12","2019-08-13","2019-08-14","2019-08-15","2019-08-16","2019-08-17","2019-08-18","2019-08-19","2019-08-20","2019-08-21","2019-08-22","2019-08-23","2019-08-24","2019-08-25","2019-08-26"]},{"id":4,"title":"最后之作 · 革命未明 · 天使坠落","start":"2019-08-27","end":"2019-08-31","dates":["2019-08-27","2019-08-28","2019-08-29","2019-08-30","2019-08-31"]},{"id":5,"title":"学艺都市 · 风斩冰华 · 死灵术士","start":"2019-09-01","end":"2019-09-05","dates":["2019-09-01","2019-09-02","2019-09-03","2019-09-04","2019-09-05"]},{"id":6,"title":"火星生命 · 法之书","start":"2019-09-06","end":"2019-09-10","dates":["2019-09-06","2019-09-07","2019-09-08","2019-09-09","2019-09-10"]},{"id":7,"title":"恩底弥翁 · 树状图设计者","start":"2019-09-11","end":"2019-09-18","dates":["2019-09-11","2019-09-12","2019-09-13","2019-09-14","2019-09-15","2019-09-16","2019-09-17","2019-09-18"]},{"id":8,"title":"大霸星祭 · 外装代脑","start":"2019-09-19","end":"2019-09-25","dates":["2019-09-19","2019-09-20","2019-09-21","2019-09-22","2019-09-23","2019-09-24","2019-09-25"]},{"id":9,"title":"女王舰队 · 预知未来","start":"2019-09-26","end":"2019-09-28","dates":["2019-09-26","2019-09-27","2019-09-28"]},{"id":10,"title":"九三〇 · 预知未来","start":"2019-09-29","end":"2019-09-30","dates":["2019-09-29","2019-09-30"]},{"id":11,"title":"暗部大战 · C文书","start":"2019-10-01","end":"2019-10-09","dates":["2019-10-01","2019-10-02","2019-10-03","2019-10-04","2019-10-05","2019-10-06","2019-10-07","2019-10-08","2019-10-09"]},{"id":12,"title":"天赋梦路 · 后方之水入侵","start":"2019-10-10","end":"2019-10-13","dates":["2019-10-10","2019-10-11","2019-10-12","2019-10-13"]},{"id":13,"title":"不列颠万圣夜 · 原石拯救 · 暗部脱逃","start":"2019-10-14","end":"2019-10-18","dates":["2019-10-14","2019-10-15","2019-10-16","2019-10-17","2019-10-18"]},{"id":14,"title":"第三次世界大战","start":"2019-10-19","end":"2019-10-30","dates":["2019-10-19","2019-10-20","2019-10-21","2019-10-22","2019-10-23","2019-10-24","2019-10-25","2019-10-26","2019-10-27","2019-10-28","2019-10-29","2019-10-30"]},{"id":15,"title":"新入生 · 探空仪要塞 · 夏威夷入侵 · 巴格吉城","start":"2019-10-31","end":"2019-11-14","dates":["2019-10-31","2019-11-01","2019-11-02","2019-11-03","2019-11-04","2019-11-05","2019-11-06","2019-11-07","2019-11-08","2019-11-09","2019-11-10","2019-11-11","2019-11-12","2019-11-13","2019-11-14"]},{"id":16,"title":"一端览祭 · 欧提努斯","start":"2019-11-15","end":"2019-11-20","dates":["2019-11-15","2019-11-16","2019-11-17","2019-11-18","2019-11-19","2019-11-20"]},{"id":17,"title":"SS · 人力资源 · 回生者","start":"2019-11-21","end":"2019-11-30","dates":["2019-11-21","2019-11-22","2019-11-23","2019-11-24","2019-11-25","2019-11-26","2019-11-27","2019-11-28","2019-11-29","2019-11-30"]},{"id":18,"title":"圣日耳曼 · 魔神僧正 · 理想放逐大事件","start":"2019-12-01","end":"2019-12-10","dates":["2019-12-01","2019-12-02","2019-12-03","2019-12-04","2019-12-05","2019-12-06","2019-12-07","2019-12-08","2019-12-09","2019-12-10"]}];
  const host = D.createElement('div'); host.id = ID;
  if (typeof getScriptId === 'function') host.setAttribute('script_id', getScriptId());
  const shadow = host.attachShadow({mode:'open'});
  const css = `
/* V7 independent art direction. The host contract and data adapter remain intact. */
:host{display:block;position:relative;flex:0 0 auto;width:100%;min-width:0;box-sizing:border-box;text-align:left;line-height:1.5;z-index:5;isolation:isolate}
*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}button{cursor:pointer}button:disabled{cursor:default;opacity:.5}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px} [hidden]{display:none!important}button{border:0}b,strong{font-weight:650}small{font-size:.85em}ruby rt{font-size:.48em;color:var(--dim)}
.shell{--font-scale:1;--npc-scale:1;--bg:#101923;--surface:#17232e;--raised:#1d2d3b;--fg:#edf3f7;--dim:#9aafbf;--accent:#85e1dd;--line:#2e4351;--muted:#0b141d;--glow:#85e1dd14;--warm:#ecd290;--radius:8px;--pad:20px;--gap:12px;--ease:cubic-bezier(.2,.75,.2,1);--motion:sw-scan;--duration:200ms;position:relative;min-width:0;container-type:inline-size;background:var(--bg);color:var(--fg);border:1px solid var(--line);font-family:var(--chosen-font,"Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif);font-size:calc(13px * var(--font-scale));line-height:1.55;color-scheme:dark}
.shell[data-theme=tokiwadai]{--bg:#f8f1e8;--surface:#fffaf3;--raised:#f4e7e0;--fg:#4a3438;--dim:#826765;--accent:#9c5264;--line:#ddc6b5;--muted:#f1e4d9;--glow:#9c526411;--warm:#9b6a34;--radius:5px;--motion:sw-paper;--duration:270ms;color-scheme:light;font-family:var(--chosen-font,"Noto Serif CJK SC","Songti SC",SimSun,Georgia,serif)}
.shell[data-theme=arcana]{--bg:#1d1928;--surface:#282132;--raised:#342a40;--fg:#f4ebdc;--dim:#c1adc2;--accent:#e1bd7f;--line:#6a573c;--muted:#1b1625;--glow:#e1bd7f15;--warm:#edc78b;--radius:10px;--motion:sw-sigil;--duration:320ms;font-family:var(--chosen-font,"Noto Serif CJK SC","Songti SC",SimSun,Georgia,serif)}
.shell[data-theme=dark]{--bg:#19191b;--surface:#242427;--raised:#30282b;--fg:#ece5e3;--dim:#ad9fa2;--accent:#ff9b95;--line:#51474a;--muted:#18181a;--glow:#cc53631a;--warm:#e6b38c;--radius:0px;--motion:sw-cut;--duration:140ms;font-family:var(--chosen-font,"Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif)}
.shell:not(.portal-shell){margin:3px 0 5px;border-radius:var(--radius);box-shadow:0 3px 12px #0002}
.portal-shell{height:100%;display:flex;flex-direction:column;overflow:hidden;border-radius:var(--radius);box-shadow:0 16px 52px #0007}
.portal-shell:before{content:'';height:3px;flex:none;background:var(--accent)}
.drawer{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative}.panel{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.top{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px var(--pad);border-bottom:1px solid var(--line);background:var(--surface)}
.brand{display:flex;align-items:center;gap:10px;min-width:0}.brand>div{min-width:0}.brand strong{display:block;letter-spacing:.13em;color:var(--accent);font:650 10px/1.4 ui-monospace,Consolas,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.brand small{display:block;font-size:calc(12px * var(--font-scale));margin-top:3px;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.logo{width:34px;height:34px;display:grid;place-items:center;flex:none;border:1px solid var(--line);color:var(--accent);background:var(--glow);font-size:21px;line-height:1;border-radius:var(--radius)}
.controls{display:flex;align-items:center;gap:6px;flex:none}.control,.icon-control{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:30px;border:1px solid var(--line);background:transparent;border-radius:var(--radius);padding:5px 9px;color:var(--dim);font-size:calc(11px * var(--font-scale));line-height:1.35;white-space:nowrap;transition:color .16s,border-color .16s,background .16s,transform .16s}.control:hover,.icon-control:hover,.control.active{border-color:var(--accent);color:var(--accent);background:var(--glow)}.control:active,.icon-control:active,.action:active{transform:translateY(1px)}.dot{width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 8px var(--glow)}
.tabs{display:flex;flex:none;align-items:stretch;background:var(--surface);padding:0 var(--pad);border-bottom:1px solid var(--line);gap:4px}.tab{position:relative;display:flex;justify-content:center;align-items:center;gap:6px;min-width:0;flex:1;padding:11px 2px 12px;background:transparent;color:var(--dim);font-size:calc(12px * var(--font-scale));white-space:nowrap;transition:color .16s,background .16s}.tab-symbol{font-size:15px;line-height:1}.tab.active{color:var(--accent);font-weight:650;background:var(--glow)}.tab:after{position:absolute;content:'';height:2px;left:12%;right:12%;bottom:0;background:var(--accent);transform:scaleX(0);transition:transform .18s var(--ease)}.tab.active:after{transform:scaleX(1)}.tab:hover{color:var(--fg)}
.body{min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) transparent;padding:var(--pad);container-type:inline-size}.body.page-enter>*{animation:var(--motion) var(--duration) var(--ease) both}.body.page-enter>*:nth-child(2){animation-delay:25ms}.body.page-enter>*:nth-child(3){animation-delay:45ms}
@keyframes sw-scan{from{opacity:.5;transform:translateX(5px)}to{opacity:1;transform:none}}@keyframes sw-paper{from{opacity:.45;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes sw-sigil{from{opacity:.4;transform:translateY(4px) scale(.985)}to{opacity:1;transform:none}}@keyframes sw-cut{from{opacity:.5;transform:translateX(-5px)}to{opacity:1;transform:none}}
.footer{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px var(--pad);font:500 9px/1.5 ui-monospace,Consolas,monospace;color:var(--dim);border-top:1px solid var(--line);background:var(--surface);letter-spacing:.06em;white-space:nowrap;overflow:hidden}.footer span:last-child{overflow:hidden;text-overflow:ellipsis}.history{flex:none;display:flex;gap:8px;padding:8px var(--pad);border-bottom:1px solid var(--line);background:var(--surface)}.history select{flex:1}.note{padding:9px 12px;background:var(--surface);color:var(--accent);font-size:12px;border:1px solid var(--line)}.drawer>.note:not(.historical){position:absolute;bottom:28px;left:10px;right:10px;z-index:10;box-shadow:0 4px 18px #0004;border-radius:var(--radius)}.empty{padding:14px 0;color:var(--dim);font-size:12px}.muted{color:var(--dim);font-size:calc(11px * var(--font-scale))}
.sheet{min-width:0;position:relative;border:1px solid var(--line);background:var(--surface);border-radius:var(--radius);padding:16px;overflow-wrap:anywhere}.section-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:13px;min-width:0}.heading{display:flex;align-items:baseline;gap:7px;min-width:0;flex-wrap:wrap;color:var(--fg);font-size:calc(14px * var(--font-scale));font-weight:700;line-height:1.4}.heading small,.eyebrow{color:var(--dim);font-size:calc(9px * var(--font-scale));letter-spacing:.10em;font-weight:500;line-height:1.5}.heading small{font-family:ui-monospace,Consolas,monospace;letter-spacing:.09em}.eyebrow{display:block}.portrait{display:grid;place-items:center;position:relative;overflow:hidden;flex:none;background:var(--raised);border:1px solid var(--line);color:var(--accent);border-radius:var(--radius);width:44px;height:44px;isolation:isolate}.portrait-initial{font-size:1.25em}.portrait img{display:block;transition:filter .18s;z-index:1}.portrait-button{display:inline-grid;place-items:center;padding:0;border:0;background:none;border-radius:var(--radius)}.portrait-button:hover .portrait img{filter:brightness(1.09)}
/* Profile: identity and ability are distinct, with an action sheet beneath. */
.profile-layout{display:grid;grid-template-columns:1fr;gap:var(--gap);margin-bottom:var(--gap)}.identity-card{display:flex;align-items:center;gap:16px;min-height:106px;padding:16px 19px;overflow:hidden}.identity-copy{min-width:0;flex:1;z-index:1}.identity-card .portrait-button{z-index:1;flex:none}.hero-portrait{width:calc(90px * var(--player-scale,1));height:calc(90px * var(--player-scale,1));border-radius:var(--radius);font-size:28px}.hero-name{font-size:calc(26px * var(--font-scale));line-height:1.2;font-weight:650;letter-spacing:-.03em;margin:4px 0 7px;color:var(--fg)}.hero-identity{font-size:calc(12px * var(--font-scale));color:var(--dim);line-height:1.5}.identity-ornament{position:absolute;right:20px;top:50%;transform:translateY(-50%);font-size:118px;line-height:1;color:var(--accent);opacity:.075;pointer-events:none;user-select:none}.ability-card .section-head{margin-bottom:14px}.ability-type{font-size:10px;color:var(--accent);padding:3px 8px;background:var(--glow);border:1px solid var(--line);border-radius:var(--radius)}.ability-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:start}.ability-grid>div{min-width:0}.ability-value,.level{font-size:calc(22px * var(--font-scale));font-weight:650;line-height:1.35;margin:5px 0 0;overflow-wrap:anywhere}.level{color:var(--accent);font-variant-numeric:tabular-nums;letter-spacing:-.025em}.ability-rank{border-left:1px solid var(--line);padding-left:16px}.ability-progress{margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}.meterlabel{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:calc(11px * var(--font-scale));color:var(--dim);line-height:1.4;font-variant-numeric:tabular-nums;margin-bottom:7px}.meterlabel span:last-child{color:var(--fg)}.meter{height:6px;border-radius:2px;background:var(--muted);border:1px solid var(--line);overflow:hidden}.fill{height:100%;background:var(--accent);border-radius:1px}.action-sheet{padding-bottom:5px}.action-sheet .section-head{margin-bottom:4px}.action-list{display:grid;gap:0}.action{display:grid;grid-template-columns:26px minmax(0,1fr) 18px;align-items:center;gap:11px;width:100%;text-align:left;padding:12px 0;min-height:49px;background:none;color:var(--fg);border-bottom:1px solid var(--line);line-height:1.6;transition:background .16s,transform .16s,color .16s}.action:last-child{border-bottom:0}.num{display:grid;place-items:center;font:600 11px/1.1 ui-monospace,Consolas,monospace;color:var(--accent);height:24px;border:1px solid var(--line);border-radius:var(--radius);background:var(--glow)}.arrow{justify-self:end;color:var(--accent);transition:transform .17s}.action:hover:not(:disabled){color:var(--accent)}.action:hover:not(:disabled) .arrow{transform:translate(2px,-2px)}.actiontext{overflow-wrap:anywhere;min-width:0}
/* Environment: panoramic location and weather strip, paired reading panels. */
.scene-summary{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;margin-bottom:var(--gap);padding:18px;overflow:hidden}.location-block{position:relative;min-width:0;isolation:isolate}.place{font-size:calc(24px * var(--font-scale));font-weight:650;line-height:1.3;letter-spacing:-.02em;margin:6px 0;overflow-wrap:anywhere}.trail{font-size:calc(11px * var(--font-scale));color:var(--dim);line-height:1.5;overflow-wrap:anywhere}.location-art{position:absolute;z-index:-1;right:3%;bottom:-22px;width:100px;height:100px;display:flex;align-items:end;gap:5px;opacity:.12;pointer-events:none}.location-art i{width:25px;height:56px;border:1px solid var(--accent);background:repeating-linear-gradient(0deg,transparent 0 8px,var(--accent) 9px 10px);transform:skewY(-10deg)}.location-art i:nth-child(2){height:84px}.location-art i:nth-child(3){height:38px}.weather-block{display:flex;align-items:center;gap:10px;padding-left:18px;border-left:1px solid var(--line);min-width:0}.weather-icon{font:400 30px/1 Georgia,serif;color:var(--accent)}.weather-temperature{font-size:calc(28px * var(--font-scale));font-weight:650;line-height:1.25;letter-spacing:-.04em;font-variant-numeric:tabular-nums;white-space:nowrap}.weather-condition{font-size:calc(12px * var(--font-scale));margin-top:2px;text-align:right}.scene-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:var(--gap);align-items:start}.scene-grid .section-head{padding-bottom:10px;border-bottom:1px solid var(--line);margin-bottom:1px}.sensor-list{display:grid}.sensor-line{display:flex;align-items:baseline;gap:10px;padding:11px 0;line-height:1.75;border-bottom:1px solid var(--line)}.sensor-line:last-child,.person:last-child{border-bottom:0;padding-bottom:0}.sensor-no{font:500 10px/1.5 ui-monospace,monospace;color:var(--accent);flex:none}.sensor-line>span:last-child{min-width:0;overflow-wrap:anywhere}.person{display:flex;align-items:flex-start;gap:9px;padding:10px 0;border-bottom:1px solid var(--line)}.person>span{min-width:0}.person b{display:block;font-size:calc(13px * var(--font-scale));line-height:1.45}.person small{display:block;color:var(--dim);font-size:calc(12px * var(--font-scale));line-height:1.6;margin-top:4px}.observation-mark{flex:none;width:6px;height:6px;transform:rotate(45deg);background:var(--accent);margin-top:7px}
/* Relationship gallery: compact square portraits, name-led, expandable or reversible. */
.relhead{display:flex;align-items:center;gap:12px;margin-bottom:14px}.search-wrap{min-width:0;flex:1;display:flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:0 10px;color:var(--dim)}.search-wrap>span{font-size:22px;line-height:1}.search{min-width:0;flex:1;border:0!important;background:none!important;padding:9px 0!important;outline-offset:0}.relation-count{font-variant-numeric:tabular-nums;color:var(--accent);font-weight:650;white-space:nowrap}.relation-count small{font-weight:400;color:var(--dim)}
.relations{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:11px;align-items:start}.relation-card{position:relative;min-width:0;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);perspective:900px;transition:border-color .2s,box-shadow .2s;overflow:visible}.relation-card:hover,.relation-card.is-open{border-color:var(--accent)}.relation-inner{min-width:0}.relation-front{min-width:0}.relation-toggle{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-width:0;width:100%;min-height:123px;padding:14px 8px 13px;background:none;color:var(--fg);text-align:center;line-height:1.35;border-radius:var(--radius)}.npc-portrait{width:min(calc(62px * var(--npc-scale)),94px);height:min(calc(62px * var(--npc-scale)),94px);font-size:24px}.relname{font-size:calc(13px * var(--font-scale));font-weight:650;max-width:100%;overflow-wrap:anywhere}.relation-indicator{position:absolute;right:7px;top:6px;font-size:14px;color:var(--dim);line-height:1;transition:transform .2s}.relation-card:hover .relation-indicator,.relation-card.is-open .relation-indicator{color:var(--accent)}.expand-card.is-open .relation-indicator{transform:rotate(180deg)}.relation-details{min-width:0}.relation-detail-inner{min-width:0;display:grid;align-content:start;gap:9px;padding:11px;overflow-wrap:anywhere}.relation-detail-head{display:flex;align-items:center;justify-content:space-between;gap:6px;color:var(--accent);font-size:calc(12px * var(--font-scale));min-width:0}.relation-detail-head b{min-width:0}.icon-control{padding:2px 7px;min-height:25px;font-size:14px}.tags{display:flex;flex-wrap:wrap;gap:4px}.tag{font-size:calc(10px * var(--font-scale));line-height:1.35;padding:3px 6px;border:1px solid var(--line);background:var(--glow);color:var(--accent);border-radius:var(--radius);max-width:100%;overflow-wrap:anywhere}.relation-meta{padding-top:8px;border-top:1px solid var(--line);font-size:calc(10px * var(--font-scale));color:var(--dim)}.relation-meta span,.relation-meta b{display:block}.relation-meta b{color:var(--fg);font-size:calc(11px * var(--font-scale));margin-top:3px;font-weight:500}.relation-edit{justify-self:start;min-height:26px;padding:4px 8px}
.expand-card .relation-details{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows 260ms var(--ease),opacity 200ms}.expand-card .relation-detail-inner{min-height:0;overflow:hidden;padding-block:0}.expand-card .relation-detail-head{border-top:1px solid var(--line);padding-top:8px}.expand-card.is-open .relation-details{grid-template-rows:1fr;opacity:1}.expand-card.is-open .relation-detail-inner{padding-bottom:11px}.expand-card .relation-detail-head>b{display:none}
.flip-card .relation-inner{display:grid;transform-style:preserve-3d;transition:transform 450ms var(--ease);border-radius:inherit}.flip-card .relation-front,.flip-card .relation-details{grid-area:1/1;backface-visibility:hidden;min-width:0;border-radius:inherit}.flip-card .relation-front{display:grid;align-items:stretch;background:var(--surface)}.flip-card .relation-toggle{height:100%;min-height:154px}.flip-card .relation-details{transform:rotateY(180deg);background:var(--raised);overflow:hidden}.flip-card .relation-detail-inner{max-height:210px;overflow:auto;scrollbar-width:thin}.flip-card.is-open .relation-inner{transform:rotateY(180deg)}
/* Canon: one composed timeline card; no separate title tile. */
.chronology{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,.65fr);gap:12px;align-items:center;margin-bottom:var(--gap);padding:17px 18px}.chronology>div{min-width:0}.chronology>div+div{border-left:1px solid var(--line);padding-left:14px}.chronology .eyebrow{margin-bottom:4px}.canon-date b{display:block;font:600 calc(17px * var(--font-scale))/1.4 ui-monospace,Consolas,monospace;color:var(--fg);overflow-wrap:anywhere}.canon-date small{display:block;font-size:calc(11px * var(--font-scale));color:var(--dim);margin-top:2px}.canon-time strong,.canon-day strong{font:600 calc(29px * var(--font-scale))/1.15 ui-monospace,Consolas,monospace;letter-spacing:-.045em;color:var(--accent);overflow-wrap:anywhere}.canon-events .section-head{padding-bottom:12px;border-bottom:1px solid var(--line);margin-bottom:4px}.canon-events .heading small{display:block}.event-list{position:relative}.event-row{position:relative;display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:6px 11px;padding:11px 6px;min-height:52px;border-bottom:1px solid var(--line)}.event-row:last-child{border-bottom:0}.event-index{font:600 12px/1.4 ui-monospace,Consolas,monospace;color:var(--dim);text-align:center}.event-main{min-width:0}.event-main b{display:block;font-size:calc(13px * var(--font-scale));line-height:1.45;overflow-wrap:anywhere}.event-main small{display:block;margin-top:3px;color:var(--dim);font:400 10px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.02em}.event-state{color:var(--dim);font-size:calc(10px * var(--font-scale));white-space:nowrap}.event-row.active{background:var(--glow);border-left:2px solid var(--accent);border-radius:0 var(--radius) var(--radius) 0;padding:12px 7px}.event-row.active .event-index,.event-row.active .event-state{color:var(--accent)}.event-row.active .event-title{font-size:calc(14px * var(--font-scale));color:var(--fg)}.event-progress{grid-column:2/-1;min-width:0;margin-top:4px}.event-progress .meterlabel{font-size:10px;margin-bottom:5px}.event-progress .meter{height:5px}.event-row.future{opacity:.68}
/* Settings, unified control language. */
.settings-stack{display:grid;gap:var(--gap)}.settings-stack .sheet{padding:15px}.theme-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.theme-option{position:relative;min-width:0;display:flex;flex-direction:column;gap:7px;align-items:stretch;text-align:left;padding:6px;background:var(--muted);border:1px solid var(--line);border-radius:var(--radius);color:var(--fg);transition:border-color .18s,background .18s}.theme-option.picked{border-color:var(--accent);background:var(--glow)}.theme-option:hover{border-color:var(--accent)}.theme-option-label{min-width:0;padding:0 2px 2px;display:block}.theme-option-label b{display:block;font-size:calc(12px * var(--font-scale));line-height:1.35}.theme-option-label small{display:block;color:var(--dim);font:400 8px/1.45 ui-monospace,monospace;overflow-wrap:anywhere}.check{position:absolute;right:8px;top:8px;font-size:11px;color:white;text-shadow:0 1px 4px #000}.theme-art{position:relative;display:grid;place-items:center;overflow:hidden;height:50px;isolation:isolate}.theme-art>span{font:400 28px/1 Georgia,serif;z-index:1}.theme-art i,.theme-art em{position:absolute;display:block;pointer-events:none}.theme-art[data-art=academy]{background:linear-gradient(135deg,#163040,#0d1b2a);color:#92e8de}.theme-art[data-art=academy] i{inset:6px;border:1px solid #5ac8ce55;background:repeating-linear-gradient(0deg,transparent 0 8px,#5ac8ce23 9px 10px)}.theme-art[data-art=tokiwadai]{background:#f6e7d9;color:#9b5364}.theme-art[data-art=tokiwadai] i{inset:4px;border:3px double #c29878}.theme-art[data-art=arcana]{background:radial-gradient(circle,#604657,#1d1928);color:#e1bd7f}.theme-art[data-art=arcana] i{width:42px;height:42px;border:3px double #c4a16d;border-radius:50%}.theme-art[data-art=dark]{background:linear-gradient(120deg,#a43e49 0 25%,#242427 25%);color:#ffd8d1}.theme-art[data-art=dark] i{inset:auto 0 0;height:4px;background:repeating-linear-gradient(120deg,#e05b62 0 5px,#402428 5px 10px)}
input,select{min-width:0;width:100%;border:1px solid var(--line);background:var(--muted);border-radius:var(--radius);padding:8px 9px;font-size:calc(12px * var(--font-scale));color:var(--fg)}.setting-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}.setting-fields label,.avatar-edit-fields label{display:grid;gap:6px;font-size:calc(11px * var(--font-scale));color:var(--dim);min-width:0}.font-sample{margin-top:12px;padding:11px 12px;border-left:2px solid var(--accent);background:var(--muted);font-size:calc(17px * var(--font-scale));line-height:1.4}.font-sample small{display:block;color:var(--dim);font-size:calc(10px * var(--font-scale));margin-top:4px}.portrait-manager{display:grid;grid-template-columns:78px minmax(0,1fr);align-items:center;gap:13px}.avatar-preview{display:grid;place-items:center;padding:3px;border:1px solid var(--line);border-radius:var(--radius);background:var(--muted)}.settings-portrait{width:68px;height:68px;font-size:22px}.avatar-buttons{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.file-button{position:relative;overflow:hidden;cursor:pointer}.file-button input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.file-button:focus-within{outline:2px solid var(--accent)}.size-line{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid var(--line);margin-top:14px;padding-top:12px}.size-line b{font-size:calc(12px * var(--font-scale))}.size-line small,.maintenance-row small{display:block;color:var(--dim);font-size:calc(10px * var(--font-scale));margin-top:3px}.size-line strong{color:var(--accent);font:650 16px/1 ui-monospace,Consolas,monospace}.size-options{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:10px;border:1px solid var(--line);background:var(--muted);padding:4px;border-radius:var(--radius)}.size-options button{min-width:0;padding:8px 2px;background:none;color:var(--dim);font-size:calc(11px * var(--font-scale));border:1px solid transparent;border-radius:var(--radius)}.size-options button.active{border-color:var(--accent);color:var(--accent);background:var(--glow);font-weight:650}.version-panel{padding:10px 0 12px;border-bottom:1px solid var(--line)}.version-values{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.version-values>div{min-width:0;padding:9px;border:1px solid var(--line);background:var(--muted);border-radius:var(--radius)}.version-values small{display:block;color:var(--dim);font-size:calc(10px * var(--font-scale));margin-bottom:4px}.version-values strong{display:block;color:var(--accent);font:650 15px/1.4 ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.version-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}.version-actions button{flex:1;min-width:85px}.version-actions button:disabled{opacity:.5;cursor:not-allowed}.version-note{margin-top:8px;color:var(--dim);font-size:calc(11px * var(--font-scale));line-height:1.5;overflow-wrap:anywhere}.maintenance>.heading{margin-bottom:6px}.maintenance-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}.maintenance-row:last-child{border-bottom:0;padding-bottom:0}.maintenance-row b{font-size:calc(12px * var(--font-scale))}
/* Dock remains a compact single line and independent of the floating panel. */
.dock{display:grid;grid-template-columns:auto minmax(70px,auto) minmax(0,1fr) minmax(70px,auto) auto;align-items:center;gap:9px;min-height:45px;width:100%;padding:5px 9px;background:var(--surface);color:var(--fg);border-radius:var(--radius);text-align:left;line-height:1.2}.dock:hover{background:var(--raised)}.dock .portrait{width:28px;height:28px;font-size:12px}.dock-time,.dock-place,.dock-rank{min-width:0}.dock-time b,.dock-rank b{display:block;font:650 13px/1.2 ui-monospace,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--accent)}.dock-place b{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dock small{display:block;font-size:9px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}.dock-end{display:flex;gap:5px;align-items:center;justify-content:end;color:var(--dim);font-size:10px}.caret{font-size:16px;line-height:1}.mini-meter{display:block;height:3px;background:var(--muted);margin-top:4px;border-radius:2px;overflow:hidden}.mini-meter i{display:block;background:var(--accent);height:100%}
/* 01 — Academy: technical precision, thin cyan rules, restrained instrument graphics. */
.portal-shell[data-theme=academy]{background:radial-gradient(ellipse at 95% 0%,#1c465329,transparent 45%),var(--bg)}[data-theme=academy] .logo{border-radius:3px;clip-path:polygon(12% 0,100% 0,100% 88%,88% 100%,0 100%,0 12%)}[data-theme=academy] .sheet{border-radius:5px;background:linear-gradient(145deg,#192934,#15212b)}[data-theme=academy] .identity-card{border-left:3px solid var(--accent);background:linear-gradient(105deg,#203946,#17232e 60%)}[data-theme=academy] .identity-ornament{font-size:128px;right:10px}[data-theme=academy] .hero-portrait{border-radius:3px;outline:1px solid #85e1dd50;outline-offset:3px}[data-theme=academy] .fill{background:repeating-linear-gradient(90deg,#85e1dd 0 7px,#26515a 7px 9px)}[data-theme=academy] .relation-card{border-radius:4px}[data-theme=academy] .npc-portrait{border-radius:3px}[data-theme=academy] .relation-toggle{position:relative}[data-theme=academy] .relation-toggle:before{content:'';position:absolute;left:5px;bottom:5px;width:9px;height:9px;border-left:1px solid var(--accent);border-bottom:1px solid var(--accent);opacity:.5}[data-theme=academy] .chronology{border-left:3px solid var(--accent)}[data-theme=academy] .event-index{font-size:11px}
/* 02 — Tokiwadai: a school almanac, ruled stationery and portrait cameos. */
.portal-shell[data-theme=tokiwadai]{background:linear-gradient(90deg,#e1cbb710,transparent 20%,transparent 80%,#e1cbb710),var(--bg);box-shadow:0 16px 52px #55362e38}[data-theme=tokiwadai] .top{border-bottom:3px double #c4a17f;background:#fffaf3}[data-theme=tokiwadai] .brand strong{font-family:Georgia,serif;letter-spacing:.16em;color:#986274}[data-theme=tokiwadai] .logo{border:3px double #bd9678;border-radius:50%;background:#f8e9e0}[data-theme=tokiwadai] .tabs{background:#f2e5d8;gap:3px;padding-top:5px}[data-theme=tokiwadai] .tab{border-radius:6px 6px 0 0;padding-top:9px}[data-theme=tokiwadai] .tab.active{color:#fff9f3;background:#98536a}[data-theme=tokiwadai] .tab.active:after{display:none}[data-theme=tokiwadai] .sheet{background:#fffaf3;box-shadow:1px 2px 0 #c5a68a29}[data-theme=tokiwadai] .identity-card{border:3px double #c9a584;background:linear-gradient(110deg,#fffaf3,#f6e5df);flex-direction:row-reverse;text-align:left;padding:15px 20px}[data-theme=tokiwadai] .hero-portrait{border:3px double #b89071;border-radius:46% 46% 4px 4px}[data-theme=tokiwadai] .hero-name{font-weight:600;letter-spacing:.035em}[data-theme=tokiwadai] .identity-ornament{right:auto;left:8px;font-size:104px;opacity:.06}[data-theme=tokiwadai] .section-head{padding-bottom:8px;border-bottom:3px double #dec4ac}[data-theme=tokiwadai] .heading{color:#985568}[data-theme=tokiwadai] .heading small{font-family:Georgia,serif;font-style:italic}[data-theme=tokiwadai] .ability-rank{border-left:3px double #dec4ac}[data-theme=tokiwadai] .ability-progress{border-top:1px solid #dec4ac}[data-theme=tokiwadai] .level{font-family:Georgia,"Noto Serif CJK SC",serif;font-weight:400}[data-theme=tokiwadai] .meter{border:0;height:5px;background:#edddd0}[data-theme=tokiwadai] .fill{background:#af7082}[data-theme=tokiwadai] .num{font:italic 14px/1 Georgia,serif;border:0;background:none}[data-theme=tokiwadai] .scene-summary{grid-template-columns:minmax(0,1fr) auto;border:3px double #d1ad8b;background:linear-gradient(100deg,#fffaf3,#f6e9df)}[data-theme=tokiwadai] .location-art i{transform:none;border-radius:45% 45% 0 0}[data-theme=tokiwadai] .weather-block{border-left:3px double #dec4ac}[data-theme=tokiwadai] .weather-temperature{font-family:Georgia,serif;font-weight:400}[data-theme=tokiwadai] .sensor-no{font:italic 12px/1.5 Georgia,serif}[data-theme=tokiwadai] .observation-mark{border-radius:50%;transform:none;box-shadow:0 0 0 3px #f0dce0}[data-theme=tokiwadai] .relation-card{box-shadow:2px 3px 0 #c9a58428;border:1px solid #d4b99e}[data-theme=tokiwadai] .relation-toggle{background:linear-gradient(180deg,#fffcf7,#fff4e9)}[data-theme=tokiwadai] .npc-portrait{border:3px double #c9a584;border-radius:46% 46% 4px 4px}[data-theme=tokiwadai] .relname{font-weight:600;letter-spacing:.035em}[data-theme=tokiwadai] .relation-detail-head{border-top:3px double #dec4ac}[data-theme=tokiwadai] .chronology{border:3px double #c9a584}[data-theme=tokiwadai] .chronology>div+div{border-left:3px double #dec4ac}[data-theme=tokiwadai] .chronology strong,[data-theme=tokiwadai] .canon-date b{font-family:Georgia,serif;font-weight:400}[data-theme=tokiwadai] .event-index{font:italic 16px/1.3 Georgia,serif}[data-theme=tokiwadai] .event-row.active{background:#f0dce0;border-left-color:#b46f82}[data-theme=tokiwadai] .size-options button.active{color:#fff9f3;background:#98536a}
/* 03 — Arcana: dark vellum, engraved brass and the circular seal. */
.portal-shell[data-theme=arcana]{border:3px double #aa8957;border-radius:12px 12px 7px 7px;background:radial-gradient(ellipse at 50% 0%,#77527a25,transparent 62%),#1d1928}[data-theme=arcana] .portal-shell:before{background:linear-gradient(90deg,transparent,var(--accent),transparent)}[data-theme=arcana] .top{background:#241b30;border-bottom:3px double #8f754e}[data-theme=arcana] .logo{border-radius:50%;border:3px double #b69862;background:#38283e}[data-theme=arcana] .brand strong{font-family:Georgia,serif;letter-spacing:.19em}[data-theme=arcana] .tabs{background:#21192b;padding-top:5px}[data-theme=arcana] .tab{border:1px solid transparent;border-radius:17px 17px 3px 3px;padding-top:9px}[data-theme=arcana] .tab.active{border-color:#94764e;border-bottom:0;background:radial-gradient(ellipse at center,#76543855,#2e2439)}[data-theme=arcana] .tab:after{height:1px}[data-theme=arcana] .sheet{border:3px double #806747;background:radial-gradient(ellipse at 80% 0%,#76507820,transparent 60%),#282132}[data-theme=arcana] .identity-card{padding:17px 21px;background:radial-gradient(circle at 18% 50%,#9f7c5731,transparent 40%),#2b2236}[data-theme=arcana] .hero-portrait{border-radius:50%;border:3px double #d2b077;outline:1px solid #d2b07766;outline-offset:5px}[data-theme=arcana] .identity-ornament{font-size:126px;right:12px;border:1px solid var(--accent);border-radius:50%;opacity:.11}[data-theme=arcana] .section-head{border-bottom:3px double #806747;padding-bottom:9px}[data-theme=arcana] .heading{color:var(--accent)}[data-theme=arcana] .heading small{font-family:Georgia,serif;letter-spacing:.14em}[data-theme=arcana] .ability-rank{border-left:3px double #806747}[data-theme=arcana] .level,[data-theme=arcana] .ability-value{font-family:var(--chosen-font,Georgia,"Noto Serif CJK SC",serif);font-weight:400}[data-theme=arcana] .ability-type{border-radius:20px;border-color:#94764e}[data-theme=arcana] .num{border-radius:50%;border:3px double #806747;font-family:Georgia,serif}[data-theme=arcana] .meter{border-radius:7px}[data-theme=arcana] .fill{background:linear-gradient(90deg,#9f7a46,#e1bd7f);border-radius:5px}[data-theme=arcana] .scene-summary{background:radial-gradient(ellipse at 75% 40%,#6a486c3c,transparent 60%),#282132}[data-theme=arcana] .location-art{width:100px;height:100px;border:3px double var(--accent);border-radius:50%;display:grid;place-items:center;bottom:-26px}[data-theme=arcana] .location-art i{position:absolute;width:54px;height:54px;transform:rotate(45deg);background:none}[data-theme=arcana] .weather-icon{border:3px double #9e8057;border-radius:50%;padding:7px;font-size:25px}[data-theme=arcana] .weather-temperature{font-family:Georgia,serif;font-weight:400}[data-theme=arcana] .observation-mark{border:1px solid var(--accent);background:transparent}[data-theme=arcana] .relation-card{border:3px double #806747;border-radius:10px}[data-theme=arcana] .relation-front{background:radial-gradient(circle at 50% 40%,#6b4b6b44,transparent 55%),#282132}[data-theme=arcana] .npc-portrait{border-radius:50%;border:3px double #c5a46a;outline:1px solid #c5a46a55;outline-offset:3px}[data-theme=arcana] .relation-inner{transition-duration:500ms}[data-theme=arcana] .chronology>div+div{border-left:3px double #806747}[data-theme=arcana] .chronology strong,[data-theme=arcana] .canon-date b{font-family:Georgia,serif;font-weight:400}[data-theme=arcana] .event-index{font-family:Georgia,serif}[data-theme=arcana] .event-row.active{border-left:3px double var(--accent)}[data-theme=arcana] .settings-portrait{border-radius:50%;border:3px double #b69862}
/* 04 — Dark Side: classified files, a red index and compact hard-edged records. */
.portal-shell[data-theme=dark]:before{height:5px;background:repeating-linear-gradient(120deg,#c64c55 0 9px,#47292e 9px 15px)}[data-theme=dark] .top{background:#1b1b1d}[data-theme=dark] .logo{background:#a73d47;color:#fff4f0;border:0;transform:skewX(-7deg)}[data-theme=dark] .brand strong{font-style:italic;letter-spacing:.17em}[data-theme=dark] .tabs{gap:1px;background:#1d1d1f}[data-theme=dark] .tab{border-left:1px solid var(--line)}[data-theme=dark] .tab.active{background:#a43d47;color:#fff4ef;clip-path:polygon(0 0,100% 0,100% 82%,91% 100%,0 100%)}[data-theme=dark] .tab.active:after{display:none}[data-theme=dark] .sheet{border-left:3px solid #ac4a54;background:#242427}[data-theme=dark] .identity-card{flex-direction:row-reverse;background:linear-gradient(112deg,#36262b 0 32%,#242427 32%);padding:13px 18px}[data-theme=dark] .hero-portrait{border:2px solid #aa555b}[data-theme=dark] .hero-name{font-style:italic}[data-theme=dark] .identity-ornament{display:none}[data-theme=dark] .section-head{border-bottom:1px dashed #68545a;padding-bottom:8px}[data-theme=dark] .heading{font-style:italic;color:#ffaaa4}[data-theme=dark] .ability-rank{border-left:1px dashed #68545a}[data-theme=dark] .level{font-family:ui-monospace,Consolas,monospace;font-style:italic}[data-theme=dark] .ability-type{border-color:#91515b;background:#452c32}[data-theme=dark] .fill{background:linear-gradient(90deg,#a83d4b,#f78b88)}[data-theme=dark] .num{background:#492d33;border:0;transform:skewX(-6deg)}[data-theme=dark] .scene-summary{border-left:4px solid #c34e58}[data-theme=dark] .location-art{background:repeating-linear-gradient(105deg,#d14850 0 5px,transparent 5px 10px);height:110%;right:0;width:65px;opacity:.12}[data-theme=dark] .location-art i{display:none}[data-theme=dark] .weather-block{border-left:1px dashed #68545a}[data-theme=dark] .weather-temperature{font-family:ui-monospace,Consolas,monospace;font-style:italic}[data-theme=dark] .observation-mark{width:10px;height:3px;transform:none;margin-top:9px}[data-theme=dark] .relation-card{border-left:3px solid #a54d57}[data-theme=dark] .relation-front{background:linear-gradient(145deg,#35272b,#242427 60%)}[data-theme=dark] .npc-portrait{border:1px solid #a54d57}[data-theme=dark] .relation-inner{transition-duration:260ms}[data-theme=dark] .chronology>div+div{border-left:1px dashed #68545a}[data-theme=dark] .chronology strong{font-style:italic}[data-theme=dark] .event-row{border-bottom-style:dashed}[data-theme=dark] .event-row.active{border-left:3px solid #cf5963;background:#44292e}[data-theme=dark] .size-options button.active{background:#65323b;color:#ffe2df}
/* Responsive behavior scoped to the actual panel width. */
@container(max-width:570px){.shell{--pad:13px;--gap:10px}.body{padding:13px}.top{padding:9px 12px}.tabs{padding-inline:8px}.tab{font-size:calc(11px * var(--font-scale));gap:3px}.tab-symbol{font-size:13px}.scene-grid{grid-template-columns:1fr}.sheet{padding:13px}.identity-card{padding:13px 16px;min-height:96px}.hero-portrait{width:calc(72px * var(--player-scale,1));height:calc(72px * var(--player-scale,1))}.hero-name{font-size:calc(23px * var(--font-scale))}.relations{grid-template-columns:repeat(auto-fit,minmax(min(138px,100%),1fr));gap:9px}.scene-summary{padding:14px}.place{font-size:calc(21px * var(--font-scale))}.weather-temperature{font-size:calc(24px * var(--font-scale))}.chronology{padding:13px;gap:9px}.chronology>div+div{padding-left:9px}.canon-date b{font-size:calc(14px * var(--font-scale))}.canon-time strong,.canon-day strong{font-size:calc(24px * var(--font-scale))}.dock{gap:6px}.dock-end .dock-label{display:none}}
@container(max-width:370px){.body{padding:9px}.top{padding:8px 9px;gap:5px}.brand{gap:6px}.brand strong{font-size:8px;letter-spacing:.05em}.brand small{font-size:10px}.logo{width:27px;height:27px;font-size:17px}.controls{gap:4px}.control{font-size:10px;padding:5px 6px}.tab-symbol{display:none}.tab{padding:10px 1px;font-size:11px}.sheet{padding:11px}.heading{gap:5px}.heading small{font-size:8px}.hero-portrait{width:calc(66px * var(--player-scale,1));height:calc(66px * var(--player-scale,1))}.identity-card{gap:12px}.ability-grid{gap:9px}.ability-rank{padding-left:9px}.ability-value,.level{font-size:calc(18px * var(--font-scale))}.scene-summary{gap:8px;padding:11px}.weather-block{gap:5px;padding-left:9px}.weather-icon{font-size:23px}.weather-temperature{font-size:21px}.place{font-size:17px}.relations{grid-template-columns:repeat(auto-fit,minmax(min(125px,100%),1fr))}.relation-toggle{min-height:113px}.theme-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.size-options{grid-template-columns:repeat(3,minmax(0,1fr))}.chronology{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,.6fr);gap:6px}.chronology>div+div{padding-left:6px}.canon-date b{font-size:12px}.canon-time strong,.canon-day strong{font-size:20px}.chronology .eyebrow{font-size:8px;letter-spacing:0}.event-row{grid-template-columns:23px minmax(0,1fr) auto;gap:6px}.event-state{font-size:9px}.dock{grid-template-columns:auto minmax(55px,auto) minmax(0,1fr) auto auto;gap:4px;padding-inline:5px}.dock .portrait{width:23px;height:23px}.dock-time b,.dock-rank b{font-size:11px}.dock-place b{font-size:10px}.dock small{font-size:8px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
/* Final composition pass — use available width, avoid oversized stacked cards. */
@container(min-width:570px){
 .profile-layout{grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr);align-items:stretch;gap:12px}
 .profile-layout .identity-card{padding:16px 14px;gap:12px;min-height:168px}
 .profile-layout .hero-portrait{width:calc(78px * var(--player-scale,1));height:calc(78px * var(--player-scale,1))}
 .profile-layout .hero-name{font-size:calc(23px * var(--font-scale));line-height:1.28}
 .profile-layout .identity-ornament{right:4px;font-size:100px}
 .profile-layout .ability-card{padding:14px}
 .profile-layout .ability-grid{gap:10px;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr)}
 .profile-layout .ability-rank{padding-left:10px}
 .profile-layout .ability-value,.profile-layout .level{font-size:calc(19px * var(--font-scale));line-height:1.35}
 .profile-layout .ability-progress{margin-top:12px;padding-top:9px}
 .profile-layout .ability-card .section-head{margin-bottom:10px}
 [data-theme=arcana] .profile-layout .identity-card{flex-direction:column;justify-content:center;gap:8px;text-align:center;padding:12px}
 [data-theme=arcana] .profile-layout .identity-copy{flex:none}
 [data-theme=arcana] .profile-layout .hero-portrait{width:calc(65px * var(--player-scale,1));height:calc(65px * var(--player-scale,1))}
 [data-theme=arcana] .profile-layout .hero-name{font-size:calc(21px * var(--font-scale));margin:3px 0}
 [data-theme=arcana] .profile-layout .identity-ornament{font-size:130px;right:calc(50% - 65px);opacity:.065}
 [data-theme=tokiwadai] .profile-layout{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}
 [data-theme=tokiwadai] .scene-grid{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}
 [data-theme=arcana] .scene-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}
 [data-theme=dark] .profile-layout{grid-template-columns:minmax(0,.76fr) minmax(0,1.24fr)}
 [data-theme=dark] .profile-layout .identity-card{gap:8px}
 [data-theme=dark] .profile-layout .hero-portrait{width:calc(68px * var(--player-scale,1));height:calc(68px * var(--player-scale,1))}
 .settings-stack{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
 .settings-stack>.sheet:first-child,.settings-stack>.sheet:nth-child(3),.settings-stack>.maintenance{grid-column:1/-1}
 .settings-stack>.sheet:nth-child(2){grid-column:1/-1}
 .settings-stack .setting-fields{grid-template-columns:1fr 1fr}
}
.npc-portrait{width:min(calc(76px * var(--npc-scale)),114px);height:min(calc(76px * var(--npc-scale)),114px)}
.relation-toggle{padding-top:15px;min-height:132px;gap:9px}.flip-card .relation-toggle{min-height:149px}
[data-theme=academy] .relation-card:hover{box-shadow:inset 0 0 20px #85e1dd0b}
[data-theme=tokiwadai] .relation-card:hover{box-shadow:2px 3px 0 #c9a58455}
[data-theme=arcana] .relation-card:hover{box-shadow:0 0 12px #e1bd7f1a}
[data-theme=dark] .relation-card:hover{box-shadow:inset 3px 0 #a54d57}
.chronology{padding-block:12px}.canon-events{padding-bottom:7px}.event-row{padding-block:8px;min-height:45px}.event-row.active{padding-block:9px}.event-row.future{opacity:.82}.event-row.future .event-state{color:var(--dim)}
.action-sheet .action{min-height:45px;padding-block:9px}
/* Correct miniature theme seal and keep enough room for very narrow galleries. */
.portal-shell[data-theme=arcana]:before{background:linear-gradient(90deg,transparent,var(--accent),transparent)}
@container(max-width:370px){.relation-toggle{min-height:119px;padding:11px 5px}.npc-portrait{width:min(calc(66px * var(--npc-scale)),99px);height:min(calc(66px * var(--npc-scale)),99px)}.event-row{padding-block:8px}.identity-card .hero-portrait{width:calc(66px * var(--player-scale,1));height:calc(66px * var(--player-scale,1))}}

/* V7.1 hierarchy and independent portrait controls. */
.portal-shell .brand strong{font-family:inherit;font-size:calc(14px * var(--font-scale));font-weight:700;line-height:1.35;letter-spacing:.035em;color:var(--fg)}
.portal-shell .brand small{font-family:ui-monospace,Consolas,monospace;font-size:calc(9px * var(--font-scale));font-weight:500;letter-spacing:.09em;color:var(--dim);margin-top:3px}
.portal-shell[data-theme=tokiwadai] .brand small,.portal-shell[data-theme=arcana] .brand small{font-family:Georgia,serif}
.heading{font-size:calc(15px * var(--font-scale));font-weight:700;gap:7px;align-items:baseline}
.heading small{font-size:calc(9px * var(--font-scale));font-weight:500;line-height:1.4;letter-spacing:.085em}
.metric-label{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 6px;margin-bottom:5px;font-size:calc(11px * var(--font-scale));font-weight:650;color:var(--dim);line-height:1.4}
.metric-label small{font:500 calc(9px * var(--font-scale))/1.4 ui-monospace,Consolas,monospace;letter-spacing:.06em;color:var(--dim)}
[data-theme=tokiwadai] .metric-label small,[data-theme=arcana] .metric-label small{font-family:Georgia,serif}
.ability-grid{align-items:center}.ability-value,.level{margin-top:0}
.identity-copy .hero-name{overflow-wrap:anywhere}
/* Two independent front-face actions: portrait edits, name/remaining card reveals. */
.relation-card .relation-front{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:14px 8px 10px;position:relative;cursor:pointer;min-height:132px;border-radius:inherit}
.relation-card .npc-avatar-edit{flex:none;z-index:1;padding:0;position:relative;border-radius:var(--radius)}
.relation-card .npc-avatar-edit:hover{outline:1px solid var(--accent);outline-offset:3px}
.relation-card .relation-toggle{position:static;display:flex;flex-direction:column;min-height:0!important;height:auto!important;flex:0 0 auto;justify-content:center;width:100%;padding:4px 4px 2px;gap:0;background:transparent;line-height:1.35}
.relation-card .relation-indicator{top:7px;right:7px}
[data-theme=tokiwadai] .relation-card .relation-front{background:linear-gradient(180deg,#fffcf7,#fff4e9)}
.flip-card .relation-front{min-height:149px}
.relation-detail-head{font-size:calc(11px * var(--font-scale));font-weight:650;min-height:25px}
.relation-detail-inner .tags{margin-top:0}
/* Date and weekday remain a single line. Reflow the metrics before shrinking text. */
.chronology{grid-template-columns:minmax(0,1.85fr) minmax(0,1fr) minmax(0,.65fr)}
.date-inline{display:flex;align-items:baseline;gap:6px;white-space:nowrap;min-width:0;flex-wrap:nowrap}
.date-inline b{font-size:calc(15px * var(--font-scale));white-space:nowrap;overflow-wrap:normal}
.date-inline .weekday{font-size:calc(11px * var(--font-scale));color:var(--dim);white-space:nowrap}
.canon-status{font-size:calc(11px * var(--font-scale));color:var(--dim);padding:5px 0 4px}
.portrait-sizing{display:grid;gap:2px}
@container(max-width:570px){.chronology{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.chronology .canon-date{grid-column:1/-1;padding-bottom:9px;border-bottom:1px solid var(--line)}.chronology .canon-time{border-left:0!important;padding-left:0}.date-inline b{font-size:calc(15px * var(--font-scale))}}
@container(max-width:370px){.portal-shell .brand strong{font-size:calc(12px * var(--font-scale))}.portal-shell .brand small{font-size:calc(8px * var(--font-scale));letter-spacing:.02em}.heading{font-size:calc(14px * var(--font-scale))}.heading small,.metric-label small{font-size:calc(8px * var(--font-scale))}.relation-card .relation-front{min-height:119px;padding:12px 5px 8px}.flip-card .relation-front{min-height:139px}}

/* V7.2 / unified masthead, bounded reading measure, consistent module hierarchy. */
.portal-shell .top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.8fr) auto;align-items:center;gap:12px;padding:10px var(--pad)}
.portal-shell .top .brand{min-width:0;gap:8px}
.portal-shell .top .brand strong{white-space:nowrap}
.portal-shell .top .tabs{display:flex;align-items:center;justify-content:center;min-width:0;width:100%;gap:4px;padding:0;border:0;background:transparent}
.portal-shell .top .tab{padding:8px 5px;min-height:34px;flex:1;border-radius:var(--radius);gap:4px}
.portal-shell .top .tab:after{bottom:2px}
.portal-shell[data-theme=academy] .top .tab.active{box-shadow:inset 0 0 0 1px var(--line)}
.portal-shell[data-theme=tokiwadai] .top .tab{border-radius:5px}
.portal-shell[data-theme=arcana] .top .tab{border-radius:13px 13px 4px 4px}
.portal-shell[data-theme=arcana] .top .tab.active{border-bottom:1px solid #94764e}
.portal-shell[data-theme=dark] .top .tab{border-radius:0}
.portal-shell .body{width:100%;max-width:880px;align-self:center;min-width:0;box-sizing:border-box}
.portal-shell[data-page=relations] .body{max-width:960px}
.portal-shell[data-page=events] .body{max-width:840px}
.portal-shell[data-page=settings] .body{max-width:840px}
.portal-shell .profile-layout .identity-card{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;text-align:left;gap:0;padding:16px;min-height:0}
.portal-shell .identity-card .section-head{position:relative;z-index:1;flex:none;margin-bottom:12px}
.portal-shell .identity-main{display:flex;align-items:center;gap:14px;flex:1;min-width:0;position:relative;z-index:1}
.portal-shell[data-theme=tokiwadai] .identity-main,.portal-shell[data-theme=dark] .identity-main{flex-direction:row-reverse}
.portal-shell[data-theme=arcana] .identity-main{justify-content:center}
.portal-shell .location-block .section-head{margin:0 0 8px;padding-bottom:0;border-bottom:0}
.portal-shell .chronology{grid-template-columns:minmax(0,1.32fr) minmax(0,1fr) minmax(0,1fr) minmax(0,.8fr);align-items:start;gap:14px;padding:16px}
.portal-shell .chronology .canon-metric{min-width:0;padding:0 0 0 12px;border:0;border-left:1px solid var(--line);grid-column:auto}
.portal-shell .chronology .canon-metric:first-child{padding-left:0;border-left:0}
.portal-shell .chronology .heading{margin-bottom:9px;gap:5px;flex-wrap:wrap}
.portal-shell .canon-value{display:block;font-size:calc(23px * var(--font-scale));font-weight:650;line-height:1.35;letter-spacing:-.025em;overflow-wrap:anywhere;color:var(--accent);font-variant-numeric:tabular-nums}
.portal-shell .canon-date .canon-value{font-size:calc(17px * var(--font-scale));color:var(--fg);font-family:ui-monospace,Consolas,monospace}
.portal-shell .canon-weekday .canon-value{font-size:calc(18px * var(--font-scale));color:var(--fg);letter-spacing:0}

.portal-shell[data-theme=tokiwadai] .chronology .canon-metric:not(:first-child){border-left:3px double #dec4ac}
.portal-shell[data-theme=arcana] .chronology .canon-metric:not(:first-child){border-left:3px double #806747}
.portal-shell[data-theme=dark] .chronology .canon-metric:not(:first-child){border-left:1px dashed #68545a}
@container(max-width:740px){
 .portal-shell .top{grid-template-columns:minmax(0,1fr) minmax(0,1.8fr);gap:5px 10px;padding:9px 12px}
 .portal-shell .top .controls{grid-column:1/-1;justify-self:end;gap:5px}
 .portal-shell .top .controls .control{min-height:23px;padding:3px 7px}
 .portal-shell .top .tab-symbol{display:none}
 .portal-shell .top .tab{font-size:calc(12px * var(--font-scale));padding-inline:2px;min-height:31px}
}
@container(max-width:570px){
 .portal-shell .top{grid-template-columns:minmax(0,.95fr) minmax(0,1.85fr);gap:5px 6px;padding:8px 9px}
 .portal-shell .top .brand .logo{display:none}
 .portal-shell .top .brand strong{font-size:calc(12px * var(--font-scale))}
 .portal-shell .top .brand small{font-size:8px;letter-spacing:0;margin-top:1px}
 .portal-shell .top .tabs{gap:2px}
 .portal-shell .top .tab{font-size:calc(11px * var(--font-scale))}
 .portal-shell .chronology{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:13px}
 .portal-shell .chronology .canon-metric:nth-child(3){padding-left:0;border-left:0!important}
 .portal-shell .chronology .canon-metric:nth-child(n+3){padding-top:10px;border-top:1px solid var(--line)}
 .portal-shell .chronology .canon-value{font-size:calc(20px * var(--font-scale))}
 .portal-shell .chronology .canon-date .canon-value{font-size:calc(16px * var(--font-scale))}
 .portal-shell .identity-main{gap:10px}
}
@container(max-width:370px){.portal-shell .top .brand strong{font-size:11px}.portal-shell .top .brand small{font-size:7px}.portal-shell .top .tab{font-size:11px;min-height:30px}.portal-shell .top .tabs{gap:1px}.portal-shell .top{gap:4px}.portal-shell .chronology .heading small{font-size:8px}.portal-shell .chronology .canon-value{font-size:calc(17px * var(--font-scale))}}


/* V7.3 typography and semantic color refinement; existing composition retained. */
.shell{--ink:#eaf1f5;--secondary:#b4c4d0;--quiet:#9cabb8;--key:#91e3df;--text-title:calc(15px * var(--font-scale));--text-body:calc(13px * var(--font-scale));--text-secondary:calc(12px * var(--font-scale));--text-label:calc(11px * var(--font-scale));--text-en:calc(10px * var(--font-scale));--font-data:var(--chosen-font,ui-monospace,"Cascadia Mono",Consolas,monospace);--font-caption:ui-monospace,Consolas,monospace;--fg:var(--ink);--dim:var(--secondary);--accent:var(--key)}
.shell[data-theme=tokiwadai]{--ink:#49363a;--secondary:#75595c;--quiet:#76594f;--key:#8e4c61;--fg:var(--ink);--dim:var(--secondary);--accent:var(--key);--font-data:var(--chosen-font,Georgia,"Noto Serif CJK SC",serif);--font-caption:Georgia,serif}
.shell[data-theme=arcana]{--ink:#f3ebdf;--secondary:#c9bace;--quiet:#b8a9bc;--key:#e8c78c;--fg:var(--ink);--dim:var(--secondary);--accent:var(--key);--font-data:var(--chosen-font,Georgia,"Noto Serif CJK SC",serif);--font-caption:Georgia,serif}
.shell[data-theme=dark]{--ink:#f0e9e7;--secondary:#c8bcbc;--quiet:#b9a9ac;--key:#ffa6a0;--fg:var(--ink);--dim:var(--secondary);--accent:var(--key)}
.portal-shell .body{font-size:var(--text-body);line-height:1.65;font-weight:400}
.portal-shell .heading{font-size:var(--text-title);font-weight:650;line-height:1.45;letter-spacing:.025em;color:var(--ink);font-style:normal;align-items:baseline}
.portal-shell .heading small{font:500 var(--text-en)/1.4 var(--font-caption);letter-spacing:.065em;color:var(--quiet)}
.portal-shell .section-head .heading>span{min-width:0}
.portal-shell .brand strong{color:var(--ink);font-weight:650;letter-spacing:.025em}
.portal-shell .brand small{font-family:var(--font-caption);color:var(--quiet);font-weight:500;letter-spacing:.06em}
.portal-shell .top .tab{font-weight:500;color:var(--secondary)}
.portal-shell .top .tab.active{font-weight:650;color:var(--key)}
.portal-shell[data-theme=tokiwadai] .top .tab.active,.portal-shell[data-theme=dark] .top .tab.active{color:#fff9f5}
.portal-shell .control,.portal-shell .icon-control{font-weight:500;color:var(--secondary)}
.portal-shell .control:hover,.portal-shell .control.active,.portal-shell .icon-control:hover{color:var(--key)}
.portal-shell .hero-name,.portal-shell .place{color:var(--ink);font-weight:650;letter-spacing:-.015em;line-height:1.35;overflow-wrap:anywhere}
.portal-shell .hero-identity,.portal-shell .trail{font-size:var(--text-secondary);color:var(--secondary);line-height:1.65}
.portal-shell .ability-value{color:var(--ink);font-weight:600;line-height:1.4;letter-spacing:0}
.portal-shell .level{color:var(--key);font-family:var(--font-data);font-weight:600;line-height:1.4;font-variant-numeric:tabular-nums;letter-spacing:-.025em}
.portal-shell ruby rt{font-size:.55em;color:var(--secondary);font-weight:400;letter-spacing:0;line-height:1.2}
.portal-shell .ability-type{font-size:var(--text-label);font-weight:500;color:var(--key)}
.portal-shell .meterlabel{color:var(--secondary);font-size:var(--text-label);line-height:1.5}
.portal-shell .meterlabel span:last-child{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
.portal-shell .actiontext{color:var(--ink);font-size:var(--text-body);font-weight:400;line-height:1.75}
.portal-shell .num,.portal-shell .sensor-no,.portal-shell .event-index{font-family:var(--font-data);font-variant-numeric:tabular-nums;letter-spacing:0}
.portal-shell .num,.portal-shell .sensor-no{font-size:var(--text-label);font-weight:500;color:var(--key)}
.portal-shell .arrow{color:var(--key)}
.portal-shell .weather-temperature{font-family:var(--font-data);font-weight:600;line-height:1.3;letter-spacing:-.03em}
.portal-shell .weather-condition{font-size:var(--text-secondary);font-weight:500;line-height:1.5}
.portal-shell .sensor-line{color:var(--ink);font-size:var(--text-body);line-height:1.8}
.portal-shell .person b,.portal-shell .relname{color:var(--ink);font-size:var(--text-body);font-weight:600;line-height:1.5}
.portal-shell .person small{color:var(--secondary);font-size:var(--text-secondary);line-height:1.7}
.portal-shell .relation-detail-head{color:var(--ink);font-size:var(--text-secondary);font-weight:650;line-height:1.45}
.portal-shell .tag{font-size:var(--text-label);font-weight:500;line-height:1.5;color:var(--key)}
.portal-shell .relation-meta{color:var(--secondary);font-size:var(--text-label);line-height:1.5}
.portal-shell .relation-meta b{color:var(--ink);font-size:var(--text-secondary);font-weight:500;font-variant-numeric:tabular-nums}
.portal-shell .search{font-size:var(--text-body);color:var(--ink)}
.portal-shell .search::placeholder{color:var(--quiet);opacity:1}
.portal-shell .relation-count{font-family:var(--font-data);font-size:var(--text-body);color:var(--key)}
.portal-shell .relation-count small{font-size:var(--text-label);color:var(--secondary)}
.portal-shell .chronology .canon-value{font-family:var(--font-data);font-weight:600;line-height:1.45;color:var(--key)}
.portal-shell .chronology .canon-date .canon-value,.portal-shell .chronology .canon-weekday .canon-value{color:var(--ink);font-weight:500}
.portal-shell .chronology .canon-weekday .canon-value{font-family:inherit}
.portal-shell[data-theme=tokiwadai] :is(.level,.weather-temperature,.chronology .canon-value),.portal-shell[data-theme=arcana] :is(.level,.weather-temperature,.chronology .canon-value){font-weight:500}
.portal-shell .event-row.future{opacity:1}
.portal-shell .event-main b{font-size:var(--text-body);font-weight:500;color:var(--ink);line-height:1.55}
.portal-shell .event-row.future .event-main b{color:var(--secondary);font-weight:400}
.portal-shell .event-main small{font:400 var(--text-label)/1.5 var(--font-data);color:var(--quiet);letter-spacing:0}
.portal-shell .event-state{font-size:var(--text-label);color:var(--secondary);line-height:1.4}
.portal-shell .event-row.active .event-main b{font-weight:650;color:var(--ink)}
.portal-shell .event-row.active .event-state,.portal-shell .event-row.active .event-index{font-weight:650;color:var(--key)}
.portal-shell .event-index{color:var(--quiet);font-weight:500}
.portal-shell .theme-option-label b{font-size:var(--text-secondary);font-weight:600;color:var(--ink);line-height:1.45}
.portal-shell .theme-option-label small{font:400 var(--text-en)/1.45 var(--font-caption);color:var(--quiet);letter-spacing:.025em}
.portal-shell .setting-fields label,.portal-shell .avatar-edit-fields label{font-size:var(--text-label);font-weight:500;color:var(--secondary)}
.portal-shell select{font-size:var(--text-secondary);color:var(--ink)}
.portal-shell .size-line b,.portal-shell .maintenance-row b{font-size:var(--text-secondary);font-weight:600;color:var(--ink)}
.portal-shell .size-line small,.portal-shell .maintenance-row small,.portal-shell .font-sample small{font-size:var(--text-label);color:var(--secondary);line-height:1.65}
.portal-shell .size-line strong{font-family:var(--font-data);font-weight:600;color:var(--key);font-variant-numeric:tabular-nums}
.portal-shell .size-options button{font-size:var(--text-label);font-variant-numeric:tabular-nums;color:var(--secondary);font-weight:500}
.portal-shell .size-options button.active{color:var(--key);font-weight:650}
.portal-shell[data-theme=tokiwadai] .size-options button.active,.portal-shell[data-theme=dark] .size-options button.active{color:#fff9f5}
.portal-shell .empty,.portal-shell .muted,.portal-shell .canon-status{color:var(--secondary);font-size:var(--text-secondary);line-height:1.65}
.portal-shell .footer{font-family:var(--font-caption);color:var(--quiet);letter-spacing:.045em}
.portal-shell[data-theme=tokiwadai] .heading{color:#79505c}
.portal-shell[data-theme=arcana] .heading,.portal-shell[data-theme=dark] .heading{color:var(--key)}
@container(max-width:370px){.portal-shell .heading{font-size:calc(14px * var(--font-scale))}.portal-shell .heading small,.portal-shell .chronology .heading small{font-size:calc(9px * var(--font-scale));letter-spacing:.025em}.portal-shell .event-state{font-size:calc(10px * var(--font-scale))}}


/* V7.4: unadorned headings, consistent chronology, redesigned NPC dossier. */
.portal-shell .heading:before{content:none!important;display:none!important}
.portal-shell .top .tab{gap:0}
.portal-shell .chronology{grid-template-columns:minmax(0,1.32fr) repeat(3,minmax(0,1fr))}
.portal-shell .chronology .canon-metric .canon-value{font-family:inherit;font-size:calc(17px * var(--font-scale));font-weight:550;line-height:1.5;letter-spacing:0;color:var(--ink);font-style:normal;font-variant-numeric:tabular-nums;overflow-wrap:normal;word-break:normal}
.portal-shell .chronology .canon-metric{align-self:stretch}
.portal-shell .relation-card .relation-detail-inner{display:flex;flex-direction:column;gap:10px;padding:12px;min-width:0;line-height:1.5}
.portal-shell .relation-detail-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-height:0;padding:0 0 8px;border:0;border-bottom:1px solid var(--line);font-size:var(--text-secondary);font-weight:650;line-height:1.35;color:var(--ink)}
.portal-shell .relation-detail-head>small{color:var(--quiet);font-size:calc(9px * var(--font-scale));font-weight:400;letter-spacing:.035em;font-family:var(--font-caption)}
.portal-shell .relation-close{margin-left:auto;flex:none;padding:2px 6px;border:1px solid var(--line);border-radius:var(--radius);font-family:inherit;font-size:var(--text-label);font-weight:500;line-height:1.45;color:var(--secondary);background:var(--surface);cursor:pointer;transition:background .16s,color .16s,border-color .16s}
.portal-shell .relation-close:hover{color:var(--key);border-color:var(--key);background:var(--glow)}
.portal-shell .relation-detail-section{display:grid;gap:6px;min-width:0}
.portal-shell .relation-field-label{font-size:var(--text-label);font-weight:500;color:var(--secondary);line-height:1.4}
.portal-shell .relation-details .tags{display:flex;flex-wrap:wrap;align-items:flex-start;gap:5px;margin:0;min-width:0}
.portal-shell .relation-details .tag{font-size:var(--text-body);font-weight:500;line-height:1.5;padding:3px 7px;color:var(--ink);border-color:var(--line);background:var(--glow);overflow-wrap:anywhere;max-width:100%}
.portal-shell .relation-details .relation-meta{display:grid;gap:4px;padding-top:8px;margin-top:auto;border-top:1px solid var(--line);min-width:0}
.portal-shell .relation-details .relation-meta b{font-size:var(--text-body);font-weight:500;line-height:1.5;margin:0;overflow-wrap:anywhere;color:var(--ink)}
.portal-shell .expand-card .relation-detail-inner{padding-block:0;overflow:hidden;min-height:0}
.portal-shell .expand-card.is-open .relation-detail-inner{padding-block:9px 13px}
.portal-shell .flip-card .relation-detail-inner{max-height:260px;overflow:auto;scrollbar-width:thin}
.portal-shell .flip-card .relation-details{background:var(--raised)}
.portal-shell[data-theme=academy] .relation-detail-head{border-bottom-style:dashed}
.portal-shell[data-theme=academy] .relation-close{border-radius:3px}
.portal-shell[data-theme=tokiwadai] .relation-detail-head,.portal-shell[data-theme=arcana] .relation-detail-head{border-bottom:3px double var(--line)}
.portal-shell[data-theme=tokiwadai] .relation-details .tag{background:#f5e7e0;border-color:#ddc4b8;color:var(--ink)}
.portal-shell[data-theme=arcana] .flip-card .relation-details{background:radial-gradient(ellipse at top,#694b5933,transparent 65%),var(--raised)}
.portal-shell[data-theme=arcana] .relation-details .tag{border:1px solid #806747}
.portal-shell[data-theme=dark] .relation-detail-head,.portal-shell[data-theme=dark] .relation-details .relation-meta{border-style:dashed}
.portal-shell[data-theme=dark] .relation-close,.portal-shell[data-theme=dark] .relation-details .tag{border-radius:0}
@container(max-width:570px){.portal-shell .chronology{grid-template-columns:repeat(2,minmax(0,1fr))}.portal-shell .chronology .canon-metric .canon-value{font-size:calc(16px * var(--font-scale))}}
@container(max-width:370px){.portal-shell .relation-card .relation-detail-inner{padding-inline:9px}.portal-shell .relation-detail-head{gap:4px}.portal-shell .relation-detail-head>small{font-size:8px}.portal-shell .chronology .canon-metric .canon-value{font-size:calc(15px * var(--font-scale))}}


/* V7.5: full dock-aligned shell, footer snapshot selector, quieter relation details. */
.portal-shell .top{grid-template-columns:minmax(0,1fr) minmax(0,430px);gap:16px}
.portal-shell .top .tabs{justify-self:end;justify-content:flex-end;max-width:430px}
.portal-shell .top .tab{flex:1 1 0}
.portal-shell .footer{min-height:34px;padding-block:4px;overflow:visible}
.portal-shell .footer .snapshot-control{font-family:var(--chosen-font,inherit);font-size:var(--text-label);min-height:25px;padding:3px 8px;gap:7px;letter-spacing:0}
.portal-shell .snapshot-caret{font-size:10px;color:var(--secondary)}
.portal-shell .history{border-bottom:0;border-top:1px solid var(--line);padding-block:7px;min-width:0}
.portal-shell .history select{min-width:0}
.portal-shell .drawer>.note:not(.historical){bottom:42px}
.portal-shell .relation-card .relation-detail-inner{gap:10px}
.portal-shell .relation-detail-section{display:grid;gap:4px;min-width:0}
.portal-shell .relation-field-label{font-size:var(--text-label);font-weight:500;color:var(--secondary);line-height:1.4}
.portal-shell .relation-field-value{color:var(--ink);font-size:var(--text-body);font-weight:500;line-height:1.55;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.portal-shell .relation-acquainted{padding-top:9px;border-top:1px solid var(--line)}
.portal-shell .relation-detail-actions{display:flex;justify-content:flex-end;margin-top:auto;padding-top:1px}
.portal-shell .relation-detail-actions .relation-close{margin:0}
.portal-shell[data-theme=academy] .relation-acquainted,.portal-shell[data-theme=dark] .relation-acquainted{border-top-style:dashed}
.portal-shell[data-theme=tokiwadai] .relation-acquainted,.portal-shell[data-theme=arcana] .relation-acquainted{border-top:3px double var(--line)}
.portal-shell[data-theme=arcana] .profile-layout .identity-card{background:linear-gradient(155deg,#30263b,#282132 66%);position:relative}
.portal-shell[data-theme=arcana] .identity-card .identity-ornament{display:none}
.portal-shell[data-theme=arcana] .identity-card::after{content:'';position:absolute;right:7px;bottom:7px;width:24px;height:24px;border-right:3px double #aa895780;border-bottom:3px double #aa895780;border-radius:0 0 5px 0;pointer-events:none}
@container(max-width:740px){.portal-shell .top{grid-template-columns:minmax(0,1fr) minmax(0,1.65fr);gap:9px}.portal-shell .top .tabs{max-width:430px}}
@container(max-width:570px){.portal-shell .top{grid-template-columns:minmax(0,.95fr) minmax(0,1.85fr);gap:6px}}

/* V7.6 — direct two-sided social cards, no visible flip controls. */
.portal-shell .relations .relation-card{--flip-duration:380ms;--flip-easing:cubic-bezier(.32,.06,.2,1);perspective:1150px;cursor:pointer;overflow:visible;transition:border-color 180ms ease,box-shadow 180ms ease}
.portal-shell .relation-card .relation-inner{display:grid;grid-template-columns:minmax(0,1fr);transform-style:preserve-3d;transform-origin:50% 50%;transition:transform var(--flip-duration) var(--flip-easing);border-radius:inherit;will-change:transform}
.portal-shell .relation-card .relation-front,.portal-shell .relation-card .relation-details{grid-area:1/1;min-width:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform-style:flat;border-radius:inherit;cursor:pointer;overflow:hidden}
.portal-shell .relation-card .relation-front{transform:rotateY(0deg);min-height:140px;justify-content:center}
.portal-shell .relation-card .relation-details{display:flex;flex-direction:column;justify-content:center;transform:rotateY(180deg);min-height:140px;padding:0;pointer-events:none}
.portal-shell .relation-card.is-open .relation-inner{transform:rotateY(180deg)}
.portal-shell .relation-card.is-open .relation-front{pointer-events:none}
.portal-shell .relation-card.is-open .relation-details{pointer-events:auto}
.portal-shell .relation-card .relation-toggle{cursor:pointer;border:0;box-shadow:none;outline-offset:2px;flex:0 0 auto}
.portal-shell .relation-card .relation-toggle:before,.portal-shell .relation-card .relation-toggle:after{content:none;display:none}
.portal-shell .relation-card .relation-detail-inner{width:100%;max-height:none;overflow:visible;padding:15px 13px;gap:12px;justify-content:center}
.portal-shell .relation-card .relation-acquainted{padding-top:10px}
.portal-shell .relation-card .relation-details:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
.portal-shell[data-theme=academy] .relation-card{--flip-duration:340ms;--flip-easing:cubic-bezier(.25,.08,.22,1)}
.portal-shell[data-theme=tokiwadai] .relation-card{--flip-duration:440ms;--flip-easing:cubic-bezier(.36,.08,.2,1)}
.portal-shell[data-theme=tokiwadai] .relation-card .relation-details{background:linear-gradient(155deg,#fffaf3,#f7e8df)}
.portal-shell[data-theme=arcana] .relation-card{--flip-duration:500ms;--flip-easing:cubic-bezier(.36,.06,.16,1)}
.portal-shell[data-theme=dark] .relation-card{--flip-duration:290ms;--flip-easing:cubic-bezier(.24,.06,.2,1)}
@media(hover:hover) and (pointer:fine){.portal-shell .relation-card:hover{box-shadow:0 4px 14px var(--shadow);border-color:var(--accent)}}
@container(max-width:370px){.portal-shell .relation-card .relation-front,.portal-shell .relation-card .relation-details{min-height:126px}.portal-shell .relation-card .relation-detail-inner{padding:12px 9px;gap:8px}}
@media(prefers-reduced-motion:reduce){.portal-shell .relation-card .relation-inner{transition:none!important}}
/* V7.7 — rotate the complete physical card, with no stationary backing plate. */
.portal-shell[data-theme] .relations .relation-card{
  border:0;background:none;box-shadow:none;outline:0;transition:none;
}
.portal-shell[data-theme] .relations .relation-card:hover,
.portal-shell[data-theme] .relations .relation-card.is-open{border:0;background:none;box-shadow:none}
.portal-shell .relation-card .relation-inner{background:none;border:0;box-shadow:none}
.portal-shell .relation-card :is(.relation-front,.relation-details){
  box-sizing:border-box;border:1px solid var(--line);box-shadow:none;
  transition:border-color 180ms ease,box-shadow 180ms ease;
}
.portal-shell[data-theme=tokiwadai] .relation-card :is(.relation-front,.relation-details){border:1px solid #d4b99e;box-shadow:2px 3px 0 #c9a58428}
.portal-shell[data-theme=arcana] .relation-card :is(.relation-front,.relation-details){border:3px double #806747}
.portal-shell[data-theme=dark] .relation-card :is(.relation-front,.relation-details){border-left:3px solid #a54d57}
@media(hover:hover) and (pointer:fine){
 .portal-shell .relation-card:hover :is(.relation-front,.relation-details){border-color:var(--accent);box-shadow:0 4px 14px var(--shadow)}
 .portal-shell[data-theme=tokiwadai] .relation-card:hover :is(.relation-front,.relation-details){box-shadow:2px 3px 0 #c9a58455}
 .portal-shell[data-theme=arcana] .relation-card:hover :is(.relation-front,.relation-details){box-shadow:0 0 12px #e1bd7f1a}
 .portal-shell[data-theme=dark] .relation-card:hover :is(.relation-front,.relation-details){box-shadow:inset 3px 0 #a54d57}
}
@media(prefers-reduced-motion:reduce){.portal-shell .relation-card :is(.relation-front,.relation-details){transition:none!important}}


`;
  const style = D.createElement('style'); style.textContent = css; shadow.append(style);
  const root = D.createElement('div'); root.className = 'shell'; shadow.append(root);
  // Body-level portal avoids the chat form's flex layout, overflow and transformed ancestors.
  const overlayHost = D.createElement('div'); overlayHost.id = ID + '-overlay';
  overlayHost.style.cssText = 'position:fixed!important;display:block;z-index:10050!important;box-sizing:border-box;isolation:isolate;pointer-events:auto;margin:0!important;padding:0!important;';
  overlayHost.hidden = true; overlayHost.style.setProperty('display','none','important');
  if (typeof getScriptId === 'function') overlayHost.setAttribute('script_id',getScriptId());
  const overlayShadow = overlayHost.attachShadow({mode:'open'});
  const overlayStyle = D.createElement('style'); overlayStyle.textContent = css; overlayShadow.append(overlayStyle);
  const overlayRoot = D.createElement('div'); overlayRoot.className = 'shell portal-shell'; overlayShadow.append(overlayRoot);
  const q = selector => overlayRoot.querySelector(selector) || root.querySelector(selector);
  let geometryFrame = 0, sizeObserver = null;
  function positionOverlay(){
    if(disposed || !expanded || !host.isConnected){overlayHost.hidden=true;overlayHost.style.setProperty('display','none','important');return;}
    if(!overlayHost.isConnected)D.body.append(overlayHost);
    const rect=root.getBoundingClientRect(), vv=W.visualViewport;
    const vx=vv?.offsetLeft||0, vy=vv?.offsetTop||0, vw=vv?.width||D.documentElement.clientWidth, vh=vv?.height||D.documentElement.clientHeight;
    const gutter=6, gap=5;
    const left=Math.max(vx,rect.left), right=Math.min(rect.right,vx+vw);
    const width=right-left, bottom=Math.min(rect.top-gap,vy+vh-gutter);
    const available=Math.floor(bottom-(vy+gutter));
    if(width<120 || available<70){overlayHost.hidden=true;overlayHost.style.setProperty('display','none','important');return;}
    const height=Math.min(620,Math.floor(vh*.78),available);
    Object.assign(overlayHost.style,{left:left+'px',top:(bottom-height)+'px',width:width+'px',height:height+'px'});
    overlayHost.hidden=false;overlayHost.style.setProperty('display','block','important');
  }
  function queueGeometry(){if(disposed||geometryFrame)return;geometryFrame=W.requestAnimationFrame(()=>{geometryFrame=0;positionOverlay();});}
  const viewport=W.visualViewport;
  W.addEventListener('resize',queueGeometry); W.addEventListener('scroll',queueGeometry,true);
  viewport?.addEventListener('resize',queueGeometry);viewport?.addEventListener('scroll',queueGeometry);
  if(typeof W.ResizeObserver==='function'){sizeObserver=new W.ResizeObserver(queueGeometry);sizeObserver.observe(host);}
  function escapeDrawer(e){if(e.key==='Escape'&&expanded){expanded=false;historyOpen=false;notice='';render();q('.dock')?.focus({preventScroll:true});}}
  D.addEventListener('keydown',escapeDrawer);
  // Listen on the host document, including clicks retargeted across open shadow roots.
  // Never intercept the underlying click or move focus away from its target.
  function outsideDrawer(e){
    if(disposed||!expanded)return;
    const path=e.composedPath?.()||[];
    if(path.includes(host)||path.includes(overlayHost)||host.contains(e.target)||overlayHost.contains(e.target))return;
    expanded=false;historyOpen=false;themeOpen=false;notice='';render();
  }
  D.addEventListener('click',outsideDrawer,true);


  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = v => String(v ?? '').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi,'').replace(/<[^>]*>/g,'').trim();
  const ruby = v => {
    const m = String(v??'').trim().match(/^<ruby>\s*([^<>]+?)\s*<rt>\s*([^<>]+?)\s*<\/rt>\s*<\/ruby>$/i);
    return m ? `<ruby>${esc(m[1])}<rt>${esc(m[2])}</rt></ruby>` : esc(clean(v)||'待定');
  };
  const lines = v => String(v??'').split(/<br\s*\/?\s*>|\r?\n/gi).filter(x=>clean(x));
  const color = v => /^[a-z]{1,24}$/i.test(String(v??'')) && W.CSS?.supports('color',String(v)) ? String(v) : 'inherit';
  const displayColor = v => ({white:'#d8e4ef',yellow:'#f2d36c',orange:'#f3b36b',darkblue:'#8eb2ff',blue:'#89bdff',purple:'#c7a3ff',teal:'#6addcf',red:'#ff8585'})[String(v??'').toLowerCase()] || color(v);
  const weatherColor=(v,id)=>{
    const palettes={academy:{white:'#dce7ef',yellow:'#e8d59a',orange:'#eab88c',darkblue:'#a6c5ef',blue:'#a6c5ef',purple:'#d2b9e8',teal:'#91e3df',red:'#f5a7a0'},tokiwadai:{white:'#695359',yellow:'#835e25',orange:'#95522c',darkblue:'#365a87',blue:'#365a87',purple:'#79538b',teal:'#326d65',red:'#a34053'},arcana:{white:'#f3ebdf',yellow:'#e8c78c',orange:'#e9b38a',darkblue:'#b3c1e7',blue:'#b3c1e7',purple:'#cfb3e5',teal:'#a8d6c4',red:'#edaaa6'},dark:{white:'#f0e9e7',yellow:'#e8d1a0',orange:'#e6b38c',darkblue:'#aabfe0',blue:'#aabfe0',purple:'#cbb6dc',teal:'#a4d5ca',red:'#ffa6a0'}};
    return (palettes[id]||palettes.academy)[String(v??'').toLowerCase()]||'var(--fg)';
  };
  const valid = s => s && typeof s==='object' && s.角色 && s.时间天气 && s.环境;
  function getFloor(id) {
    try {
      const opts={type:'message',message_id:id};
      let data = typeof Mvu!=='undefined' && typeof Mvu.getMvuData==='function' ? Mvu.getMvuData(opts) : null;
      if(!valid(data?.stat_data) && typeof getVariables==='function') data=getVariables(opts);
      return valid(data?.stat_data) ? {id,stat:data.stat_data} : null;
    } catch(e){return null;}
  }
  function lastId(){try{return Number(getLastMessageId());}catch(e){return -1;}}
  function scan(){for(let i=lastId();i>=0;i--){const r=getFloor(i);if(r)return r;}return null;}
  function meter(r){
    const raw=Number(r?.层级提升进度), n=Number.isFinite(raw)?raw:0, lvl=clean(r?.超现实层级);
    let cap=null, terminal=false, name=r?.$能力者===false?'魔法提升':'能力提升';
    if(r?.$能力者===true){cap=({'Level 3':100,'Level 4':200,'Level 5':250})[lvl]??null;terminal=lvl==='Level 6';}
    else if(r?.$能力者===false){cap=({'物质世界':100,'大地':100,'形成世界':200,'海洋之水':200,'创造世界':250,'创造之水':250})[lvl]??null;terminal=['原型世界','哭泣之水'].includes(lvl);}
    let text=terminal?'已达当前体系最高层级':cap===250&&n>=cap?'等待世界级仪式':cap?`${n} / ${cap}`:lvl==='待定'?'等待层级确定':`${n} · 未知阈值`;
    return {n,cap,terminal,name,text,pct:cap?Math.max(0,Math.min(100,n/cap*100)):terminal?100:0};
  }
  function getUser(){try{return clean(substitudeMacros('{{user}}'))||'玩家';}catch(e){return '玩家';}}
  function timeInfo(v){const t=String(v??'');const m=t.match(/^(\d{4})年-(\d{2})月-(\d{2})日-星期([一二三四五六日天])-(\d{2}:\d{2})$/);return m?{clock:m[5],date:`${m[1]}.${m[2]}.${m[3]}  星期${m[4]}`}:{clock:'--:--',date:clean(t)||'时间待定'};}
  function progress(m){return `<div class="meterlabel"><span>${esc(m.name)}</span><span>${esc(m.text)}</span></div>${m.cap||m.terminal?`<div class="meter" role="progressbar" aria-label="${esc(m.name)}" aria-valuenow="${Math.round(m.pct)}" aria-valuemin="0" aria-valuemax="100"><div class="fill" style="width:${m.pct}%"></div></div>`:''}`;}
  const tile=(title,value,full=false)=>`<section class="tile${full?' full':''}"><div class="heading">${esc(title)}</div>${value}</section>`;
  const txt=v=>`<div class="value">${esc(clean(v)||'待定')}</div>`;
  function relationList(r){
    const entries=Object.entries(r?.关系||{}).filter(([n,v])=>v&&typeof v==='object'), search=filter.trim().toLowerCase();
    const shown=entries.filter(([n,v])=>!search||`${n} ${v.具体关系??''} ${v.结识时间??''}`.toLowerCase().includes(search));
    return `<div class="relhead"><div class="search-wrap"><span aria-hidden="true">⌕</span><input class="search" type="search" placeholder="搜索姓名 / 关系" aria-label="搜索关系" value="${esc(filter)}"></div><span class="relation-count">${shown.length}<small> / ${entries.length}</small></span></div><div class="relations">${shown.map(([n,v])=>{
      const key=portraitKey(n),open=openRelations.has(key), name=esc(clean(n));
      const relation=esc(String(v.具体关系??'').split(/[,，、]/).map(t=>clean(t)).filter(Boolean).join('、')||'待定');
      return `<article class="relation-card flip-card${open?' is-open':''}" data-relation-key="${esc(key)}"><div class="relation-inner"><div class="relation-front"${open?' inert aria-hidden="true"':''}><button type="button" class="portrait-button npc-avatar-edit" data-avatar-edit="${esc(key)}" aria-label="设置 ${name} 的头像" title="设置头像">${portrait(key,n,'npc-portrait')}</button><button type="button" class="relation-toggle" data-relation-toggle="${esc(key)}" aria-expanded="${open}" aria-label="${open?'收起':'查看'} ${name} 的详情"><span class="relname">${name}</span></button></div><div class="relation-details" role="button" tabindex="${open?0:-1}" aria-label="返回 ${name} 的卡片正面"${open?'':' inert aria-hidden="true"'}><div class="relation-detail-inner"><div class="relation-detail-section"><div class="relation-field-label">关系</div><div class="relation-field-value">${relation}</div></div><div class="relation-detail-section relation-acquainted"><div class="relation-field-label">结识</div><div class="relation-field-value">${esc(clean(v.结识时间)||'未知')}</div></div></div></div></div></article>`;
    }).join('')||'<div class="empty">没有匹配的人物</div>'}</div>`;
  }

  function dateKey(s){const m=String(s?.时间天气?.时间??'').match(/^(\d{4})年-(\d{2})月-(\d{2})日/);if(!m)return '';const key=`${m[1]}-${m[2]}-${m[3]}`;const d=new Date(key+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===key?key:'';}
  const md=d=>d.slice(5).replace('-','.');
  const dateSpan=e=>`${md(e.start)} — ${md(e.end)}`;
  function eventPanel(s){
    const d=dateKey(s), t=timeInfo(s?.时间天气?.时间), day=esc(s?.$天数??'--');
    const [date,weekday]=t.date.split(/\s{2,}/);
    const metric=(klass,title,en,value)=>`<div class="canon-metric ${klass}"><div class="heading"><span>${title}</span><small>${en}</small></div><strong class="canon-value">${esc(value)}</strong></div>`;
    const chronology=`<section class="chronology sheet">${metric('canon-date','日期','DATE',date)}${metric('canon-weekday','星期','WEEKDAY',weekday||'--')}${metric('canon-time','时间','TIME',t.clock)}${metric('canon-day','天数','DAY',s?.$天数??'--')}</section>`;
    if(!d)return chronology+'<div class="empty">剧情日期无效，无法定位原著时间线。</div>';
    const active=EVENTS.find(e=>e.start<=d&&d<=e.end);
    // Center a five-chapter window on the active (or nearest) chapter; shift at endpoints.
    const anchor=active?EVENTS.indexOf(active):EVENTS.findIndex(e=>e.start>d);
    const center=anchor<0?EVENTS.length-1:anchor;
    const first=Math.max(0,Math.min(center-2,EVENTS.length-5));
    const nearby=EVENTS.slice(first,first+5);
    const header=`<header class="section-head"><div class="heading"><span>原作事件</span><small>CHRONICLE</small></div><button class="control" type="button" data-command="spoilers" aria-pressed="${revealFuture}">${revealFuture?'隐藏未来篇章':'显示未来篇章'}</button></header>`;
    const list=nearby.map(e=>{const now=e===active, later=e.start>d, hidden=later&&!revealFuture, count=e.dates.filter(x=>x<=d).length;return `<article class="event-row ${now?'active':later?'future':'past'}"><span class="event-index">${String(e.id).padStart(2,'0')}</span><div class="event-main"><b class="${now?'event-title':''}">${hidden?'未解锁篇章':esc(e.title)}</b><small>${esc(dateSpan(e))}</small></div><span class="event-state">${now?'当前':later?'未到日期':'日期已过'}</span>${now?`<div class="event-progress"><div class="meterlabel"><span>日历进度</span><span>${count} / ${e.dates.length} 天</span></div><div class="meter"><div class="fill" style="width:${count/e.dates.length*100}%"></div></div></div>`:''}</article>`;}).join('');
    return `${chronology}<section class="sheet canon-events">${header}${active?'':`<div class="canon-status">${d<EVENTS[0].start?'主线尚未开始':d>EVENTS.at(-1).end?'时间线已结束':'暂无同期篇章'}</div>`}<div class="event-list">${list}</div></section>`;
  }

  function panel(s,r,m){
    if(tab==='events')return eventPanel(s);
    if(tab==='scene'){
      const env=s.环境, people=lines(env.周围人物), desc=lines(env.描述);
      return `<div class="scene-grid"><section class="sheet atmosphere"><header class="section-head"><div class="heading"><span>环境感知</span><small>ATMOSPHERE</small></div></header><div class="sensor-list">${desc.map((x,i)=>`<div class="sensor-line"><span class="sensor-no">${String(i+1).padStart(2,'0')}</span><span>${esc(clean(x))}</span></div>`).join('')||'<div class="empty">暂无环境描述</div>'}</div></section><section class="sheet surroundings"><header class="section-head"><div class="heading"><span>周围动态</span><small>OBSERVATION</small></div></header>${people.map(x=>{const p=clean(x),match=p.match(/^(.+?)[-－—：:](.*)$/),name=match?match[1].trim():p;return `<div class="person"><i class="observation-mark" aria-hidden="true"></i><span><b>${esc(name)}</b>${match?`<small>${esc(match[2])}</small>`:''}</span></div>`;}).join('')||'<div class="empty">暂无周围动态</div>'}</section></div>`;
    }
    if(tab==='relations')return relationList(r);
    const actions=lines(s.$行动选项).map(clean);
    return `<section class="sheet action-sheet"><header class="section-head"><div class="heading"><span>行动建议</span><small>ACTIONS</small></div>${selected!==null?'<span class="muted">历史行动</span>':''}</header><div class="action-list">${actions.map((a,i)=>`<button type="button" class="action" data-action="${i}" ${selected!==null?'disabled':''}><span class="num">${String(i+1).padStart(2,'0')}</span><span class="actiontext">${esc(a)}</span><span class="arrow">↗</span></button>`).join('')||'<div class="empty">暂无行动建议</div>'}</div></section>`;
  }
  function historyMarkup(){if(!historyOpen)return '';let options='';for(let i=lastId();i>=0;i--){const v=getFloor(i);if(v)options+=`<option value="${i}" ${selected===i?'selected':''}>第 ${i} 层 · ${esc(clean(v.stat.时间天气.时间))}</option>`;}return `<div class="history"><select aria-label="选择历史楼层" data-history><option value="live" ${selected===null?'selected':''}>实时 · 最新楼层</option>${options}</select><button type="button" class="control" data-command="live">返回最新</button></div>`;}
  function render(keepFocus=false){
    const scroll=q('.body')?.scrollTop||0, previousTheme=overlayRoot.dataset.theme;
    const s=current?.stat, r=s?.角色||{}, m=meter(r), t=timeInfo(s?.时间天气?.时间), w=s?.时间天气||{}, loc=clean(s?.环境?.位置).split(/[-－]/), place=loc.pop()||'位置待定', trail=loc.join(' / ');
    const themeId=activeTheme(r), theme=THEMES[themeId]; root.dataset.theme=overlayRoot.dataset.theme=themeId;
    const level=clean(r.超现实层级)||'待定', day=esc(s?.$天数??'--');
    for(const shell of [root,overlayRoot]){shell.style.setProperty('--font-scale',String(prefs.scale/100));shell.style.setProperty('--npc-scale',String(prefs.portraitScale/100));shell.style.setProperty('--player-scale',String(prefs.playerPortraitScale/100));if(prefs.font==='auto')shell.style.removeProperty('--chosen-font');else shell.style.setProperty('--chosen-font',FONTS[prefs.font][1]);}
    const navigation=`<div class="tabs" role="tablist" aria-label="状态栏页签">${[['profile','角色'],['scene','环境'],['relations','社交'],['events','原作'],['settings','设置']].map(([id,title])=>`<button type="button" role="tab" aria-selected="${tab===id}" class="tab ${tab===id?'active':''}" data-tab="${id}"><span class="tab-label">${title}</span></button>`).join('')}</div>`;
    const top=`<div class="top"><div class="brand"><span class="logo" aria-hidden="true">${theme.mark}</span><div><strong>${theme.sub}</strong><small>${theme.en} / TERMINAL</small></div></div>${navigation}</div>`;
    const snapshotButton=`<button type="button" class="control snapshot-control ${historyOpen?'active':''}" data-command="history" aria-expanded="${historyOpen}" aria-label="选择楼层快照" title="选择楼层快照">${selected!==null?'历史':'<span class="dot"></span>实时'} ${current?'#'+current.id:''}<span class="snapshot-caret" aria-hidden="true">${historyOpen?'▾':'▴'}</span></button>`;
    const hero=s?`<div class="profile-layout"><section class="sheet identity-card"><header class="section-head"><div class="heading"><span>身份</span><small>IDENTITY</small></div></header><div class="identity-main"><button class="portrait-button" type="button" data-avatar-edit="@player" title="设置玩家头像">${portrait('@player',getUser(),'hero-portrait')}</button><div class="identity-copy"><div class="hero-name">${esc(getUser())}</div><div class="hero-identity">${esc(clean(r.当前身份)||'身份待定')}</div></div></div><div class="identity-ornament" aria-hidden="true">${theme.mark}</div></section><section class="sheet ability-card"><header class="section-head"><div class="heading"><span>能力</span><small>${r.$能力者===false?'ARCANA':'ABILITY'}</small></div><span class="ability-type">${r.$能力者===false?'魔法师':r.$能力者===true?'能力者':'类型待定'}</span></header><div class="ability-grid"><div class="ability-nature"><div class="ability-value">${ruby(r.超现实形式)}</div></div><div class="ability-rank"><div class="level">${ruby(r.超现实层级)}</div></div></div><div class="ability-progress">${progress(m)}</div></section></div>`:'';
    const weather=clean(w.天气类型)||'待定';
    const weatherGlyph=/雨|雷/.test(weather)?'☂':/雪/.test(weather)?'❄':/云|阴|雾/.test(weather)?'☁':/夜/.test(weather)?'☾':'☀';
    const overview=s?`<section class="sheet scene-summary"><div class="location-block"><header class="section-head"><div class="heading"><span>当前位置</span><small>LOCATION</small></div></header><div class="place">${esc(place)}</div><div class="trail">${esc(trail)}</div><div class="location-art" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="weather-block"><div class="weather-icon" aria-hidden="true">${weatherGlyph}</div><div><div class="weather-temperature" style="color:${weatherColor(w.温度颜色,themeId)}">${esc(clean(w.温度数值)||'--')}</div><div class="weather-condition" style="color:${weatherColor(w.天气颜色,themeId)}">${esc(weather)}</div></div></div></section>`:'';
    const entering=expanded&&(!overlayRoot.querySelector('.body')||overlayRoot.dataset.page!==tab||previousTheme!==themeId);
    const detail=expanded?`<div class="drawer">${top}${selected!==null?'<div class="note historical">历史快照</div>':''}<div class="panel"><div class="body${entering?' page-enter':''}" role="tabpanel">${tab==='settings'?settingsPanel(r,themeId):s?`${tab==='profile'?hero:''}${tab==='scene'?overview:''}${panel(s,r,m)}`:'<div class="empty">等待角色数据…</div>'}</div>${historyMarkup()}<div class="footer"><span>SCIENCE WORSHIP</span>${snapshotButton}</div></div>${notice?`<div class="note" role="status">${esc(notice)}</div>`:''}</div>`:'';
    const dock=`<button type="button" class="dock" data-command="toggle" aria-expanded="${expanded}" aria-label="${expanded?'收起':'展开'}状态栏">${portrait('@player',getUser())}<span class="dock-time"><b>${esc(t.clock)}</b><small>${esc(t.date.slice(5,10))} · D${day}</small></span><span class="dock-place"><b title="${esc(clean(s?.环境?.位置)||'位置待定')}">${s?esc(place):'等待角色数据'}</b><small>${esc(clean(w.天气类型))} ${esc(clean(w.温度数值))}</small></span><span class="dock-rank"><b title="${esc(level)}">${esc(level)}</b>${m.cap?`<span class="mini-meter"><i style="width:${m.pct}%"></i></span>`:''}</span><span class="dock-end ${selected!==null?'dock-history':''}">${selected!==null?'◷':''}<span class="dock-label">${expanded?'收起':'展开'}</span><span class="caret" aria-hidden="true">${expanded?'⌄':'⌃'}</span></span></button>`;
    root.innerHTML=dock;overlayRoot.dataset.page=tab;overlayRoot.innerHTML=detail;positionOverlay();if(expanded&&tab==='settings')queueVersionCheck();
    if(q('.body'))q('.body').scrollTop=scroll;
    if(keepFocus){const input=q('.search');input?.focus();try{input?.setSelectionRange(filter.length,filter.length);}catch(e){}}
  }
  function refresh(force=false){if(disposed)return;mount();latest=scan();if(selected!==null){current=getFloor(selected);if(!current){selected=null;current=latest;notice='原快照已不存在，已返回最新状态。';}}else current=latest;let sig;try{sig=JSON.stringify([current,latest?.id]);}catch(e){sig=String(Date.now());}if(force||signature!==sig){signature=sig;render();}}
  function schedule(delay=130){if(disposed)return;clearTimeout(timer);timer=setTimeout(()=>refresh(),delay);}
  function mount(){if(disposed)return;const form=D.getElementById('form_sheld'), input=D.getElementById('send_form'), target=form||input?.parentElement||D.getElementById('sheld')||D.body;if(!target)return;if(host.parentElement!==target)target.prepend(host);host.style.position=target===D.body?'fixed':'';if(target===D.body){host.style.bottom='0';host.style.left='0';}else{host.style.bottom='';host.style.left='';}}
  function fillAction(i){if(selected!==null)return;const action=lines(current?.stat?.$行动选项).map(clean)[i];if(!action)return;const input=D.getElementById('send_textarea')||D.querySelector('#send_form textarea');if(!input||input.disabled||input.readOnly){notice='未找到可用聊天输入框。';render();return;}const existing=input.value||'';if(existing.trim()&&existing.trim()!==action){notice='输入框已有草稿，请清空后再选择行动。';render();return;}const setter=Object.getOwnPropertyDescriptor(W.HTMLTextAreaElement.prototype,'value')?.set;if(setter&&input instanceof W.HTMLTextAreaElement)setter.call(input,action);else input.value=action;input.dispatchEvent(new W.Event('input',{bubbles:true}));input.focus();notice='已填写行动。';render();}
  // The whole card is a two-sided surface; the avatar remains an independent edit target.
  function turnRelation(card,keyboard=false){
    const key=card.dataset.relationKey;if(!key)return;
    const opened=!openRelations.has(key);
    if(opened)openRelations.add(key);else openRelations.delete(key);
    const front=card.querySelector('.relation-front'), back=card.querySelector('.relation-details'), toggle=card.querySelector('.relation-toggle');
    card.classList.toggle('is-open',opened);
    toggle.setAttribute('aria-expanded',String(opened));
    toggle.setAttribute('aria-label',(opened?'收起 ':'查看 ')+toggle.querySelector('.relname').textContent+' 的详情');
    front.inert=opened;back.inert=!opened;back.tabIndex=opened?0:-1;
    if(opened){front.setAttribute('aria-hidden','true');back.removeAttribute('aria-hidden');}
    else{front.removeAttribute('aria-hidden');back.setAttribute('aria-hidden','true');}
    if(keyboard)(opened?back:toggle).focus({preventScroll:true});
  }
  overlayRoot.addEventListener('keydown',e=>{
    const back=e.target.closest('.relation-details');
    if(back&&e.target===back&&(e.key==='Enter'||e.key===' ')){e.preventDefault();turnRelation(back.closest('.relation-card'),true);}
  });
  for(const surface of [root,overlayRoot])surface.addEventListener('click',e=>{
    const card=e.target.closest('.relation-card');
    if(card&&!e.target.closest('[data-avatar-edit]')){turnRelation(card,e.detail===0);return;}
    const b=e.target.closest('button');if(!b)return;const cmd=b.dataset.command;if(b.dataset.avatarEdit){avatarTarget=b.dataset.avatarEdit;tab='settings';notice='';render();const body=q('.body'), target=q('.portrait-manager');if(body&&target)body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-12;}else if(cmd==='clear-avatar'){delete prefs.portraits[avatarTarget];notice='头像已清除。';savePrefs();render();}else if(b.dataset.avatarScale){const n=Number(b.dataset.avatarScale),key=b.dataset.avatarScaleKind;if(['playerPortraitScale','portraitScale'].includes(key)&&[75,90,100,110,125,150].includes(n)){prefs[key]=n;savePrefs();render();}}else if(cmd==='check-version'){checkVersion();}else if(cmd==='install-version'){installVersion();}else if(cmd==='clear-update-cache'){if(!W.confirm('清除 Science Worship 远程脚本版本缓存并刷新页面？\n\n不会删除存档、自定义头像或外观设置。'))return;try{const st=W.localStorage,prefix='sw-remote:Yukari23333/science-worship-scripts@';for(let i=st.length-1;i>=0;i--){const key=st.key(i);if(key&&key.startsWith(prefix))st.removeItem(key);}}catch(_){notice='无法访问浏览器缓存存储。';render();return;}W.location.reload();}else if(cmd==='reset-look'){chosenTheme=null;try{W.localStorage.removeItem(themeKey);}catch(_){}prefs.font='auto';prefs.scale=100;prefs.portraitScale=100;prefs.playerPortraitScale=100;notice='已恢复默认外观。';savePrefs();render();}else if(b.dataset.themeChoice){chooseTheme(b.dataset.themeChoice);}else if(cmd==='themes'){themeOpen=!themeOpen;historyOpen=false;render();}else if(cmd==='auto-theme'){chosenTheme=null;themeOpen=false;try{W.localStorage.removeItem(themeKey);}catch(_){}render();}else if(cmd==='toggle'){expanded=!expanded;notice='';if(!expanded){themeOpen=false;historyOpen=false;}render();q('.dock')?.focus({preventScroll:true});}else if(cmd==='spoilers'){revealFuture=!revealFuture;render();q('[data-command=spoilers]')?.focus();}else if(cmd==='history'){historyOpen=!historyOpen;themeOpen=false;render();}else if(cmd==='live'){selected=null;historyOpen=false;notice='';refresh(true);}else if(b.dataset.tab){tab=b.dataset.tab;notice='';render();q('.body')?.scrollTo(0,0);}else if(b.dataset.action!==undefined){fillAction(Number(b.dataset.action));}});
  for(const surface of [root,overlayRoot])surface.addEventListener('change',e=>{if(e.target.matches('[data-avatar-file]')){uploadPortrait(e.target.files?.[0]);}else if(e.target.matches('[data-avatar-target]')){avatarTarget=e.target.value;render();}else if(e.target.matches('[data-pref]')){const k=e.target.dataset.pref,v=e.target.value;if(k==='font'&&Object.hasOwn(FONTS,v))prefs.font=v;else if(k==='scale'&&[90,100,110,120].includes(Number(v)))prefs.scale=Number(v);savePrefs();render();q('[data-pref="'+k+'"]')?.focus();}else if(e.target.matches('[data-history]')){selected=e.target.value==='live'?null:Number(e.target.value);notice='';refresh(true);}});
  for(const surface of [root,overlayRoot])surface.addEventListener('input',e=>{if(e.target.matches('.search')){filter=e.target.value;const temp=D.createElement('div');temp.innerHTML=relationList(current?.stat?.角色);q('.relations')?.replaceWith(temp.querySelector('.relations'));const count=q('.relation-count');if(count)count.replaceWith(temp.querySelector('.relation-count'));}});
  function listen(event,fn){if(!event||typeof eventOn!=='function')return;try{const handle=eventOn(event,fn);subscriptions.push(()=>{try{if(typeof handle?.stop==='function')handle.stop();else if(typeof handle?.unsubscribe==='function')handle.unsubscribe();else if(typeof handle==='function')handle();else if(typeof eventRemoveListener==='function')eventRemoveListener(event,fn);}catch(e){}});}catch(e){console.warn('[Science Worship] listener',event,e);}}
  function destroy(){if(disposed)return;disposed=true;clearTimeout(timer);clearInterval(retry);observer?.disconnect();subscriptions.splice(0).forEach(fn=>fn());window.removeEventListener('pagehide',destroy);if(geometryFrame)W.cancelAnimationFrame(geometryFrame);sizeObserver?.disconnect();W.removeEventListener('resize',queueGeometry);W.removeEventListener('scroll',queueGeometry,true);viewport?.removeEventListener('resize',queueGeometry);viewport?.removeEventListener('scroll',queueGeometry);D.removeEventListener('keydown',escapeDrawer);D.removeEventListener('click',outsideDrawer,true);overlayHost.remove();host.remove();if(W[KEY]?.destroy===destroy){delete W[KEY];notifyVersionUI();}}
  W[KEY]={destroy,refresh:()=>refresh(true),versionUI:{markup:updateMarkup,check:checkVersion,install:installVersion,autoCheck:()=>queueVersionCheck(true)}};notifyVersionUI();window.addEventListener('pagehide',destroy,{once:true});
  mount();D.body.append(overlayHost);render();
  if(typeof tavern_events!=='undefined'){
    ['MESSAGE_RECEIVED','MESSAGE_UPDATED','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED','CHARACTER_MESSAGE_RENDERED','GENERATION_ENDED'].forEach(k=>listen(tavern_events[k],()=>schedule()));
    listen(tavern_events.CHAT_CHANGED,()=>{selected=null;latest=current=null;historyOpen=false;themeOpen=false;revealFuture=false;expanded=false;tab='profile';openRelations.clear();avatarTarget='@player';filter='';notice='';signature='';render();schedule(250);});
  }
  // Observe only for remounting when Tavern rebuilds the chat form; variable reads remain event-driven.
  observer=new W.MutationObserver(()=>{if(!host.isConnected||host.parentElement===D.body&&D.getElementById('form_sheld')){mount();queueGeometry();}if(!overlayHost.isConnected&&expanded)queueGeometry();});
  if(D.body)observer.observe(D.body,{childList:true,subtree:true});
  try{if(typeof waitGlobalInitialized==='function')await waitGlobalInitialized('Mvu');}catch(e){console.warn('[Science Worship] MVU initialization',e);}
  if(disposed)return;
  if(typeof Mvu!=='undefined'){['VARIABLE_INITIALIZED','VARIABLE_UPDATE_ENDED'].forEach(k=>listen(Mvu.events?.[k],()=>schedule()));}
  refresh(true);
  // Short startup retry only, covers initialization order without continuous polling.
  let tries=0;retry=setInterval(()=>{if(disposed||current||++tries>=12){clearInterval(retry);return;}refresh();},500);
  console.info('[Science Worship] Terminal V7.7 design preview ready',preview?'preview':'Tavern Helper');
})();
// Science Worship remote end
