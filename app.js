const $=id=>document.getElementById(id), KEY='veena';
let db={products:[],bills:[],cart:[]}, canSave=true, scanner=null, editing=null, last='', lastAt=0, pic=null, newEmb=null, net=null;
try{const s=localStorage.getItem(KEY); if(s) db=JSON.parse(s)}catch(e){canSave=false;alert('Purana data nahi khul paaya. Naya data save nahi hoga.')}
db.products.forEach((p,i)=>{p.id=p.id||Date.now()+i;p.embs=p.embs||[];if(p.stock===undefined)p.stock=null});
function store(){if(!canSave)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Data save nahi hua! Jagah bhar gayi hai, backup lekar purani photos hatayein.')}}
const sum=()=>db.cart.reduce((t,i)=>t+i.price*i.qty,0), disc=()=>Math.max(0,parseFloat($('disc').value)||0), total=()=>Math.max(0,sum()-disc());
const byId=i=>db.products.find(p=>p.id===i.pid)||db.products.find(p=>p.name===i.name);
function el(tag,text,fn){const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=fn;return e}
function add(p){const i=db.cart.find(c=>c.pid===p.id);i?i.qty++:db.cart.push({pid:p.id,name:p.name,price:p.price,qty:1});render()}
function edit(p){editing=p;pic=null;newEmb=null;$('name').value=p.name;$('price').value=p.price;$('code').value=p.code;$('stock').value=p.stock??'';prev(p.img);$('pbox').open=true}
function prev(src){$('prev').hidden=!src;if(src)$('prev').src=src}
function clearForm(){editing=null;pic=null;newEmb=null;['name','price','code','stock'].forEach(k=>$(k).value='');prev(null)}
function render(){
  const q=$('q').value.toLowerCase();
  $('list').replaceChildren(...db.products.filter(p=>(p.name+' '+p.code).toLowerCase().includes(q)).slice(0,30).map(p=>{
    const b=el('button','',()=>{add(p);edit(p);$('pbox').open=false});
    if(p.img){const m=new Image();m.src=p.img;m.className='th';b.append(m)}
    b.append(p.name+' Rs'+p.price+(p.stock!==null?' ('+p.stock+')':''));return b}));
  $('cart').replaceChildren(...db.cart.map((i,n)=>{
    const r=el('div','');r.className='row';const p=byId(i);
    const info=el('div',i.name);const sm=el('small',i.qty+' x '+i.price+' = '+(i.qty*i.price).toFixed(2));
    if(p&&p.stock!==null&&p.stock<i.qty){sm.textContent+='  Stock sirf '+p.stock;sm.className='low'}info.append(sm);
    const minus=el('button','−',()=>{if(--i.qty<=0)db.cart.splice(n,1);render()});
    const plus=el('button','+',()=>{i.qty++;render()});
    const qty=el('button','Qty',()=>{const v=parseFloat(prompt('Quantity (jaise 0.5)',i.qty));if(v>0){i.qty=v;render()}});
    minus.className=plus.className=qty.className='n';r.append(info,minus,plus,qty);return r}));
  $('total').textContent='Rs '+total().toFixed(2);
  const low=db.products.filter(p=>p.stock!==null&&p.stock<=5);
  $('low').replaceChildren(...(low.length?low.map(p=>el('p',p.name+': '+p.stock+' bacha',()=>edit(p))):[el('p','Sab saaman ka stock theek hai.')]));
  const today=db.bills.filter(b=>new Date(b.time).toDateString()===new Date().toDateString());
  $('sale').textContent='Aaj '+today.length+' bill, total Rs '+today.reduce((t,b)=>t+b.total,0).toFixed(2);
  store();
}
function found(code){
  if(code===last&&Date.now()-lastAt<2500)return;last=code;lastAt=Date.now();
  const p=db.products.find(p=>p.code===code);
  if(p){add(p);navigator.vibrate&&navigator.vibrate(100)}
  else{stop();clearForm();$('code').value=code;$('pbox').open=true;$('name').focus()}
}
function stop(){if(!scanner)return;const s=scanner;scanner=null;s.stop().then(()=>s.clear()).catch(()=>{});$('scan').textContent='Barcode scan karein'}
$('scan').onclick=()=>{
  if(scanner)return stop();
  if(!window.Html5Qrcode)return alert('Scanner load nahi hua. Internet check karein.');
  scanner=new Html5Qrcode('reader');$('scan').textContent='Scan band karein';
  scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:260,height:150}},found)
   .catch(()=>{scanner=null;$('scan').textContent='Barcode scan karein';alert('Camera ki permission dein.')});
};
// photo + AI
function square(src,w,h){const c=document.createElement('canvas');c.width=c.height=224;const s=Math.min(w,h);
  c.getContext('2d').drawImage(src,(w-s)/2,(h-s)/2,s,s,0,0,224,224);return c}
