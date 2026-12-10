(() => {
  'use strict';
  const base='https://cdn.emulatorjs.org/4.2.3/data/';
  const integrity='sha384-CwARP2ej7UlPGk5E0IPt89lxjdb3t7zStyLR6PL7Sg4xzHSrvXh/R4vbb4PrSv6U';
  const $=id=>document.getElementById(id);
  let pending=0, selected=null, objectUrl=null, timer=null, loading=false;
  const safeAscii=bytes=>String.fromCharCode(...bytes).replace(/\0.*$/s,'').replace(/[^\x20-\x7e]/g,'').trim();
  function status(id,message,error=false){
    const el=$(id);el.textContent=message;el.dataset.state=error?'error':'ok';
  }
  async function inspect(file){
    if(!/\.nds$/i.test(file.name))throw Error('Pick an unzipped .nds file, not a ZIP, save, or BIOS file.');
    if(file.size<4096||file.size>512*1024*1024)throw Error('The file is outside the Nintendo DS cartridge size range.');
    const bytes=new Uint8Array(await file.slice(0,512).arrayBuffer());
    const d=new DataView(bytes.buffer);
    const hasARM9=d.getUint32(0x20,true)>=512 && d.getUint32(0x2c,true)>0 && d.getUint32(0x20,true)+d.getUint32(0x2c,true)<=file.size;
    const hasARM7=d.getUint32(0x30,true)>=512 && d.getUint32(0x3c,true)>0 && d.getUint32(0x30,true)+d.getUint32(0x3c,true)<=file.size;
    if(!hasARM9||!hasARM7)throw Error('This file doesn’t have a readable DS cartridge header.');
    const code=safeAscii(bytes.subarray(12,16));
    const title=/^ADA[A-Z0-9]$/.test(code)?'Pokémon Diamond':safeAscii(bytes.subarray(0,12))||file.name.replace(/\.nds$/i,'');
    // This stable, per-ROM key uses header bytes and length; no file is sent for identification.
    let id=file.size>>>0;
    for(const x of bytes)id=Math.imul(id^x,16777619)>>>0;
    return {file,title,code,id};
  }
  $('rom').addEventListener('change',async e=>{
    const ticket=++pending;selected=null;$('launch').disabled=true;
    const file=e.target.files?.[0];
    if(!file){status('file-note','No cartridge selected.');return}
    status('file-note','Checking the cartridge header…');
    try{
      const result=await inspect(file);
      if(ticket!==pending)return;
      selected=result;
      status('file-note',result.title+' · '+(file.size/1024/1024).toFixed(1)+' MB · ready to launch');
      $('launch').disabled=false;
    }catch(err){if(ticket===pending)status('file-note',err.message,true)}
  });
  $('launch').addEventListener('click',()=>{
    if(!selected||loading)return;
    loading=true;
    const {file,title,id}=selected;
    objectUrl=URL.createObjectURL(file);
    $('setup').hidden=true;$('player-panel').hidden=false;
    document.body.classList.add('active');
    $('cart').textContent=title;
    Object.assign(window,{
      EJS_player:'#game',EJS_core:'melonds',EJS_pathtodata:base,EJS_gameUrl:objectUrl,
      EJS_gameName:title,EJS_gameID:id,EJS_threads:false,EJS_startOnLoaded:true,
      EJS_disableAutoLang:false,EJS_language:'en-US',EJS_color:'#90d2ff',
      EJS_onGameStart:()=>{
        clearTimeout(timer);
        status('progress','Running locally. Save in-game and export a backup when you finish.');
        document.body.dataset.emulator='running';
      }
    });
    const loader=document.createElement('script');
    loader.src=base+'loader.js';loader.integrity=integrity;loader.crossOrigin='anonymous';
    loader.onerror=()=>{
      clearTimeout(timer);
      status('progress','The emulator could not download. Close the player and try again with an internet connection.',true);
    };
    timer=setTimeout(()=>status('progress','The emulator is still loading. If it doesn’t start, try a desktop browser or close the player and retry.',true),45000);
    document.head.append(loader);
  });
  $('back').addEventListener('click',()=>location.reload());
  window.addEventListener('pagehide',e=>{if(objectUrl&&!e.persisted)URL.revokeObjectURL(objectUrl)});
})();
