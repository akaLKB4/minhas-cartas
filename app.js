'use strict';{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const cmp=new Intl.Collator('pt-BR',{numeric:true}).compare,KEY='minhas-cartas';
let DB,C=[],byId=new Map,own={},mode='r',workerOk=null;
try{own=JSON.parse(localStorage.getItem(KEY))||{};mode=localStorage.getItem(KEY+'-ordem')||'r'}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(own))}catch{toast('Não consegui salvar: armazenamento cheio')}};

// ---------- lista ----------
const img=(c,big)=>(c.u===0?`https://images.pokemontcg.io/${c.sid}/${encodeURIComponent(c.num)}${big?'_hires':''}.png`:typeof c.u==='string'?`https://assets.tcgdex.net/en/${c.u}/${big?'high':'low'}.webp`:c.u[big?1:0])+(own[c.id]?'#c':'');
const art=(c,big)=>`<span class="art">${esc(c.name)}${c.u[1]===''?'':`<img src="${esc(img(c))}" alt="" loading="${big?'eager':'lazy'}" decoding="async">`}${big&&c.u[1]!==''?`<img src="${esc(img(c,1))}" alt="${esc(c.name)}">`:''}</span>`;
const tile=(c,cur,have)=>`<button class="card" data-id="${esc(c.id)}"${cur?' aria-current="true"':''}>${art(c)}${own[c.id]?.q>(have?0:1)?`<span class="qty">×${own[c.id].q}</span>`:''}<b>${esc(c.name)}</b><em>${esc(c.num)} · ${esc(c.set)}</em></button>`;
const byName=(a,b)=>cmp(a.sp,b.sp)||cmp(a.name,b.name)||a.si-b.si||cmp(a.num,b.num);
const section=(t,l)=>`<h2>${esc(t)}<small>${l.reduce((n,c)=>n+(own[c.id]?.q||0),0)||''}</small></h2><div class="grid">${l.map(c=>tile(c)).join('')}</div>`;
const hits=q=>{const w=norm(q).split(/\s+/).filter(Boolean);return c=>w.every(x=>c.key.includes(x))};
function draw(){
  if(!DB)return;
  const mine=Object.keys(own).map(k=>byId.get(k)).filter(Boolean),q=$('q').value.trim();
  const n=mine.reduce((s,c)=>s+own[c.id].q,0);
  $('count').textContent=n?`${n} ${n>1?'cartas':'carta'}, ${mine.length} ${mine.length>1?'diferentes':'diferente'}`:'Nenhuma carta ainda';
  $('byR').setAttribute('aria-pressed',mode==='r');$('byA').setAttribute('aria-pressed',mode==='a');
  const l=(q?mine.filter(hits(q)):mine).sort(byName),g=new Map;
  for(const c of l){const k=mode==='r'?c.r:(norm(c.sp)[0]||'#').toUpperCase();(g.get(k)||g.set(k,[]).get(k)).push(c)}
  const keys=[...g.keys()].sort(mode==='r'?(a,b)=>a-b:cmp);
  let h=keys.map(k=>section(mode==='r'?DB.rarities[k]:k,g.get(k))).join('');
  if(q){
    const o=q.length>1?C.filter(c=>!own[c.id]).filter(hits(q)).sort((a,b)=>byName(a,b)).slice(0,60):[];
    if(!l.length)h=`<p class="mute">Nenhuma carta sua com “${esc(q)}”.</p>`;
    if(o.length)h+=`<h2>Adicionar do catálogo</h2><div class="grid">${o.map(c=>tile(c)).join('')}</div>${o.length===60?'<p class="mute">Mostrando 60. Digite também a coleção ou o número para refinar.</p>':''}`;
  }else if(!mine.length)h=`<div class="empty"><div class="fan"><i></i><i></i><i></i></div><h2>Seu álbum começa aqui</h2><p>Fotografe uma carta e ela entra no álbum já com nome, raridade e imagem em alta definição.</p></div>`;
  $('list').innerHTML=h;
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.closest('.art'))e.target.remove()},true);
let tq;$('q').oninput=()=>{clearTimeout(tq);tq=setTimeout(draw,120)};
$('q').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
for(const[i,m]of[['byR','r'],['byA','a']])$(i).onclick=()=>{mode=m;try{localStorage.setItem(KEY+'-ordem',m)}catch{}draw()};
$('list').onclick=e=>{const b=e.target.closest('.card');if(b)detail(byId.get(b.dataset.id))};