function frame(){const v=document.querySelector('#reader video');return v&&v.videoWidth?square(v,v.videoWidth,v.videoHeight):null}
async function embed(c){
  if(!net){if(!window.mobilenet)throw new Error('AI load nahi hua. Internet check karein.');net=await mobilenet.load({version:1,alpha:1.0})}
  const t=net.infer(c,true),a=Array.from(await t.data());t.dispose();const n=Math.hypot(...a)||1;return a.map(x=>+(x/n).toFixed(2))}
async function setPic(c){
  const s=document.createElement('canvas');s.width=s.height=96;s.getContext('2d').drawImage(c,0,0,96,96);
  pic=s.toDataURL('image/jpeg',0.7);prev(pic);
  try{newEmb=await embed(c)}catch(e){newEmb=null;alert(e.message+' Photo save hogi, par pehchaan ke liye internet chahiye.')}}
$('snap').onclick=()=>{const c=frame();c?setPic(c):alert('Pehle "Barcode scan karein" dabayein, saaman camera ke saamne rakhein, phir yeh button dabayein.')};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const b=await createImageBitmap(f);setPic(square(b,b.width,b.height))};
$('ai').onclick=async()=>{
  const c=frame();if(!c)return alert('Pehle "Barcode scan karein" dabayein aur saaman camera ke saamne rakhein.');
  if(!db.products.some(p=>p.embs.length))return alert('Abhi kisi saaman ki photo save nahi hai. Product form mein "Photo lein" se photo jodein.');
  $('aires').textContent='Pehchaan raha hoon...';
  try{const e=await embed(c);
    const r=db.products.map(p=>({p,s:Math.max(-1,...p.embs.map(x=>x.reduce((t,v,i)=>t+v*e[i],0)))})).sort((a,b)=>b.s-a.s).slice(0,3);
    $('aires').replaceChildren(el('small','Sahi saaman par tap karein:'),...r.map(x=>el('button',x.p.name+' ('+Math.round(Math.max(0,x.s)*100)+'%)',()=>{add(x.p);$('aires').textContent=''})));
  }catch(err){$('aires').textContent='';alert(err.message)}
};
$('q').oninput=render;$('disc').oninput=render;
$('q').onkeydown=e=>{if(e.key==='Enter'&&$('q').value){last='';found($('q').value.trim());$('q').value='';render()}};
$('save').onclick=()=>{
  const name=$('name').value.trim(),price=parseFloat($('price').value),code=$('code').value.trim(),st=$('stock').value.trim();
  if(!name||!(price>0))return alert('Naam aur sahi rate bharein.');
  if(st!==''&&!(parseFloat(st)>=0))return alert('Stock sahi bharein.');
  if(code&&db.products.some(p=>p!==editing&&p.code===code))return alert('Yeh barcode pehle se hai.');
  const stock=st===''?null:parseFloat(st),p=editing||{id:Date.now(),embs:[]};
  Object.assign(p,{name,price,code,stock});
  if(pic)p.img=pic;if(newEmb)p.embs=[...p.embs,newEmb].slice(-2);
  if(!editing)db.products.push(p);
  clearForm();$('pbox').open=false;render();
};
$('del').onclick=()=>{if(editing&&confirm(editing.name+' hatayein?')){db.products.splice(db.products.indexOf(editing),1);clearForm();render()}};
$('clear').onclick=()=>{if(confirm('Bill khaali karein?')){db.cart=[];$('disc').value='';render()}};
$('print').onclick=()=>{
  if(!db.cart.length)return alert('Bill khaali hai.');
  const line='-'.repeat(32), mid=s=>' '.repeat(Math.max(0,(32-s.length)>>1))+s, row=(a,b)=>a+b.padStart(Math.max(1,32-a.length));
  let t='\x1b@'+mid('VEENA TRADERS')+'\n'+mid(new Date().toLocaleString('en-IN'))+'\n'+line+'\n';
  db.cart.forEach(i=>{t+=i.name.slice(0,32)+'\n'+row(i.qty+' x '+i.price,(i.qty*i.price).toFixed(2))+'\n'});
  t+=line+'\n';if(disc())t+=row('Discount','-'+disc().toFixed(2))+'\n';
  t+=row('TOTAL','Rs '+total().toFixed(2))+'\n'+line+'\n'+mid('Dhanyavaad!')+'\n\n\n';
  t=t.replace(/[^\x00-\x7f]/g,'?');
  location.href='intent:base64,'+btoa(t)+'#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  setTimeout(()=>{if(confirm('Bill print ho gaya? OK dabane par sale mein judega aur stock kam hoga.')){
    db.cart.forEach(i=>{const p=byId(i);if(p&&p.stock!==null)p.stock=Math.max(0,+(p.stock-i.qty).toFixed(3))});
    db.bills.push({time:Date.now(),total:total(),discount:disc(),items:db.cart});db.cart=[];$('disc').value='';render()}},1500);
};
$('backup').onclick=()=>{if(window.Android)return Android.backup(JSON.stringify(db));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='veena-backup.json';a.click()};
$('restore').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.products)||!Array.isArray(d.bills))throw 0;if(confirm('Abhi ka data badal jayega. Theek hai?')){db={cart:[],...d};db.products.forEach((p,i)=>{p.id=p.id||Date.now()+i;p.embs=p.embs||[];if(p.stock===undefined)p.stock=null});canSave=true;render()}}catch(x){alert('Yeh backup file sahi nahi hai.')}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

