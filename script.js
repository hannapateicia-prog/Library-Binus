const $=s=>document.querySelector(s),KEY='lkc-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const I={beranda:'M3 11l9-8 9 8M5 10v10h14V10',pengunjung:'M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8M17 8l2 2 4-4',peminjaman:'M7 7h13l-4-4M17 17H4l4 4',buku:'M4 19V5a2 2 0 012-2h14v15H6a2 2 0 00-2 2 2 2 0 002 1h14',anggota:'M3 5h18v14H3zM7 10h4M7 14h7',tap:'M5 8c2 2.500 2 5.500 0 8M10 5c4 4 4 10 0 14M15 2c6 6 6 14 0 20'};
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const names={beranda:'Beranda',pengunjung:'Pengunjung',peminjaman:'Peminjaman',buku:'Buku',anggota:'Mahasiswa'};
const seed={anggota:[{uid:'0012345678',nim:'2201001',nama:'Contoh: Andi Saputra',prodi:'Informatika'},{uid:'0087654321',nim:'2201002',nama:'Contoh: Siti Rahma',prodi:'Manajemen'}],
buku:[{kode:'BK001',judul:'Contoh: Basis Data',penulis:'Penulis A',stok:3},{kode:'BK002',judul:'Contoh: Algoritma',penulis:'Penulis B',stok:2}],kunjungan:[],pinjam:[]};
let db=seed;try{db=JSON.parse(localStorage.getItem(KEY))||seed}catch(e){}
let aktif=null,baru='';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){say('Data gagal disimpan','Penyimpanan browser penuh atau diblokir.')}};
const say=(a,b='')=>{$('#msg').textContent=a;$('#sub').textContent=b};
const day=t=>new Date(t).toLocaleDateString('sv');
const tgl=t=>t?new Date(t).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'}):'-';
const jam=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
const tglP=t=>new Date(t).toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'});
const dt=t=>t?`${tglP(t)}, ${jam(t)}`:'-';
const page=()=>names[location.hash.slice(1)]?location.hash.slice(1):'beranda';
const orang=n=>db.anggota.find(a=>a.nim===n)||{nama:'(dihapus)',prodi:''};
const judul=k=>(db.buku.find(b=>b.kode===k)||{judul:k}).judul;
const sisa=b=>b.stok-db.pinjam.filter(p=>p.kode===b.kode&&!p.kembali).length;
const telat=p=>!p.kembali&&day(Date.now())>day(p.tempo);

function scan(c,cara='Kartu'){
 c=c.trim();if(!c)return;
 const buku=db.buku.find(b=>b.kode.toLowerCase()===c.toLowerCase());
 if(buku&&page()==='peminjaman')return pinjam(buku);
 const a=db.anggota.find(x=>x.uid===c||x.nim===c);
 if(!a){baru=c;say(cara==='Kartu'?'Kartu belum terdaftar':'NIM tidak ditemukan','Daftarkan atau ganti kartu pada form di bawah.');$('#daftar').open=true;$(cara==='Kartu'?'#fAnggota [name=uid]':'#fAnggota [name=nim]').value=baru;return}
 const now=Date.now(),last=db.kunjungan.find(k=>k.nim===a.nim);
 const loan=page()==='peminjaman';
 const skip=last&&(loan?day(last.t)===day(now):now-last.t<300000);
 if(!skip){db.kunjungan.unshift({nim:a.nim,t:now,cara});save()}
 if(loan){aktif=a.nim;say(`${a.nim} - ${a.nama}`,'Sekarang scan atau pilih buku.')}
 else say(`${a.nim} - ${a.nama}`,`${skip?'Sudah tercatat beberapa menit lalu.':'Kunjungan tercatat pukul '+jam(now)+'.'}`);
 render();
}
function pinjam(b){
 if(!aktif)return say('Tap kartu peminjam dulu','Setelah itu scan bukunya.');
 if(sisa(b)<1)return say('Stok habis',b.judul);
 if(db.pinjam.some(p=>p.nim===aktif&&p.kode===b.kode&&!p.kembali))return say('Buku ini masih dipinjam orang yang sama',b.judul);
 const now=Date.now();db.pinjam.unshift({id:now,nim:aktif,kode:b.kode,t:now,tempo:now+7*864e5,kembali:null});
 save();say('Peminjaman tercatat',`${b.judul}, kembali paling lambat ${tgl(now+7*864e5)}.`);render();
}
const table=(h,r,kosong)=>r.length?`<div class="wrap"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')}</table></div>`:`<p class="box mut">${kosong}</p>`;
const visits=l=>table(['Tanggal','Jam','NIM','Nama','Prodi','Cara'],l.map(k=>{const a=orang(k.nim);return[tglP(k.t),jam(k.t),esc(k.nim),esc(a.nama),esc(a.prodi),k.cara||'Kartu']}),'Belum ada kunjungan. Tap kartu atau ketik NIM.');
const loans=l=>table(['NIM','Nama','Buku','Dipinjam','Jatuh tempo','Dikembalikan','Status'],l.map(p=>[esc(p.nim),esc(orang(p.nim).nama),esc(judul(p.kode)),dt(p.t),tglP(p.tempo),dt(p.kembali),p.kembali?'<span class="tag">Selesai</span>':`${telat(p)?'<span class="tag out">Terlambat</span> ':''}<button data-back="${p.id}">Kembalikan</button>`]),'Belum ada peminjaman.');
const input=(n,p,x='')=>`<input name="${n}" placeholder="${p}" aria-label="${p}" required ${x}>`;