// ---------- aviso com desfazer ----------
let tt;function toast(m,undo){const t=$('toast');t.firstChild.textContent=m;t.lastChild.hidden=!undo;t.lastChild.onclick=()=>{undo();t.hidden=true};t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,5000)}
function setQty(id,q,msg){const old=own[id]?{...own[id]}:null;
  if(q>0)own[id]={q,t:own[id]?.t||Date.now()};else delete own[id];
  const show=()=>{save();draw();if(!$('find').hidden)drawFind()};show();if(msg)toast(msg,()=>{if(old)own[id]=old;else delete own[id];show()})}

// ---------- ficha da carta ----------
const openSheet=h=>{$('sheet').innerHTML=`<div>${h}</div>`;$('sheet').hidden=false;document.body.style.overflow='hidden'};
const closeSheet=()=>{$('sheet').hidden=true;$('sheet').innerHTML='';document.body.style.overflow=$('find').hidden?'':'hidden'};
const info=c=>`<h2>${esc(c.name)}</h2><p><b>${esc(DB.rarities[c.r])}</b></p><p class="mute">${esc(c.set)} (${esc(c.year)}), nº ${esc(c.num)} de ${esc(c.tot)}</p>`;
function detail(c,scan){
  const q=own[c.id]?.q||0;let warn='';
  if(scan?.weak)warn='<p class="warn">Não tenho certeza desta. Confira a imagem ou escolha outra abaixo.</p>';
  openSheet(`<div class="row"><button class="ghost" data-a="x">Fechar</button>${scan?'<button class="ghost" data-a="again">Nova foto</button>':''}</div>
  <div class="hd">${art(c,1)}</div>${warn}${info(c)}
  ${q?`<div class="step"><span>Quantas você tem</span><div><button data-a="-" aria-label="Menos uma">−</button><output>${q}</output><button data-a="+" aria-label="Mais uma">+</button></div></div>`:''}
  ${scan?`<button class="main" data-a="add">${q?'Adicionar mais uma':'Adicionar ao álbum'}</button><h3>Não é esta? Toque na certa</h3><div class="alts">${scan.list.map(x=>tile(x,x===c)).join('')}</div><p class="mute">A mesma ilustração pode ter saído em várias coleções. O número no rodapé da carta confirma qual é a sua.</p><button class="main alt" data-a="name">Digitar o nome</button>`
   :q?'<button class="main alt" data-a="del">Remover do álbum</button>':'<button class="main" data-a="add">Adicionar ao álbum</button>'}`);
  $('sheet').scrollTop=0;
  $('sheet').onclick=e=>{
    const k=e.target.closest('.card');if(k)return detail(byId.get(k.dataset.id),scan&&{...scan,weak:false});
    const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
    if(a==='x')closeSheet();
    if(a==='again'){closeSheet();openCam()}
    if(a==='name'){closeSheet();openFind()}
    if(a==='+'||a==='-'){const n=(own[c.id]?.q||0)+(a==='+'?1:-1);if(n<1){closeSheet();setQty(c.id,0,`${c.name} removida`)}else{setQty(c.id,n);$('sheet').querySelector('output').textContent=n}}
    if(a==='del'){closeSheet();setQty(c.id,0,`${c.name} removida`)}
    if(a==='add'){closeSheet();setQty(c.id,(own[c.id]?.q||0)+1,`${c.name} no álbum`);navigator.storage?.persist?.().catch(()=>{});if(scan)openCam()}
  };
}

