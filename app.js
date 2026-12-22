'use strict';
const $ = id => document.getElementById(id);
const groups = {
  eve:'Christmas Eve · Light gospel',dec20:'Christmas · Dec 20',dec17:'Christmas · Dec 17',
  dec13:'Christmas · Dec 13',dec10:'Christmas · Dec 10',dec3:'December 3',
  thanks:'Night of Giving Thanks',gospel:'Gospel shuffle',worship:'Worship charts'
};
const art = {
  eve:['#dcece7','#206c5f','M12 2l-5 7h3l-5 6h3l-5 5h18l-5-5h3l-5-6h3zM12 20v2'],
  thanks:['#f7ead5','#975818','M3 21L16 8M6 18Q2 16 3 11q5 2 3 7 5 4 8 0l-8 0M10 14Q6 12 7 7q5 2 3 7 5 4 8 0zM14 10q-4-3-3-7 5 2 3 7 5 4 8 0zM15 9q-1-6 6-7-1 7-6 7'],
  christmas:['#e3e9f6','#51628c','M12 1l2 8 8 3-8 2-2 9-2-9-8-2 8-3zM5 4l1.5 1.5M19 4l-1.5 1.5M5 20l1.5-1.5M19 20l-1.5-1.5'],
  worship:['#e2eddf','#41693e','M2 17h20M4 21h16M6 17a6 6 0 0 1 12 0M12 3v4M3 7l3 3M21 7l-3 3'],
  gospel:['#f4e4dd','#a44831','M7 17V5l12-2v12M7 9l12-2M7 17q0-4-5-1-2 5 3 4 2 0 2-3M19 15q0-4-5-1-2 5 3 4 2 0 2-3']
};
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const normal = s => s.toLowerCase().replaceAll('♭','b').replaceAll('♯','#').replace(/[^a-z0-9#]/g,'');
const tones = r => r.key.split(/ → | \/ /);
const singles = library.filter(r=>!r.book);
$('stats').textContent = new Set(singles.map(r=>r.title)).size+' songs · '+singles.length+' arrangements · '+(library.length-singles.length)+' set books';
for(const [id,title] of Object.entries(groups)) $('group').add(new Option(title,id));
for(const k of [...new Set(singles.flatMap(tones))].sort()) $('tone').add(new Option(k,k));
let favorites = new Set(), favOnly=false, tab='songs', access=null, pending=null, urls=[], epoch=0, wide=false;
try { favorites = new Set(JSON.parse(localStorage.getItem('worship-songbook-stars-v1')||'[]')); } catch {}
function render(){
  $('access').innerHTML=icon(access?'lock':'key')+(access?'Lock charts':'Personal access');
  $('access').ariaLabel=access?'Lock personal charts':'Personal access';
  $('all').ariaPressed=String(!favOnly);
  $('fav').ariaPressed=String(favOnly);
  $('notice').textContent=remembered?'Access saved in this browser. Lock charts to forget this device.':access?'Personal charts are open in this tab only.':'A lock marks charts that need personal access.';
  for(const b of $('types').children) b.ariaPressed=String(b.dataset.tab===tab);
  const q=normal($('query').value), group=$('group').value, key=$('tone').value;
  const rows=library.filter(r=>(!favOnly||favorites.has(r.id))&&
    (!group||group===r.group)&&(!key||tones(r).includes(key))&&
    (tab==='books'?r.book:!r.book&&(tab!=='open'||r.open))&&
    normal([r.title,groups[r.group],r.key,r.note,r.rev].join(' ')).includes(q));
  if(!group) rows.sort((a,b)=>a.title.localeCompare(b.title,'en',{ignorePunctuation:true}));
  $('count').textContent=rows.length+(rows.length===1?' result':' results');
  const list=$('list');
  list.replaceChildren();
  if(!rows.length){
    list.innerHTML='<div class="empty"><h2>'+(favOnly&&!favorites.size?'No favorites yet':'No matches')+'</h2><p>'+(favOnly&&!favorites.size?'Use the star beside a chart to save it on this device.':'Try another title, collection, or key.')+'</p></div>';
  }
  for(const r of rows){
    const row=document.createElement('div');
    row.className='row';
    const [bg,ink,d]=art[r.group]||art.christmas;
    const locked=!r.open&&!access;
    row.innerHTML='<span class="tile" aria-hidden="true">'+(r.book?icon('book'):'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>')+'</span>'+
      '<button class="detail"><span class="title"></span><span class="sub"></span></button>'+
      '<span class="pitch"></span><div class="btns"></div><button class="icon star">'+icon('star')+'</button>';
    row.style.setProperty('--tile',bg);
    row.style.setProperty('--accent',ink);
    row.querySelector('.title').textContent=r.title;
    row.querySelector('.sub').textContent=groups[r.group]+' · '+r.rev+(r.note.includes('Chords only')?' · Chords only':'');
    row.querySelector('.pitch').textContent=r.key;
    row.querySelector('.detail').onclick=()=>request(r,'Nashville');
    for(const format of Object.keys(r.formats)){
      const button=document.createElement('button');
      button.className='outline';
      button.innerHTML=(locked?icon('lock'):'')+format;
      button.ariaLabel=(locked?'Unlock ':'Open ')+r.title+' · '+format+' · '+r.rev;
      button.onclick=()=>request(r,format);
      row.querySelector('.btns').append(button);
    }
    const star=row.querySelector('.star');
    star.ariaLabel='Favorite '+r.title+' '+r.rev;
    star.ariaPressed=String(favorites.has(r.id));
    star.onclick=()=>{
      if(favorites.has(r.id)) favorites.delete(r.id); else favorites.add(r.id);
      try{localStorage.setItem('worship-songbook-stars-v1',JSON.stringify([...favorites]))} catch {}
      star.ariaPressed=String(favorites.has(r.id));
      if(favOnly)render();
    };
    list.append(row);
  }
}
function reset(){
  for(const id of ['query','group','tone']) $(id).value='';
  tab='songs'; favOnly=false; render(); scrollTo(0,0);
}
$('clear').onclick=reset;
$('all').onclick=reset;
$('fav').onclick=()=>{reset();favOnly=true;render()};
$('query').oninput=render;
$('tone').onchange=render;
$('group').onchange=render;
for(const button of $('types').children) button.onclick=()=>{tab=button.dataset.tab; if(tab==='books')$('tone').value=''; render()};
async function loadFile(name,key){
  const result=await fetch('charts/'+name);
  if(!result.ok) throw Error('Fetch failed');
  const bytes=new Uint8Array(await result.arrayBuffer());
  if(!name.endsWith('.bin'))return bytes;
  return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),
    additionalData:new TextEncoder().encode(name.slice(0,-4))},key,bytes.slice(12));
}
let remembered=false, accessEpoch=0, messageTimer;
function message(text){
  clearTimeout(messageTimer);
  $('status').textContent=text;
  $('status').hidden=false;
  messageTimer=setTimeout(()=>{$('status').hidden=true},6500);
}
// Persist only the non-extractable decryption key, never the private URL or code.
function savedKey(action,key){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('worship-songbook-access',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('keys');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      try{
        const tx=db.transaction('keys',action==='get'?'readonly':'readwrite');
        const store=tx.objectStore('keys');
        const req=action==='put'?store.put(key,'charts'):store[action]('charts');
        tx.oncomplete=()=>resolve(req.result);
        tx.onabort=()=>reject(tx.error);
      }catch(err){reject(err)}
      finally{db.close()}
    };
  });
}
function promptAccess(next){
  pending=next; $('error').textContent=''; $('code').value='';
  $('remember').checked=true;
  $('unlock').showModal(); $('code').focus();
}
$('access').onclick=()=>{
  if(!access)return promptAccess(null);
  $('lockError').textContent='';
  $('forget').showModal();
};
$('keep').onclick=()=>$('forget').close();
$('cancel').onclick=()=>$('unlock').close();
$('unlock').onclose=()=>{$('code').value=''};
function lockHere(){
  accessEpoch++;
  access=null;remembered=false;pending=null;
  $('viewer').close();clearChart();
  $('forget').close();$('unlock').close();
  render();message('Personal charts locked.');
}
const lockSignal='worship-songbook-lock-v1';
window.addEventListener('storage',e=>{if(e.key===lockSignal)lockHere()});
$('remove').onclick=async()=>{
  try{await savedKey('delete')}
  catch{
    if(remembered){
      $('lockError').textContent='Could not remove saved access. Retry or clear site data in your browser.';
      return;
    }
  }
  lockHere();
  try{localStorage.setItem(lockSignal,String(Date.now()))}catch{}
};
async function restore(){
  const ticket=++accessEpoch;
  let key;
  try{key=await savedKey('get')}catch{return}
  if(ticket!==accessEpoch)return;
  if(key && key.type==='secret' && !key.extractable && key.algorithm.name==='AES-GCM'){
    remembered=true;
    access=key;
    $('unlock').close();
    render();
    if(pending)request(...pending);
    pending=null;
  }else if(remembered)lockHere();
}
async function unlock(value,save){
  const ticket=++accessEpoch;
  try{
    const code=value.trim().split('#access=').pop();
    if(!/^[A-Za-z0-9_-]{22}$/.test(code)) throw Error();
    const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'=='),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
    const result=await loadFile('check.bin',key);
    if(new TextDecoder().decode(result)!=='songbook-v1')throw Error();
    if(ticket!==accessEpoch)return;
    let saved=false;
    if(save){
      try{
        await savedKey('put',key);
        saved=!!(await savedKey('get'));
      }catch{}
    }
    if(ticket!==accessEpoch)return;
    access=key;
    remembered=saved;
    $('unlock').close();render();
    message(saved?'Access saved in this browser. Use Lock charts to forget it.':
      save?'Charts open for this tab only. Browser storage is unavailable.':'Charts open for this tab only.');
    if(pending)request(...pending);
    pending=null;
  }catch{
    if(ticket!==accessEpoch)return;
    if(!$('unlock').open)promptAccess(null);
    $('error').textContent='Could not unlock. Check your private link and internet connection.';
  }
}
$('login').onsubmit=e=>{e.preventDefault();unlock($('code').value,$('remember').checked)};
function clearChart(){
  epoch++;
  $('pages').replaceChildren();
  $('pdf').removeAttribute('href');
  for(const u of urls)URL.revokeObjectURL(u);
  urls=[];
}
function layout(){
  $('pages').classList.toggle('wide',wide);
  $('spread').ariaPressed=String(wide);
  $('spread').ariaLabel=wide?'Use one page':'Use two pages';
  $('spread').querySelector('span').textContent=wide?'One page':'Two pages';
}
$('spread').onclick=()=>{wide=!wide;layout()};
$('exit').onclick=()=>$('viewer').close();
$('viewer').onclose=clearChart;
function request(r,format){
  if(!r.open&&!access){promptAccess([r,format]);return}
  clearChart();
  const token=epoch;
  const files=r.formats[format];
  $('song').textContent=r.title;
  $('edition').textContent=[r.key,groups[r.group],r.rev,r.note].filter(Boolean).join(' · ');
  $('formats').replaceChildren();
  for(const name of Object.keys(r.formats)){
    const b=document.createElement('button');
    b.textContent=name;b.ariaPressed=String(name===format);
    b.onclick=()=>request(r,name);
    $('formats').append(b);
  }
  $('spread').hidden=files.length<3;
  const pages=$('pages');
  if(!$('viewer').open)$('viewer').showModal();
  layout();
  if(files.length<3)pages.classList.remove('wide');
  pages.scrollTop=0;pages.focus();$('pdf').hidden=true;
  files.forEach(async(name,index)=>{
    let page;
    if(index){
      page=document.createElement('div');
      page.textContent='Loading page '+index+'…';
      pages.append(page);
    }
    try{
      let url='charts/'+name;
      if(!r.open){
        const raw=await loadFile(name,access);
        if(token!==epoch)return;
        url=URL.createObjectURL(new Blob([raw],{type:index?'image/webp':'application/pdf'}));
        urls.push(url);
      }
      if(!index){$('pdf').href=url;$('pdf').hidden=false;return}
      const image=new Image();
      image.alt=r.title+' · '+format+' · Page '+index;
      image.src=url;
      await image.decode();
      if(token===epoch)page.replaceChildren(image);
    }catch{
      if(token!==epoch)return;
      if(index)page.textContent='Page unavailable. Try the PDF or reopen this chart.';
      else $('edition').textContent+=' · PDF unavailable. Please retry.';
    }
  });
}
function startAccess(){
  const link=location.hash;
  if(link.startsWith('#access=')){
    history.replaceState(null,'',location.pathname+location.search);
    unlock(link,true);
  }else restore();
}
window.addEventListener('hashchange',startAccess);
window.addEventListener('pageshow',event=>{if(event.persisted)restore()});
render();
startAccess();
document.querySelector('.brand').onclick=e=>{e.preventDefault();reset()};