const views={
beranda(){const t=day(Date.now()),v=db.kunjungan.filter(k=>day(k.t)===t),p=db.pinjam.filter(x=>!x.kembali);
 return`<div class="stats"><div><b>${v.length}</b>Kunjungan hari ini</div><div><b>${p.length}</b>Buku sedang dipinjam</div><div><b>${p.filter(telat).length}</b>Terlambat</div><div><b>${db.anggota.length}</b>Anggota</div></div><h2>Pengunjung terakhir</h2>${visits(db.kunjungan.slice(0,5))}<h2>Belum dikembalikan</h2>${loans(p.slice(0,5))}`},
pengunjung:()=>`<h1>Buku tamu</h1><p><button data-csv="kunjungan">Unduh CSV</button></p>${visits(db.kunjungan.slice(0,200))}`,
peminjaman(){const a=aktif&&orang(aktif);
 return`<h1>Peminjaman buku</h1><div class="box">${a?`<p><b>${esc(aktif)} - ${esc(a.nama)}</b></p><form id="fPinjam"><select name="kode" aria-label="Buku">${db.buku.map(b=>`<option value="${esc(b.kode)}">${esc(b.kode)} - ${esc(b.judul)} (sisa ${sisa(b)})</option>`).join('')}</select><button>Pinjamkan</button><button type="button" class="alt" data-done>Selesai</button></form>`:'Tap kartu mahasiswa untuk memulai peminjaman.'}</div><h2>${a?'Riwayat mahasiswa ini':'Semua transaksi'}</h2><p><button data-csv="pinjam">Unduh CSV</button></p>${loans(db.pinjam.filter(p=>!aktif||p.nim===aktif))}`},
buku(){const out=db.pinjam.filter(p=>!p.kembali),total=db.buku.reduce((n,b)=>n+b.stok,0);
 const rows=db.buku.map(b=>{const l=out.filter(p=>p.kode===b.kode),s=sisa(b);
  return`<tr data-s="${s>0?1:0}" data-p="${l.length?1:0}"><td>${esc(b.kode)}</td><td>${esc(b.judul)}</td><td>${esc(b.penulis)}</td><td>${s} dari ${b.stok}</td><td><span class="tag ${s>0?'':'out'}">${s>0?'Tersedia':'Habis dipinjam'}</span></td><td>${l.map(p=>`${esc(p.nim)} - ${esc(orang(p.nim).nama)} (${dt(p.t)})`).join('<br>')||'-'}</td><td><button class="alt" data-del="buku" data-id="${esc(b.kode)}">Hapus</button></td></tr>`}).join('');
 return`<h1>Ketersediaan buku</h1><div class="stats"><div><b>${db.buku.length}</b>Judul</div><div><b>${total-out.length}</b>Eksemplar tersedia</div><div><b>${out.length}</b>Eksemplar dipinjam</div></div>
<p class="row"><input id="cari" data-raw placeholder="Cari judul, penulis, kode" aria-label="Cari buku"><select id="saring" aria-label="Saring"><option value="">Semua buku</option><option value="s">Tersedia</option><option value="p">Sedang dipinjam</option></select></p>
<div class="wrap"><table id="katalog"><tr><th>Kode</th><th>Judul</th><th>Penulis</th><th>Tersedia</th><th>Status</th><th>Dipinjam oleh</th><th></th></tr>${rows}</table></div>
<h2>Tambah buku</h2><form id="fBuku">${input('kode','Kode / barcode','data-raw')}${input('judul','Judul')}${input('penulis','Penulis')}${input('stok','Stok','type="number" min="1"')}<button>Simpan buku</button></form>`},
anggota:()=>`<h1>Data mahasiswa</h1>
<h2>Impor banyak sekaligus</h2><form id="fImpor"><textarea name="csv" data-raw rows="3" style="width:100%" placeholder="uid,nim,nama,prodi (satu mahasiswa per baris)" required></textarea><button>Impor</button></form><p></p>
${table(['UID','NIM','Nama','Prodi',''],db.anggota.map(a=>[esc(a.uid||'-'),esc(a.nim),esc(a.nama),esc(a.prodi),`<button class="alt" data-del="anggota" data-id="${esc(a.nim)}">Hapus</button>`]),'Belum ada anggota.')}<p><button class="alt" data-reset>Hapus semua data</button></p>`};

