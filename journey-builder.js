(()=>{'use strict';
const journeyData=window.MERCURY_JOURNEYS||[];
const catalog=window.MERCURY_PLAYLISTS||[];
const STORAGE_KEY='mercury-music-journey-map-v1';
const labels={
  ignition:'Ignition',morning:'Morning',midday:'Midday','second-wind':'Second wind',
  homeward:'Homeward','after-hours':'After-hours','starting-state':'Starting state',
  bridge:'Bridge',destination:'Destination'
};
const descriptions={
  'days-passage':'An optional arc for the day. Set the soundtrack stage by stage; it does not run on a clock.',
  'change-state':'You choose where you are and where you want to head. A bridge can ease the shift, but music makes no guarantees.',
  'undefined':'For an unexpected moment. Let the current album filters guide a shuffle, or explore the collection yourself.'
};
const style=document.createElement('style');
style.textContent=`
.journey-panel{border-color:#75664a}
.journey-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.journey-top h2{margin:0 0 7px}
.journey-tabs,.journey-stages{display:flex;gap:8px;overflow:auto;padding:10px 0;scrollbar-width:thin}
.journey-tab[aria-selected="true"],.journey-stage[aria-pressed="true"]{background:var(--gold);border-color:var(--gold);color:#151515}
.journey-copy{color:var(--muted);font-size:.9rem;line-height:1.5;margin:4px 0 12px}
.journey-builder{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:end;gap:10px;margin-top:12px}
.journey-builder label{margin:0}
.journey-builder select{margin-top:6px}
.journey-list{display:grid;gap:8px;margin:14px 0}
.journey-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:8px;background:#171c2a;border:1px solid var(--line);border-radius:12px;padding:10px}
.journey-row strong,.journey-row small{display:block}
.journey-row small{color:var(--muted);margin-top:3px}
.journey-row a{color:var(--gold);font-weight:700;text-decoration:none}
.journey-empty{color:var(--muted);font-size:.88rem;margin:14px 0}
.journey-note{min-height:1.4em;color:var(--muted);font-size:.85rem;line-height:1.45}
.journey-small{color:var(--muted);font-size:.8rem;line-height:1.45}
.journey-tools{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.listen-feedback{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}
.listen-feedback .actions{margin-top:8px}
@media(max-width:560px){.journey-builder{grid-template-columns:1fr}.journey-row{grid-template-columns:1fr auto}.journey-row a{grid-column:1/-1}.journey-row button{grid-column:2}.journey-builder .gold{width:100%}}
`;
document.head.append(style);
const section=document.createElement('section');
section.className='panel journey-panel';
section.id='journeyBuilder';
section.setAttribute('aria-labelledby','journeyTitle');
const top=document.createElement('div');top.className='journey-top';
const titleWrap=document.createElement('div');
const title=document.createElement('h2');title.id='journeyTitle';title.textContent='🧭 Listening journeys';
const intro=document.createElement('p');intro.className='journey-copy';intro.textContent='Shape a path through music without turning a moment into a permanent rating.';
titleWrap.append(title,intro);top.append(titleWrap);section.append(top);
const tabs=document.createElement('div');tabs.className='journey-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Choose a listening journey');section.append(tabs);
const desc=document.createElement('p');desc.className='journey-copy';desc.id='journeyDescription';section.append(desc);
const detail=document.createElement('div');detail.id='journeyDetail';section.append(detail);
const notice=document.createElement('p');notice.id='journeyNotice';notice.className='journey-note';notice.setAttribute('role','status');section.append(notice);
const main=document.querySelector('main');
const firstSection=document.querySelector('.sectionhead');
if(main&&firstSection)main.insertBefore(section,firstSection);
let active=journeyData[0]?.id||'days-passage';
let activeStage='';
function loadMaps(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');return value&&typeof value==='object'?value:{}}catch(e){return {}}}
function saveMaps(value){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(value));return true}catch(e){notice.textContent='This browser could not save the map. You can still explore without saving it.';return false}}
let maps=loadMaps();
const pretty=id=>labels[id]||String(id||'').replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
function getJourney(){return journeyData.find(j=>j.id===active)||journeyData[0]}
function stageNames(j){return Array.isArray(j?.stages)?j.stages:[]}
function setNotice(text){notice.textContent=text}
function renderTabs(){
  tabs.replaceChildren();
  journeyData.forEach(j=>{
    const button=document.createElement('button');button.type='button';button.className='journey-tab';
    button.setAttribute('role','tab');button.setAttribute('aria-selected',String(j.id===active));button.textContent=j.title;
    button.addEventListener('click',()=>{active=j.id;activeStage='';setNotice('');render()});
    tabs.append(button);
  });
}
function mapFor(id){return Array.isArray(maps[id])?maps[id]:[]}
function renderRows(j){
  const list=document.createElement('div');list.className='journey-list';list.setAttribute('aria-label','Mapped playlists');
  const refs=mapFor(j.id);
  const valid=refs.map((ref,index)=>({ref,index,playlist:catalog.find(p=>p.url===ref.playlistKey)})).filter(x=>x.playlist);
  if(!valid.length){const empty=document.createElement('p');empty.className='journey-empty';empty.textContent='No playlists mapped yet. Add music from the existing catalog below.';list.append(empty);return list}
  valid.forEach(item=>{
    const row=document.createElement('div');row.className='journey-row';
    const text=document.createElement('div');const name=document.createElement('strong');name.textContent=item.playlist.title||'Untitled playlist';
    const stage=document.createElement('small');stage.textContent=pretty(item.ref.stage);text.append(name,stage);
    const link=document.createElement('a');link.href=item.playlist.url;link.target='_blank';link.rel='noopener';link.textContent='Open playlist ↗';
    const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+(item.playlist.title||'playlist')+' from '+pretty(item.ref.stage));
    remove.addEventListener('click',()=>{maps[j.id]=mapFor(j.id).filter((_,i)=>i!==item.index);saveMaps(maps);setNotice('Removed from this journey. The playlist remains in your catalog.');renderDetail(j)});
    row.append(text,link,remove);list.append(row);
  });
  return list;
}
function renderDetail(j){
  detail.replaceChildren();
  desc.textContent=descriptions[j.id]||'Choose a direction; you can change it at any time.';
  const stages=stageNames(j);
  if(j.id==='undefined'){
    const p=document.createElement('p');p.className='journey-copy';p.textContent='A shuffle uses only the album results that match your current filters. It does not record what you skip or replay.';
    const actions=document.createElement('div');actions.className='journey-tools';
    const surprise=document.createElement('button');surprise.type='button';surprise.className='gold';surprise.textContent='Surprise me from these results';
    surprise.addEventListener('click',()=>document.getElementById('shuffle')?.click());
    const browse=document.createElement('button');browse.type='button';browse.textContent='Browse the catalog';
    browse.addEventListener('click',()=>document.getElementById('gallery')?.scrollIntoView({behavior:'smooth',block:'start'}));
    actions.append(surprise,browse);detail.append(p,actions);return;
  }
  if(!stages.length){const p=document.createElement('p');p.className='journey-empty';p.textContent='This journey has no stages yet.';detail.append(p);return}
  if(!stages.includes(activeStage))activeStage=stages[0];
  if(j.id==='change-state'){
    const current=document.getElementById('from');const desired=document.getElementById('to');
    const p=document.createElement('p');p.className='journey-copy';
    p.textContent='Use the direction controls above to set your starting point and destination. Then map music to the stages below if you want a playlist bridge.';
    const button=document.createElement('button');button.type='button';button.textContent='Open direction controls';
    button.addEventListener('click',()=>{current?.scrollIntoView({behavior:'smooth',block:'center'});current?.focus()});
    detail.append(p,button);
  }
  const stageBar=document.createElement('div');stageBar.className='journey-stages';stageBar.setAttribute('aria-label','Journey stages');
  stages.forEach(s=>{const b=document.createElement('button');b.type='button';b.className='journey-stage';b.textContent=pretty(s);b.setAttribute('aria-pressed',String(s===activeStage));b.addEventListener('click',()=>{activeStage=s;setNotice('');renderDetail(j)});stageBar.append(b)});
  detail.append(stageBar);
  const form=document.createElement('div');form.className='journey-builder';
  const stageLabel=document.createElement('label');stageLabel.textContent='Stage';
  const stageSelect=document.createElement('select');stageSelect.setAttribute('aria-label','Choose stage');
  stages.forEach(s=>{const o=document.createElement('option');o.value=s;o.textContent=pretty(s);stageSelect.append(o)});stageSelect.value=activeStage;stageSelect.addEventListener('change',()=>{activeStage=stageSelect.value;renderDetail(j)});
  stageLabel.append(stageSelect);
  const playlistLabel=document.createElement('label');playlistLabel.textContent='Playlist from your catalog';
  const playlistSelect=document.createElement('select');playlistSelect.setAttribute('aria-label','Choose a playlist from your catalog');
  const available=catalog.filter(p=>p.url);
  const first=document.createElement('option');first.value='';first.textContent=available.length?'Choose a playlist':'No linked playlists yet';playlistSelect.append(first);
  available.forEach(p=>{const o=document.createElement('option');o.value=p.url;o.textContent=(p.title||'Untitled')+' · '+(p.category||'Playlist');playlistSelect.append(o)});
  playlistLabel.append(playlistSelect);
  const add=document.createElement('button');add.type='button';add.className='gold';add.textContent='Add to journey';
  add.addEventListener('click',()=>{if(!playlistSelect.value){setNotice('Choose a playlist first.');return}if(mapFor(j.id).some(x=>x.playlistKey===playlistSelect.value)){setNotice('That playlist is already in this journey. Remove it before placing it elsewhere.');return}maps[j.id]=mapFor(j.id).concat([{stage:stageSelect.value,playlistKey:playlistSelect.value}]);if(saveMaps(maps)){setNotice('Added. This journey map is saved only in this browser; your playlist catalog is unchanged.');renderDetail(j)}});
  form.append(stageLabel,playlistLabel,add);detail.append(form,renderRows(j));
  const controls=document.createElement('div');controls.className='journey-tools';
  const clear=document.createElement('button');clear.type='button';clear.textContent='Clear this journey map';
  clear.addEventListener('click',()=>{if(!mapFor(j.id).length){setNotice('This journey has no saved map to clear.');return}if(window.confirm('Clear this journey map from this browser? The playlist catalog will stay untouched.')){delete maps[j.id];saveMaps(maps);setNotice('Journey map cleared from this browser.');renderDetail(j)}});
  controls.append(clear);detail.append(controls);
}
function render(){renderTabs();const j=getJourney();if(j)renderDetail(j)}
render();
const player=document.getElementById('player');
if(player&&!player.querySelector('.listen-feedback')){
 const box=document.createElement('div');box.className='listen-feedback';
 const label=document.createElement('p');label.className='journey-small';label.textContent='A skip is not a dislike; replay is not a permanent preference. These choices are not saved.';
 const actions=document.createElement('div');actions.className='actions';
 const wrong=document.createElement('button');wrong.type='button';wrong.textContent='Wrong moment';
 wrong.addEventListener('click',()=>{player.classList.remove('active');const from=document.getElementById('from');from?.scrollIntoView({behavior:'smooth',block:'center'});from?.focus();setNotice('Wrong moment noted for this session only. Nothing was saved as a dislike.')});
 const often=document.createElement('button');often.type='button';often.textContent='Heard it too often';
 often.addEventListener('click',()=>{document.getElementById('next')?.click();setNotice('Moving on for this session. No lasting preference was saved.')});
 const next=document.createElement('button');next.type='button';next.textContent='Next chapter';
 next.addEventListener('click',()=>document.getElementById('next')?.click());
 actions.append(wrong,often,next);box.append(label,actions);player.append(box);
}
})();