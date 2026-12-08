const $=id=>document.getElementById(id);
const data={cards:{},visits:{},loans:{}};
let ready=false,pending='';
const ymd=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const jam=t=>new Date(t).toLocaleTimeString('id-ID');
const tgl=s=>s.split('-').reverse().join('/');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const say=t=>$('msg').textContent=t;
const due=()=>{const d=new Date();d.setDate(d.getDate()+7);$('ld').value=ymd(d)};
const list=k=>Object.values(data[k]).sort((a,b)=>b.t-a.t);

function save(k,id,v){
  const old=data[k][id];data[k][id]=v;
  try{localStorage.setItem('lib',JSON.stringify(data))}
  catch(e){old?data[k][id]=old:delete data[k][id];say('Gagal menyimpan data di browser.');return false}
  render();return true;
}
function render(){
  const v=list('visits').filter(x=>ymd(new Date(x.t))===ymd());
  $('n').textContent=v.length;
  $('visits').innerHTML=v.map(x=>`<tr><td>${esc(x.nama)}</td><td>${esc(x.nim)}</td><td>${tgl(ymd(new Date(x.t)))}</td><td>${jam(x.t)}</td><td>${esc(x.cara||'RFID')}</td></tr>`).join('')||'<tr><td colspan="5">Belum ada pengunjung hari ini.</td></tr>';
  const q=$('q').value.toLowerCase();
  $('loans').innerHTML=list('loans').filter(x=>[x.nama,x.nim,x.buku,x.kode].join(' ').toLowerCase().includes(q)).map(x=>`<tr><td>${esc(x.nama)}<br>${esc(x.nim)}</td><td>${esc(x.buku)}<br>${esc(x.kode)}</td><td>${tgl(ymd(new Date(x.t)))}</td><td>${tgl(esc(x.batas))}</td><td>${x.kembali?'Kembali '+tgl(esc(x.kembali)):`${x.batas<ymd()?'<span class="late">Terlambat</span> ':''}<button data-id="${esc(x.id)}">Kembalikan</button>`}</td></tr>`).join('')||'<tr><td colspan="5">Belum ada data peminjaman.</td></tr>';
}
function onCard(m){
  if(mode==='v')return visit(m);
  $('ln').value=m.nama;$('li').value=m.nim;$('lb').focus();
  say(`Peminjam: ${m.nama} (${m.nim}). Isi data buku. Kunjungan tidak dicatat di menu ini.`);
}
function visit(m){
  const last=list('visits').find(x=>x.nim===m.nim);
  if(last&&Date.now()-last.t<60000)return say(m.nama+' sudah tercatat barusan.');
  const t=Date.now(),id='v'+t;
  if(save('visits',id,{id,t,nama:m.nama,nim:m.nim,cara:m.cara||'RFID'})){
    const n=list('loans').filter(x=>x.nim===m.nim&&!x.kembali).length;
    say(`✓ ${m.nama} (${m.nim}) tercatat pukul ${jam(t)}. Buku yang sedang dipinjam: ${n}.`);
  }
}
$('tap').onkeydown=e=>{
  if(e.key!=='Enter')return;
  const uid=$('tap').value.replace(/[^a-z0-9]/gi,'');$('tap').value='';
  if(!uid)return;
  if(!ready)return say('Data belum termuat. Tap ulang sebentar lagi.');
  if(data.cards[uid])return onCard(data.cards[uid]);
  pending=uid;$('reg').hidden=false;$('reg').style.display='grid';$('rn').focus();
  say('Kartu baru. Daftarkan sekali saja, tap berikutnya otomatis.');
};
const closeReg=()=>{$('reg').reset();$('reg').hidden=true;$('tap').focus()};
$('cancel').onclick=closeReg;
$('reg').onsubmit=e=>{
  e.preventDefault();
  const m={nama:$('rn').value.trim(),nim:$('ri').value.trim()};
  if(save('cards',pending,m)){closeReg();onCard(m)}
};
$('loan').onsubmit=e=>{
  e.preventDefault();
  if(!ready)return say('Data belum termuat.');
  const kode=$('lc').value.trim();
  if(list('loans').some(x=>!x.kembali&&x.kode.toLowerCase()===kode.toLowerCase()))return say('Buku dengan kode '+kode+' masih dipinjam.');
  if(!confirm(`Catat PEMINJAMAN buku "${$('lb').value.trim()}" untuk ${$('ln').value.trim()}?`))return;
  const t=Date.now(),id='l'+t;
  if(save('loans',id,{id,t,kode,nama:$('ln').value.trim(),nim:$('li').value.trim(),buku:$('lb').value.trim(),batas:$('ld').value,kembali:''})){
    show('v');say('✓ Peminjaman tercatat. Kembali ke mode Pengunjung.');
  }
};
$('loans').onclick=e=>{const id=e.target.dataset.id;if(id)save('loans',id,{...data.loans[id],kembali:ymd()})};
$('q').oninput=render;
function csv(name,rows){
  const text=rows.map(r=>r.map(c=>'"'+String(c).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv'}));
  link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
$('xv').onclick=()=>csv('pengunjung.csv',[['Nama','NIM','Tanggal','Jam','Cara'],...list('visits').map(x=>[x.nama,x.nim,ymd(new Date(x.t)),jam(x.t),x.cara||'RFID'])]);
$('xl').onclick=()=>csv('peminjaman.csv',[['Nama','NIM','Buku','Kode','Pinjam','Batas','Kembali'],...list('loans').map(x=>[x.nama,x.nim,x.buku,x.kode,ymd(new Date(x.t)),x.batas,x.kembali])]);
let mode='v';
function show(m){
  mode=m;
  $('pv').hidden=m!=='v';$('pl').hidden=m!=='l';
  ['v','l'].forEach(k=>$('m'+k).setAttribute('aria-current',k===m?'page':'false'));
  $('title').textContent=m==='v'?'Mode Pengunjung: tap untuk mencatat kunjungan':'Mode Peminjaman: tap untuk mengisi data peminjam';
  $('tap').placeholder='Tap ID card di RFID reader…';
  $('loan').reset();due();closeMan();closeReg();if(ready)say('Siap. Silakan tap kartu.');
}
function closeMan(){$('man').reset();$('man').hidden=true}
$('manbtn').onclick=()=>{closeReg();$('man').hidden=false;$('mi').focus()};
$('mancancel').onclick=()=>{closeMan();$('tap').focus()};
$('mi').oninput=()=>{
  const nim=$('mi').value.trim();
  const m=[...Object.values(data.cards),...list('visits')].find(x=>x.nim===nim);
  if(m)$('mn').value=m.nama;
};
$('man').onsubmit=e=>{
  e.preventDefault();
  if(!ready)return;
  const m={nama:$('mn').value.trim(),nim:$('mi').value.trim(),cara:'Manual'};
  if(!m.nama||!m.nim)return say('Isi NIM dan nama.');
  closeMan();$('tap').focus();onCard(m);
};
$('mv').onclick=()=>show('v');$('ml').onclick=()=>show('l');
$('reg').style.display='none';show('v');
try{Object.assign(data,JSON.parse(localStorage.getItem('lib'))||{});ready=true;say('Siap. Silakan tap kartu.')}
catch(e){say('Data tersimpan tidak bisa dibaca. Pencatatan dihentikan agar data tidak tertimpa.')}
render();$('tap').focus();
