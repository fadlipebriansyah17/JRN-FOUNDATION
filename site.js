// Membaca content/site.json lalu menampilkan isinya. Jangan diedit; ubah isi lewat /admin.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mark=(n,l,t)=>`<div class="section-marker"><span class="marker-num">${n}</span><div class="marker-text"><span class="marker-label">${l}</span><span class="marker-title">${t}</span></div></div>`;
const img=(s,a='',lazy=1)=>`<img src="${esc(s)}" alt="${esc(a)}"${lazy?' loading="lazy"':''}>`;

/* ---------- Alat bantu ---------- */
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'kegiatan';
function newsSlugs(list){const seen={};return list.map((x,i)=>{let s=slug(x.title);if(seen[s])s+='-'+(i+1);seen[s]=1;return s;});}
const safeUrl=u=>!/^\s*(javascript|data|vbscript):/i.test(u);

// Nomor WhatsApp -> tautan wa.me (0812... otomatis jadi 62812...)
function waLink(c,msg){
  const n=String((c&&c.whatsapp)||'').replace(/\D/g,'').replace(/^0+/,'62');
  if(!n)return '';
  const m=msg??(c&&c.whatsapp_message);
  return 'https://wa.me/'+n+(m?'?text='+encodeURIComponent(m):'');
}
const waNumber=c=>{const n=String((c&&c.whatsapp)||'').replace(/\D/g,'').replace(/^0+/,'62');return n?'+'+n:'';};