// ---------- adicionar pelo nome ----------
let shown=60,species;
// distância de edição, para perdoar erros de digitação
function dist(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(p[j]+1,n[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=n}return p[b.length]}
function drawFind(){
  if(!DB)return;
  species??=[...new Set(C.map(c=>c.sp))].sort(cmp).map(n=>[n,norm(n)]);
  const raw=$('fq').value.trim(),q=norm(raw);
  if(q.length<2){$('sug').innerHTML='';$('res').innerHTML='<p>Digite pelo menos 2 letras. Para achar uma versão, junte a coleção ou o número, como “pikachu jungle” ou “charizard 4/102”.</p>';return}
  let sug=species.filter(([,k])=>k.startsWith(q)).concat(species.filter(([,k])=>!k.startsWith(q)&&k.includes(q)));
  const rank=c=>{const n=norm(c.name),s=norm(c.sp);return n===q?0:s===q?1:n.startsWith(q)?2:n.includes(q)?3:4};
  const l=C.filter(hits(q)).map(c=>[rank(c),c]).sort((a,b)=>a[0]-b[0]||(a[0]>1?cmp(a[1].sp,b[1].sp)||cmp(a[1].name,b[1].name):0)||b[1].si-a[1].si||cmp(a[1].num,b[1].num)).map(x=>x[1]);
  let msg=l.length===1?'1 carta encontrada':`${l.length} cartas encontradas. Toque na sua.`;
  if(!l.length){sug=species.map(s=>[dist(q,s[1]),s]).filter(x=>x[0]<=Math.max(1,Math.round(q.length/3))).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    msg=`Nenhuma carta com “${raw}”.${sug.length?' Veja as sugestões acima.':' Confira a grafia; cartas de Treinador e Energia estão em inglês.'}`}
  $('sug').innerHTML=sug.slice(0,12).map(([n,k])=>`<button aria-pressed="${k===q}">${esc(n)}</button>`).join('');
  $('res').innerHTML=`<p role="status">${esc(msg)}</p><div class="grid">${l.slice(0,shown).map(c=>tile(c,0,1)).join('')}</div>${l.length>shown?`<button class="main alt" id="moreRes">Mostrar mais ${Math.min(60,l.length-shown)}</button>`:''}`;
}
function openFind(){$('find').hidden=false;$('fq').value='';shown=60;document.body.style.overflow='hidden';drawFind();$('find').scrollTop=0;$('fq').focus()}
$('type').onclick=openFind;$('findX').onclick=()=>{$('find').hidden=true;$('fq').blur();document.body.style.overflow=''};
let tf;$('fq').oninput=()=>{clearTimeout(tf);tf=setTimeout(()=>{shown=60;$('find').scrollTop=0;drawFind()},120)};
$('fq').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('sug').onclick=e=>{const b=e.target.closest('button');if(b){$('fq').value=b.textContent;$('fq').blur();shown=60;$('find').scrollTop=0;drawFind();$('sug').scrollLeft=0}};
$('res').onclick=e=>{if(e.target.id==='moreRes'){shown+=60;return drawFind()}const b=e.target.closest('.card');if(b){$('fq').blur();detail(byId.get(b.dataset.id))}};

// ---------- câmera e reconhecimento ----------
const CW=180,CH=228,FW=120;let stream,photo,view,cur,seq=0,W;const wait=new Map;
function startWorker(){W=new Worker('matcher.js');W.onmessage=({data:d})=>{if('ready'in d){workerOk=!!d.ready;return}wait.get(d.id)?.(d);wait.delete(d.id)};W.onerror=()=>{workerOk=false;for(const f of wait.values())f({err:1});wait.clear()}}
const hint=m=>$('hint').textContent=m;
const stop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;$('vid').srcObject=null};
function clearPhoto(){if(photo){URL.revokeObjectURL($('still').src);photo=null}$('still').hidden=true;$('vid').hidden=false}
async function openCam(){
  $('toast').hidden||clearTimeout(tt)||(tt=setTimeout(()=>$('toast').hidden=true,2500));
  cur=null;clearPhoto();$('cam').hidden=false;$('cam').classList.remove('busy');document.body.style.overflow='hidden';hint('Encaixe a carta na moldura, com boa luz');
  if(stream)return;
  try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    if($('cam').hidden||photo){s.getTracks().forEach(t=>t.stop());return}
    stream=s;$('vid').srcObject=s;await $('vid').play()}
  catch{if(!photo)hint('Sem acesso à câmera. Permita nos Ajustes ou toque em Galeria.')}
}
function closeCam(){cur=null;$('cam').classList.remove('busy');stop();clearPhoto();$('cam').hidden=true;document.body.style.overflow=''}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(!$('cam').hidden&&!photo)openCam()});
$('scan').onclick=openCam;$('camX').onclick=closeCam;
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;cur=null;$('cam').classList.remove('busy');stop();clearPhoto();
  const s=$('still');photo=true;s.onload=()=>{const r=$('frame').getBoundingClientRect(),k=Math.max(r.width/s.naturalWidth,r.height/s.naturalHeight);
    view={k,x:r.left+(r.width-s.naturalWidth*k)/2,y:r.top+(r.height-s.naturalHeight*k)/2};$('vid').hidden=true;s.hidden=false;place();hint('Encaixe a carta na moldura com os dedos e toque no botão azul')};
  s.onerror=()=>{clearPhoto();hint('Não consegui abrir essa foto')};s.src=URL.createObjectURL(f)};
