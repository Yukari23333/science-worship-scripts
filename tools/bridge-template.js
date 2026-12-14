// Compatibility bridge for existing 1.0.x remote loaders.
// This module acknowledges the original loader, then transfers ownership in a later task.
(function(){
'use strict';
const W=(()=>{try{return window.parent?.SillyTavern?.getContext?window.parent:window}catch(_){return window}})();
const name=__FILE__, opening=name==='opening.js';
const KEY=opening?'__SW_ORIGIN_ARCHIVE__':'__SCIENCE_WORSHIP_TERMINAL_V1__',PLUGIN=opening?'__SW_OPENING_PLUGIN__':'__SW_STATUS_PLUGIN__';
if(W[KEY])return;
const previous=W[PLUGIN];let timer=null,dead=false,handoff=false;
const facade={bridgeVersion:'1.0.15',destroy(){if(handoff||dead)return;dead=true;if(timer!==null)W.clearTimeout(timer);if(W[KEY]===facade)delete W[KEY]}};
W[KEY]=facade;
function activate(){
__COMPAT_LOADER__
}
timer=W.setTimeout(()=>{
  if(dead||W[KEY]!==facade||W[PLUGIN]!==previous){facade.destroy();return}
  handoff=true;
  try{
    // Outer 1.0.x loader has now recorded this facade as its owned instance.
    if(previous&&typeof previous.destroy==='function')previous.destroy();
    if(W[KEY]===facade)delete W[KEY];
    if(W[PLUGIN]===previous&&previous)delete W[PLUGIN];
    if(W[KEY]||W[PLUGIN])throw Error('another plugin is active');
    activate();
  }catch(e){console.error('[SW compatibility bridge]',e)}
  finally{handoff=false;dead=true}
},50);
})();
