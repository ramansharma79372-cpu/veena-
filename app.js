const $=id=>document.getElementById(id), KEY='veena';
let db={products:[],bills:[],cart:[]}, canSave=true, scanner=null, editing=null, last='', lastAt=0;
try{const s=localStorage.getItem(KEY); if(s) db=JSON.parse(s)}catch(e){canSave=false;alert('Purana data nahi khul paaya. Naya data save nahi hoga.')}
function store(){if(!canSave)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Data save nahi hua!')}}
const sum=()=>db.cart.reduce((t,i)=>t+i.price*i.qty,0);
function el(tag,text,fn){const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=fn;return e}
function add(p){const i=db.cart.find(c=>c.name===p.name&&c.price===p.price);i?i.qty++:db.cart.push({name:p.name,price:p.price,qty:1});render()}
function edit(p){editing=p;$('name').value=p.name;$('price').value=p.price;$('code').value=p.code;$('pbox').open=true}
function render(){
  const q=$('q').value.toLowerCase();
  $('list').replaceChildren(...db.products.filter(p=>(p.name+' '+p.code).toLowerCase().includes(q)).slice(0,20).map(p=>{
    const b=el('button',p.name+'  Rs'+p.price,()=>{add(p);edit(p);$('pbox').open=false});return b}));
  $('cart').replaceChildren(...db.cart.map((i,n)=>{
    const r=el('div','');r.className='row';
    const info=el('div',i.name);info.append(el('small',i.qty+' x '+i.price+' = '+(i.qty*i.price).toFixed(2)));
    const minus=el('button','−',()=>{if(--i.qty<=0)db.cart.splice(n,1);render()});
    const plus=el('button','+',()=>{i.qty++;render()});
    const qty=el('button','Qty',()=>{const v=parseFloat(prompt('Quantity (jaise 0.5)',i.qty));if(v>0){i.qty=v;render()}});
    minus.className=plus.className=qty.className='n';r.append(info,minus,plus,qty);return r}));
  $('total').textContent='Rs '+sum().toFixed(2);
  const today=db.bills.filter(b=>new Date(b.time).toDateString()===new Date().toDateString());
  $('sale').textContent='Aaj '+today.length+' bill, total Rs '+today.reduce((t,b)=>t+b.total,0).toFixed(2);
  store();
}
function found(code){
  if(code===last&&Date.now()-lastAt<2500)return;last=code;lastAt=Date.now();
  const p=db.products.find(p=>p.code===code);
  if(p){add(p);navigator.vibrate&&navigator.vibrate(100)}
  else{stop();editing=null;$('code').value=code;$('name').value=$('price').value='';$('pbox').open=true;$('name').focus()}
}
function stop(){if(!scanner)return;const s=scanner;scanner=null;s.stop().then(()=>s.clear()).catch(()=>{});$('scan').textContent='Barcode scan karein'}
$('scan').onclick=()=>{
  if(scanner)return stop();
  if(!window.Html5Qrcode)return alert('Scanner load nahi hua. Internet check karein.');
  scanner=new Html5Qrcode('reader');$('scan').textContent='Scan band karein';
  scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:260,height:150}},found)
   .catch(()=>{scanner=null;$('scan').textContent='Barcode scan karein';alert('Camera ki permission dein.')});
};
$('q').oninput=render;
$('q').onkeydown=e=>{if(e.key==='Enter'&&$('q').value){last='';found($('q').value.trim());$('q').value='';render()}};
$('save').onclick=()=>{
  const name=$('name').value.trim(),price=parseFloat($('price').value),code=$('code').value.trim();
  if(!name||!(price>0))return alert('Naam aur sahi rate bharein.');
  if(code&&db.products.some(p=>p!==editing&&p.code===code))return alert('Yeh barcode pehle se hai.');
  if(editing)Object.assign(editing,{name,price,code});else db.products.push({name,price,code});
  editing=null;$('name').value=$('price').value=$('code').value='';$('pbox').open=false;render();
};
$('del').onclick=()=>{if(editing&&confirm(editing.name+' hatayein?')){db.products.splice(db.products.indexOf(editing),1);editing=null;$('name').value=$('price').value=$('code').value='';render()}};
$('clear').onclick=()=>{if(confirm('Bill khaali karein?')){db.cart=[];render()}};
$('print').onclick=()=>{
  if(!db.cart.length)return alert('Bill khaali hai.');
  const line='-'.repeat(32), mid=s=>' '.repeat(Math.max(0,(32-s.length)>>1))+s;
  let t='\x1b@'+mid('VEENA TRADERS')+'\n'+mid(new Date().toLocaleString('en-IN'))+'\n'+line+'\n';
  db.cart.forEach(i=>{const a=i.qty+' x '+i.price,b=(i.qty*i.price).toFixed(2);t+=i.name.slice(0,32)+'\n'+a+b.padStart(Math.max(1,32-a.length))+'\n'});
  t+=line+'\n'+'TOTAL'+('Rs '+sum().toFixed(2)).padStart(27)+'\n'+line+'\n'+mid('Dhanyavaad!')+'\n\n\n';
  t=t.replace(/[^\x00-\x7f]/g,'?');
  location.href='intent:base64,'+btoa(t)+'#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  setTimeout(()=>{if(confirm('Bill print ho gaya? OK dabane par sale mein jud jayega.')){db.bills.push({time:Date.now(),total:sum(),items:db.cart});db.cart=[];render()}},1500);
};
$('backup').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='veena-backup.json';a.click()};
$('restore').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.products)||!Array.isArray(d.bills))throw 0;if(confirm('Abhi ka data badal jayega. Theek hai?')){db={cart:[],...d};canSave=true;render()}}catch(x){alert('Yeh backup file sahi nahi hai.')}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
render();