// Pengubah Markdown sederhana (untuk isi artikel dari admin)
function md(src){
  const inl=t=>{
    t=esc(t);
    t=t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,(m,a,u)=>safeUrl(u)?`<img src="${u}" alt="${a}" loading="lazy">`:'');
    t=t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,a,u)=>safeUrl(u)?`<a href="${u}" target="_blank" rel="noopener">${a}</a>`:a);
    return t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g,'$1<em>$2</em>');
  };
  const L=String(src||'').replace(/\r\n?/g,'\n').split('\n');
  let out='',i=0;
  const isUl=s=>/^\s*[-*+]\s+/.test(s), isOl=s=>/^\s*\d+[.)]\s+/.test(s), isQ=s=>/^>\s?/.test(s);
  while(i<L.length){
    const ln=L[i];
    if(!ln.trim()){i++;continue;}
    let m;
    if((m=ln.match(/^(#{1,6})\s+(.*)$/))){const n=Math.min(4,Math.max(2,m[1].length));out+=`<h${n}>${inl(m[2])}</h${n}>`;i++;continue;}
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)){out+='<hr>';i++;continue;}
    if(isUl(ln)){const it=[];while(i<L.length&&isUl(L[i])){it.push(L[i].replace(/^\s*[-*+]\s+/,''));i++;}out+='<ul>'+it.map(x=>`<li>${inl(x)}</li>`).join('')+'</ul>';continue;}
    if(isOl(ln)){const it=[];while(i<L.length&&isOl(L[i])){it.push(L[i].replace(/^\s*\d+[.)]\s+/,''));i++;}out+='<ol>'+it.map(x=>`<li>${inl(x)}</li>`).join('')+'</ol>';continue;}
    if(isQ(ln)){const q=[];while(i<L.length&&isQ(L[i])){q.push(L[i].replace(/^>\s?/,''));i++;}out+=`<blockquote>${inl(q.join(' '))}</blockquote>`;continue;}
    const p=[];
    while(i<L.length&&L[i].trim()&&!/^(#{1,6}\s)/.test(L[i])&&!isUl(L[i])&&!isOl(L[i])&&!isQ(L[i])){p.push(L[i]);i++;}
    if(!p.length){i++;continue;}
    out+=`<p>${p.map(inl).join('<br>')}</p>`;
  }
  return out;
}

/* ---------- Status ---------- */
let D=null,CUR=null,BRAND='',BASE_TITLE=document.title;

/* ---------- Bagian halaman ---------- */
function footerHtml(d){
  const c=d.contact||{},g=d.program||{},wa=waLink(c);
  return `<footer id="kontak"><div class="wrap"><div class="footer-top"><div class="footer-brand-block">${BRAND}<p>${esc(c.description)}</p></div>
<div class="footer-col"><h4>Navigasi</h4><ul><li><a href="#/tentang-kami">Tentang Kami</a></li><li><a href="#pilar">Pilar Gerakan</a></li><li><a href="#program">Program</a></li><li><a href="#/kegiatan">Kegiatan</a></li></ul></div>
<div class="footer-col"><h4>Program</h4><ul>${(g.cards||[]).map(x=>`<li><a href="#program">${esc(x.title)}</a></li>`).join('')}</ul></div>
<div class="footer-col"><h4>Kontak</h4><div class="footer-contact-info"><span>${esc(c.address)}</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a>${wa?`<a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp: ${esc(waNumber(c))}</a>`:''}</div></div></div>
<div class="footer-bottom"><span class="footer-copy">${esc(c.copyright)}</span><div class="footer-socials"><a class="social-dot" href="${esc(c.instagram)}" aria-label="Instagram">◎</a><a class="social-dot" href="${esc(c.facebook)}" aria-label="Facebook">f</a><a class="social-dot" href="${esc(c.youtube)}" aria-label="YouTube">▷</a></div></div></div></footer>`;
}

function newsCard(x,key){
  return `<article class="news-card"><div class="news-img">${img(x.image,x.title)}</div><div class="news-body"><span class="news-tag">${esc(x.tag)}</span><span class="news-date">${esc(x.date)}</span><h3>${esc(x.title)}</h3>${x.summary?`<p class="news-sum">${esc(x.summary)}</p>`:''}<a class="news-read" href="#/berita/${key}">Baca selengkapnya →</a></div></article>`;
}

function homeHtml(d){
  const h=d.hero,a=d.about,p=d.pillars,q=d.quote,g=d.program,j=d.join,c=d.contact,wa=waLink(c);
  const keys=newsSlugs(d.news||[]);
  const hero=`<section class="hero" id="beranda"><div class="hero-img">${img(h.image,'Hero',0)}</div><div class="hero-overlay"></div>
<div class="wrap hero-body"><div class="hero-kicker"><span class="hero-kicker-line"></span><span>${esc(h.kicker)}</span></div>
<h1>${esc(h.title_1)}<br><em>${esc(h.title_em)}</em>,<br>${esc(h.title_3)}</h1><p class="hero-sub">${esc(h.subtitle)}</p>
<div class="hero-actions"><a class="btn-primary" href="#tentang">${esc(h.btn_1)}</a><a class="btn-ghost" href="#program">${esc(h.btn_2)}</a></div></div>
<div class="wrap hero-foot"><div class="hero-stats">${(h.stats||[]).map(s=>`<div class="stat"><span class="stat-num">${esc(s.num)}</span><span class="stat-label">${esc(s.label)}</span></div>`).join('')}</div></div></section>`;
  const about=`<section class="about-section" id="tentang"><div class="wrap">${mark('01','Tentang JRN','Siapa Kami')}
<div class="about-grid"><div class="about-left"><h2>${esc(a.line_1)}<br>${esc(a.line_2)}<br><em>${esc(a.line_em)}</em></h2>
${(a.paragraphs||[]).map(t=>`<p>${esc(t)}</p>`).join('')}<a class="about-cta" href="#/tentang-kami">${esc(a.cta)}</a></div>
<div class="about-photo"><div class="about-photo-main">${img(a.image_main,'Tentang JRN')}</div><div class="about-photo-accent">${img(a.image_accent,'Budaya')}</div>
<div class="about-badge"><span class="about-badge-num">${esc(a.badge_num)}</span><span class="about-badge-text">${esc(a.badge_text)}</span></div></div></div></div></section>`;
  const pillars=`<section class="pillars-section" id="pilar"><div class="wrap">${mark('02','Fokus Kerja','Empat Pilar Gerakan')}
<div class="pillars-intro"><p>${esc(p.intro)}</p></div><div class="pillar-list">${(p.items||[]).map((x,i)=>`<div class="pillar-item"><span class="pillar-num">/ 0${i+1}</span><div class="pillar-icon">${esc(x.icon)}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div></div></section>`;
  const qi=q.images||[];
  const quote=`<section class="quote-band" aria-label="Kutipan"><div class="wrap"><div class="quote-inner"><blockquote>"${esc(q.text)}"<cite>${esc(q.cite)}</cite></blockquote>
<div class="quote-visual"><div class="qv-row"><div class="qv-cell">${img(qi[0],'')}</div><div class="qv-cell tall">${img(qi[1],'')}</div></div><div class="qv-row"><div class="qv-cell">${img(qi[2],'')}</div></div></div></div></div></section>`;
  const program=`<section class="program-section" id="program"><div class="wrap"><div class="program-head"><div>${mark('03','Program Kami','Wujud Nyata untuk Nusantara')}<h2>${esc(g.heading)}</h2></div>
<div><p>${esc(g.text)}</p><a class="about-cta" href="#kegiatan">Lihat Kegiatan Terkini</a></div></div>
<div class="program-grid">${(g.cards||[]).map(x=>`<a class="prog-card" href="#kegiatan">${img(x.image,x.title)}<div class="prog-info"><span class="prog-tag">${esc(x.tag)}</span><h3>${esc(x.title)}</h3></div></a>`).join('')}</div></div></section>`;
  const news=`<section class="news-section" id="kegiatan"><div class="wrap"><div class="news-head"><h2>Kegiatan Terkini</h2><a class="see-all" href="#/kegiatan">Lihat Semua →</a></div>
<div class="news-grid">${(d.news||[]).slice(0,4).map((x,i)=>newsCard(x,keys[i])).join('')}</div></div></section>`;
  const contactBtn=wa?`<a class="btn-primary" href="${esc(wa)}" target="_blank" rel="noopener">${esc(j.btn_1)}</a>`:`<a class="btn-primary" href="mailto:${esc(c.email)}">${esc(j.btn_1)}</a>`;
  const join=`<section class="join-section" id="kolaborasi"><div class="join-bg">${img(j.image,'')}</div><div class="wrap join-inner"><p class="join-kicker">${esc(j.kicker)}</p><h2>${esc(j.heading)}</h2><p>${esc(j.text)}</p>
<div class="join-actions">${contactBtn}<a class="btn-ghost" href="#/tentang-kami">${esc(j.btn_2)}</a></div></div></section>`;
  return hero+'<main>'+about+pillars+quote+program+news+join+'</main>'+footerHtml(d);
}

function notFoundView(){
  return {title:'Halaman tidak ditemukan',html:`<section class="page-hero"><div class="wrap"><a class="back" href="#beranda">← Kembali ke Beranda</a><h1>Halaman tidak ditemukan</h1><p class="lead">Kegiatan yang Anda cari tidak ada atau sudah diubah judulnya.</p></div></section>`};
}

function articleView(key){
  const list=D.news||[],keys=newsSlugs(list),i=keys.indexOf(key);
  if(i<0)return notFoundView();
  const x=list[i],c=D.contact||{};
  const others=list.map((n,k)=>({n,k})).filter(o=>o.k!==i).slice(0,3);
  const share='https://wa.me/?text='+encodeURIComponent(x.title+' — '+location.href);
  const wa=waLink(c);
  const html=`<section class="page-hero"><div class="wrap narrow-l"><a class="back" href="#/kegiatan">← Semua Kegiatan</a><div><span class="news-tag">${esc(x.tag)}</span><span class="art-date">${esc(x.date)}</span></div><h1>${esc(x.title)}</h1></div></section>
<article class="article"><div class="narrow">${x.image?`<div class="art-cover">${img(x.image,x.title,0)}</div>`:''}
${x.summary?`<p class="art-lead">${esc(x.summary)}</p>`:''}
<div class="prose">${x.body?md(x.body):'<p class="muted">Isi artikel belum ditambahkan.</p>'}</div>
<div class="art-actions"><a class="btn-primary" href="${esc(share)}" target="_blank" rel="noopener">Bagikan lewat WhatsApp</a>${wa?`<a class="about-cta" href="${esc(wa)}" target="_blank" rel="noopener">Hubungi Kami</a>`:''}<a class="about-cta" href="#/kegiatan">Kegiatan Lainnya</a></div></div></article>
${others.length?`<section class="news-more"><div class="wrap"><div class="news-head"><h2>Kegiatan Lainnya</h2><a class="see-all" href="#/kegiatan">Lihat Semua →</a></div><div class="news-grid">${others.map(o=>newsCard(o.n,keys[o.k])).join('')}</div></div></section>`:''}`;
  return {title:x.title,html};
}

function newsListView(){
  const list=D.news||[],keys=newsSlugs(list);
  return {title:'Kegiatan Terkini',html:`<section class="page-hero"><div class="wrap"><a class="back" href="#beranda">← Beranda</a><span class="kicker" style="display:block">Kabar dari Lapangan</span><h1>Kegiatan Terkini</h1><p class="lead">Cerita dan dokumentasi kegiatan JRN Foundation bersama masyarakat di seluruh Nusantara.</p></div></section>
<section class="news-more"><div class="wrap"><div class="news-grid">${list.map((x,i)=>newsCard(x,keys[i])).join('')||'<p class="muted">Belum ada kegiatan.</p>'}</div></div></section>`};
}

function aboutView(){
  const a=D.about||{},ap=D.about_page||{},c=D.contact||{},wa=waLink(c);
  const title=ap.title||'Tentang Kami';
  const intro=ap.intro||(a.paragraphs||[])[0]||'';
  const image=ap.image||a.image_main||'';
  const story=ap.story||(a.paragraphs||[]).join('\n\n');
  const vision=ap.vision||(D.quote&&D.quote.text)||'';
  const missions=ap.missions||[];
  const values=ap.values||[];
  const team=ap.team||[];
  const html=`<section class="page-hero"><div class="wrap"><a class="back" href="#beranda">← Beranda</a><span class="kicker" style="display:block">${esc(ap.kicker||'Tentang Kami')}</span><h1>${esc(title)}</h1><p class="lead">${esc(intro)}</p></div></section>
<section class="ab-story"><div class="wrap ab-grid"><div><span class="ab-label">Kisah Kami</span><div class="prose">${md(story)}</div></div>${image?`<div class="ab-photo">${img(image,title)}</div>`:''}</div></section>
${vision?`<section class="ab-vision"><div class="wrap"><span class="ab-label">Visi</span><p>${esc(vision)}</p></div></section>`:''}
${missions.length?`<section class="ab-mission"><div class="wrap"><span class="ab-label">Misi</span><h2 class="ab-h2">Yang Kami Kerjakan</h2><div class="ab-mlist">${missions.map((m,i)=>`<div class="ab-mitem"><b>0${i+1}</b><span>${esc(m)}</span></div>`).join('')}</div></div></section>`:''}
${values.length?`<section class="ab-values"><div class="wrap"><span class="ab-label">Nilai-Nilai</span><h2 class="ab-h2">Yang Kami Pegang</h2><div class="ab-vgrid">${values.map(v=>`<div class="ab-vcard"><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></div>`).join('')}</div></div></section>`:''}
${team.length?`<section class="ab-team"><div class="wrap"><span class="ab-label">Tim</span><h2 class="ab-h2">Orang-Orang di Balik JRN</h2><div class="ab-tgrid">${team.map(t=>`<div class="ab-tcard"><div class="ph">${t.photo?img(t.photo,t.name):''}</div><h3>${esc(t.name)}</h3><span>${esc(t.role)}</span></div>`).join('')}</div></div></section>`:''}
<section class="ab-cta"><div class="wrap"><h2>${esc(ap.cta_text||'Ingin berkolaborasi atau mendukung program kami?')}</h2><div class="join-actions">${wa?`<a class="btn-primary" href="${esc(wa)}" target="_blank" rel="noopener">Hubungi via WhatsApp</a>`:''}<a class="btn-ghost" href="mailto:${esc(c.email)}">Kirim Email</a></div></div></section>`;
  return {title,html};
}

/* ---------- Pengatur halaman (router) ---------- */
function route(){
  if(!D)return;
  let h=location.hash||'';
  try{h=decodeURIComponent(h);}catch(e){}
  const app=document.getElementById('app');
  let m,view='home';
  if((m=h.match(/^#\/berita\/([^/]+)$/)))view='article';
  else if(h==='#/tentang-kami')view='about';
  else if(h==='#/kegiatan')view='news';
  const top=()=>window.scrollTo({top:0,left:0,behavior:'instant'});

  if(view==='home'){
    if(CUR!=='home'){
      app.innerHTML=homeHtml(D);
      CUR='home';
      document.body.classList.remove('sub');
      document.title=BASE_TITLE;
      const id=h.slice(1),el=id&&id[0]!=='/'?document.getElementById(id):null;
      if(el)el.scrollIntoView();else top();
    }
    return;
  }
  const v=view==='article'?articleView(m[1]):view==='about'?aboutView():newsListView();
  app.innerHTML='<main>'+v.html+'</main>'+footerHtml(D);
  CUR=view;
  document.body.classList.add('sub');
  document.title=v.title+' — '+BASE_TITLE.split(' — ')[0];
  top();
}

/* ---------- Mulai ---------- */
function init(d){
  D=d;
  const b=d.brand||{},bn=b.name||'JRN FOUNDATION';
  BRAND=(b.logo?`<img class="brand-logo" src="${esc(b.logo)}" alt="${esc(bn)}">`:`<span class="brand-symbol">${esc(b.symbol||'❧')}</span>`)+`<span class="brand-name">${esc(bn)}</span>`;
  const navBrand=document.querySelector('#navBar .brand');if(navBrand)navBrand.innerHTML=BRAND;
  if(b.page_title){document.title=b.page_title;BASE_TITLE=b.page_title;}
  if(b.favicon){let l=document.querySelector('link[rel~="icon"]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l);}l.href=b.favicon;}
  document.querySelectorAll('.wa-float').forEach(e=>e.remove());
  const wa=waLink(d.contact);
  if(wa){const a=document.createElement('a');a.className='wa-float';a.href=wa;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Chat WhatsApp');a.textContent='💬 WhatsApp';document.body.appendChild(a);}
  route();
}
window.addEventListener('hashchange',route);
fetch('content/site.json',{cache:'no-cache'}).then(r=>r.json()).then(init).catch(e=>{document.getElementById('app').innerHTML='<p style="padding:120px 32px">Konten gagal dimuat. Buka website lewat alamat online (bukan klik dua kali file).</p>';console.error(e)});