const place=()=>$('still').style.transform=`translate(${view.x}px,${view.y}px) scale(${view.k})`;
const P=new Map;
$('cam').onpointerdown=e=>{if(photo&&!e.target.closest('.bar'))P.set(e.pointerId,[e.clientX,e.clientY])};
$('cam').onpointermove=e=>{if(!P.has(e.pointerId)||!view)return;const a=[...P.values()].map(p=>[...p]);P.set(e.pointerId,[e.clientX,e.clientY]);const b=[...P.values()];
  const mid=p=>p.length>1?[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2]:p[0],d=p=>p.length>1?Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]):1,m=mid(a),n=mid(b),z=d(b)/(d(a)||1);
  view.k*=z;view.x=n[0]-(m[0]-view.x)*z;view.y=n[1]-(m[1]-view.y)*z;place()};
$('cam').onpointerup=$('cam').onpointercancel=e=>P.delete(e.pointerId);
const ask=m=>new Promise((ok,no)=>{const id=++seq;wait.set(id,d=>d.err?no(d.err):ok(d.res));W.postMessage({...m,id})});
const isWeak=r=>{const o=r.find(x=>C[x.i].sp!==C[r[0].i].sp);return!!o&&r[0].s-o.s<.06};
// foto (ou quadro do vídeo) e o que está dentro da moldura, em pixels da imagem original
function shotInfo(){
  const r=$('frame').getBoundingClientRect(),v=$('vid');let k,x,y,w,h,src;
  if(photo){src=$('still');({k,x,y}=view);w=src.naturalWidth;h=src.naturalHeight}
  else{src=v;w=v.videoWidth;h=v.videoHeight;if(!w)return null;const b=v.getBoundingClientRect();k=Math.max(b.width/w,b.height/h);x=b.left+(b.width-w*k)/2;y=b.top+(b.height-h*k)/2}
  return{src,w,h,cx:(r.left+r.width/2-x)/k,cy:(r.top+r.height/2-y)/k,cw:r.width/k};
}
function paint(W,H,z,rot,s,sw,sh,sx,sy){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#777';g.fillRect(0,0,W,H);g.translate(W/2,H/2);g.rotate(rot);g.scale(z,z);g.drawImage(s,-sx,-sy,sw,sh);return c}
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
// recorte com margem, em três rotações, reduzido em etapas para não perder detalhe
function views(i,cx,cy,cw){const z=FW/cw,big=paint(CW*4,CH*4,z*4,0,i.src,i.w,i.h,cx,cy),half=paint(CW*2,CH*2,.5,0,big,CW*4,CH*4,CW*2,CH*2);
  return[0,-.06,.06].map(a=>pixels(paint(CW,CH,.5,a,half,CW*2,CH*2,CW,CH)))}
async function recognize(){
  if($('cam').classList.contains('busy'))return;
  if(workerOk===false){W?.terminate();wait.clear();workerOk=null;startWorker()}
  const i=shotInfo();if(!i)return hint('A câmera ainda está abrindo');
  if(!photo)$('vid').pause();
  const back=m=>{$('cam').classList.remove('busy');hint(m);if(!photo)$('vid').play().catch(()=>{})},v=views(i,i.cx,i.cy,i.cw);
  let l=0,n=0;for(let y=40;y<188;y+=4)for(let x=40;x<140;x+=4){const p=(y*CW+x)*4;l+=v[0][p]*.3+v[0][p+1]*.59+v[0][p+2]*.11;n++}
  if(l/n<35)return back('Está escuro. Procure um lugar com mais luz.');
  $('cam').classList.add('busy');hint(workerOk?'Procurando a carta':'Preparando o reconhecimento, só na primeira vez');
  const token=cur={};
  try{
    const res=await ask({views:v});if(cur!==token)return;
    if(res[0].s<.6)return back('Não reconheci. Encoste a carta nas bordas da moldura, sem reflexo, e tente de novo.');
    const list=res.map(x=>C[x.i]);closeCam();detail(list[0],{list,weak:isWeak(res)});
  }catch{if(cur===token)back('Não consegui carregar o reconhecimento. Verifique a internet e tente de novo.')}
}
$('shot').onclick=recognize;

// ---------- backup ----------
$('more').onclick=()=>{openSheet(`<div class="row"><button class="ghost" data-a="x">Fechar</button></div><h2 style="margin-top:18px">Backup do álbum</h2><p>O álbum fica guardado só neste iPhone. Salve uma cópia no app Arquivos de vez em quando.</p><button class="main" data-a="out">Salvar cópia</button><button class="main alt" data-a="in">Restaurar cópia</button><p class="mute" style="margin-top:24px">Dados e imagens das cartas: Pokémon TCG API. App pessoal, sem vínculo com Nintendo ou The Pokémon Company.</p>`);
  $('sheet').onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='x')closeSheet();if(a==='in')$('imp').click();
    if(a==='out'){const d=new Date,n=`minhas-cartas-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,0)}-${String(d.getDate()).padStart(2,0)}.json`,f=new File([JSON.stringify({app:KEY,cartas:own})],n,{type:'application/json'});
      if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}
      const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=n;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),9e3)}}};
$('imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const j=JSON.parse(await f.text());if(j.app!==KEY)throw 0;const old=own,nw={...own};
    for(const[k,v]of Object.entries(j.cartas))if(byId.has(k)&&v.q>0)nw[k]={q:Math.max(Math.floor(v.q),own[k]?.q||0),t:+v.t||Date.now()};
    own=nw;save();draw();closeSheet();toast('Cópia restaurada',()=>{own=old;save();draw()})}
  catch{toast('Este arquivo não é uma cópia do álbum')}};

// ---------- início ----------
fetch('data/cards.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{DB=j;
  C=j.cards.map(([id,name,sp,si,num,r,u,type])=>{const[sid,set,tot,year]=j.sets[si],c={id,name,sp:sp||name,si,sid,set,tot,year,num,r,u};c.key=norm(`${name} ${c.sp} ${set} ${num} ${num}/${tot} ${j.rarities[r]}`);byId.set(id,c);return c});
  draw();startWorker();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})
.catch(()=>$('list').innerHTML='<p class="empty">Não consegui carregar o catálogo. Verifique a internet e abra o app de novo.</p>');
}