// ---- login ----
const PK='veena_pin', DEFAULT_PIN='1234';
const getPin=()=>localStorage.getItem(PK)||DEFAULT_PIN;
let role=null;
function enter(r){role=r;sessionStorage.setItem('veena_role',r);document.body.classList.toggle('staff',r==='staff');
  $('login').hidden=true;$('hdr').hidden=false;$('app').hidden=false;$('pin').value='';render()}
function leave(){sessionStorage.removeItem('veena_role');role=null;stop();$('app').hidden=true;$('hdr').hidden=true;$('login').hidden=false;$('pinbox').hidden=true;$('pinmsg').textContent=''}
$('asStaff').onclick=()=>enter('staff');
$('asMgr').onclick=()=>{$('pinbox').hidden=false;$('pin').focus()};
$('pinBack').onclick=()=>{$('pinbox').hidden=true;$('pin').value='';$('pinmsg').textContent=''};
$('pinGo').onclick=()=>{if($('pin').value===getPin())enter('manager');else{$('pinmsg').textContent='PIN galat hai.';$('pin').value=''}};
$('pin').onkeydown=e=>{if(e.key==='Enter')$('pinGo').click()};
$('logout').onclick=()=>{if(db.cart.length&&!confirm('Bill adhoora hai. Phir bhi logout karein?'))return;leave()};
$('setpin').onclick=()=>{if(role!=='manager')return;const p=$('newpin').value.trim();if(!/^\d{4,}$/.test(p))return alert('PIN kam se kam 4 ank ka hona chahiye.');localStorage.setItem(PK,p);$('newpin').value='';alert('Naya PIN save ho gaya.')};
const saved=sessionStorage.getItem('veena_role');
if(saved)enter(saved);