const sub=['peminjaman','buku','anggota'];
const link=(k,t,on)=>`<a href="#${k}" class="${on?'on':''}">${icon(k)}${t}</a>`;
function render(){
 const p=page();
 $('#nav').innerHTML=['beranda','pengunjung','peminjaman'].map(k=>link(k,names[k],k===p||(k==='peminjaman'&&sub.includes(p)))).join('');
 $('#sub-nav').innerHTML=sub.includes(p)?link('peminjaman','Transaksi',p==='peminjaman')+link('buku','Buku',p==='buku')+link('anggota','Mahasiswa',p==='anggota'):'';
 $('#view').innerHTML=views[p]();
 $('#mhs').innerHTML=db.anggota.map(a=>`<option value="${esc(a.nim)}">${esc(a.nama)}</option>`).join('');
 $('#sim').innerHTML='<option value="">Simulasi tap…</option>'+db.anggota.filter(a=>a.uid).slice(0,30).map(a=>`<option value="${esc(a.uid)}">${esc(a.nim)} - ${esc(a.nama)}</option>`).join('')+'<option value="9999999999">Kartu baru</option>';
}
function tambah(d){
 if(db.anggota.some(a=>a.nim===d.nim||(d.uid&&a.uid===d.uid)))return false;
 db.anggota.push(d);return true;
}
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
 for(const k in d)d[k]=d[k].trim();
 if(f.id==='manual'){scan($('#code').value,'Manual');f.reset();return}
 if(f.id==='fPinjam'){const b=db.buku.find(x=>x.kode===d.kode);if(b)pinjam(b);return}
 if(f.id==='fBuku'){if(db.buku.some(b=>b.kode.toLowerCase()===d.kode.toLowerCase()))return say('Kode buku sudah dipakai',d.kode);db.buku.push({...d,stok:+d.stok});say('Buku disimpan',d.judul)}
 if(f.id==='fAnggota'){if(!tambah(d))return say('UID atau NIM sudah terdaftar','Periksa tabel anggota.');f.reset();$('#daftar').open=false;say(`${d.nim} - ${d.nama}`,'Terdaftar. Tap kartu atau ketik NIM untuk mencatat.')}
 if(f.id==='fGanti'){const a=db.anggota.find(x=>x.nim===d.nim);if(!a)return say('NIM belum terdaftar','Daftarkan mahasiswanya dulu.');if(db.anggota.some(x=>x!==a&&x.uid===d.uid))return say('Kartu sudah dipakai mahasiswa lain');a.uid=d.uid;f.reset();$('#daftar').open=false;say(`${a.nim} - ${a.nama}`,'ID card diganti. Kartu lama tidak berlaku.')}
 if(f.id==='fImpor'){let n=0;for(const l of d.csv.split('\n')){const[uid,nim,nama,prodi='']=l.split(/[,;\t]/).map(s=>s.trim());if(nim&&nama&&uid.toLowerCase()!=='uid'&&tambah({uid,nim,nama,prodi}))n++}say(n+' anggota diimpor','Baris ganda atau tidak lengkap dilewati.')}
 save();render();
});
function yakin(b){if(b.dataset.ok)return true;b.dataset.ok=1;b.textContent='Klik lagi untuk menghapus';return false}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.back){const p=db.pinjam.find(x=>x.id==d.back);p.kembali=Date.now();save();say('Buku dikembalikan',judul(p.kode));render()}
 else if('done'in d){aktif=null;say('Siap menerima tap kartu');render()}
 else if(d.csv)unduh(d.csv);
 else if(d.del&&yakin(b)){const k=d.del==='buku'?'kode':'nim';
  if(db.pinjam.some(p=>p[k]===d.id&&!p.kembali))return say('Tidak bisa dihapus','Masih ada pinjaman yang belum kembali.');
  db[d.del]=db[d.del].filter(x=>x[k]!==d.id);save();render()}
 else if('reset'in d&&yakin(b)){db={anggota:[],buku:[],kunjungan:[],pinjam:[]};aktif=null;save();render()}
});
let dl=null;window.claude?.use('downloads').then(x=>dl=x);
async function unduh(j){
 const rows=j==='kunjungan'?[['Waktu','NIM','Nama','Prodi'],...db.kunjungan.map(k=>{const a=orang(k.nim);return[dt(k.t),k.nim,a.nama,a.prodi]})]
 :[['NIM','Nama','Buku','Pinjam','Jatuh tempo','Kembali'],...db.pinjam.map(p=>[p.nim,orang(p.nim).nama,judul(p.kode),dt(p.t),tglP(p.tempo),dt(p.kembali)])];
 const data=rows.map(r=>r.map(c=>`"${String(c).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`).join(',')).join('\n'),filename=`lkc-${j}-${day(Date.now())}.csv`;
 try{if(dl)await dl.save({filename,data});else if(!window.claude){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download=filename;a.click()}else say('Unduhan tidak tersedia di tampilan ini')}catch(e){say('File belum diunduh','Coba klik tombolnya lagi.')}
}
/* Reader RFID USB bekerja seperti keyboard: mengetik UID dengan cepat lalu Enter */
let buf='',lastKey=0,before='';
document.addEventListener('keydown',e=>{
 const el=e.target;if('raw'in el.dataset||e.ctrlKey||e.metaKey||e.altKey)return;
 const now=Date.now();if(now-lastKey>80){buf='';before=el.value}lastKey=now;
 if(e.key==='Enter'&&buf.length>=4){e.preventDefault();if(el.tagName==='INPUT')el.value=before;scan(buf);buf=''}
 else if(e.key.length===1)buf+=e.key;
});
$('#sim').onchange=e=>{scan(e.target.value);e.target.value=''};
addEventListener('hashchange',()=>{if(page()!=='peminjaman')aktif=null;render()});
$('#tapIcon').outerHTML=icon('tap');
render();
function saring(){const q=$('#cari').value.toLowerCase(),s=$('#saring').value;
 document.querySelectorAll('#katalog tr[data-s]').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q)||(s&&r.dataset[s]!=='1'))}
document.addEventListener('input',e=>{if(e.target.id==='cari'||e.target.id==='saring')saring()});
const detak=()=>$('#jamNow').textContent=new Date().toLocaleString('id-ID',{dateStyle:'full',timeStyle:'medium'});
setInterval(detak,1000);detak();
$('#brand').insertAdjacentHTML('afterbegin',icon('buku'));
