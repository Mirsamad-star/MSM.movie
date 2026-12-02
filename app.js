(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],app=$("#app"),IMG="https://image.tmdb.org/t/p/";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let token=localStorage.getItem("msmToken")||"",user=null,likes=new Map(),counts={},next="#/";
const HEART='<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"/></svg>';
const J=async(u,o={})=>{o.headers=Object.assign({"Content-Type":"application/json"},o.headers||{});if(token)o.headers.Authorization="Bearer "+token;
 const r=await fetch(u,o);let b={};try{b=await r.json()}catch(e){}
 if(!r.ok){let m=b.error||b.status_message||("Xato "+r.status);if(r.status===404&&u.startsWith("/api/"))m="Sayt server.py orqali ochilmagan. start.bat ni ishga tushiring";const e=Error(m);e.status=r.status;throw e}return b};
const api=(p,x="")=>J(`/api${p}?language=en-US${x}`);
const toast=m=>{const t=document.createElement("div");t.className="toast";t.textContent=m;$("#toasts").append(t);setTimeout(()=>t.remove(),3500)};
const fromT=m=>({id:"t"+m.id,rid:m.id,src:"t",title:m.title,about:m.overview,poster:m.poster_path&&IMG+"w342"+m.poster_path,back:m.backdrop_path&&IMG+"original"+m.backdrop_path,rate:m.vote_average,year:(m.release_date||"").slice(0,4)});
const cache={};const reg=x=>{cache[x.id]=Object.assign(cache[x.id]||{},x);return x};
const US="&with_origin_country=US&with_original_language=en&include_adult=false&vote_count.gte=200";
const GEN=[["Jangari",28],["Komediya",35],["Dahshat",27],["Fantastika",878],["Drama",18],["Multfilm",16],["Sarguzasht",12],["Triller",53],["Romantik",10749],["Fentezi",14],["Jinoyat",80],["Oilaviy",10751]];

/* ---------- auth ---------- */
async function boot(){
 if(token){try{user=(await J("/api/auth/me")).user;const l=await J("/api/likes");l.items.forEach(m=>{reg(m);likes.set(m.id,m)})}catch(e){token="";localStorage.removeItem("msmToken")}}
 userUI();route();
}
function userUI(){$("#usr").innerHTML=user?`<div class="av" title="${esc(user.email)}">${esc(user.name[0].toUpperCase())}</div><span class="muted">${esc(user.name)}</span><button class="btn gh sm" id="lo">Chiqish</button>`:`<a class="btn gh sm" href="#/login">Kirish</a><a class="btn sm" href="#/register">Ro'yxatdan o'tish</a>`;
 const lo=$("#lo");if(lo)lo.onclick=async()=>{try{await J("/api/auth/logout",{method:"POST",body:"{}"})}catch(e){}token="";user=null;likes.clear();localStorage.removeItem("msmToken");userUI();toast("Hisobdan chiqdingiz");location.hash="#/"}}
const needLogin=msg=>{next=location.hash||"#/";closeM();toast(msg||"Davom etish uchun kiring yoki ro'yxatdan o'ting");location.hash="#/login"};
async function toggleLike(id,btn){
 if(!user)return needLogin("Yoqtirish uchun avval kiring");
 try{const r=await J("/api/like",{method:"POST",body:JSON.stringify({movie:cache[id]})});
  if(r.liked&&btn_(id))burst(btn_(id));r.liked?likes.set(id,cache[id]):likes.delete(id);counts[id]=r.count;
  $$(`[data-lk="${id}"]`).forEach(b=>{b.classList.toggle("on",r.liked);b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop")});
  $$(`[data-cn="${id}"]`).forEach(c=>c.textContent="♥ "+r.count);
  const h=$(`#mh[data-id="${id}"]`);if(h){h.classList.toggle("on",r.liked);h.querySelector("span").textContent=r.liked?"Yoqdi":"Yoqtirish"}
  if(location.hash==="#/favorites")route(true)}catch(e){toast(e.message)}}
const btn_=id=>document.querySelector(`[data-lk="${id}"],#mh[data-id="${id}"]`);
function burst(b){const r=b.getBoundingClientRect();for(let i=0;i<10;i++){const p=document.createElement("i");p.className="bp";p.style.left=r.left+r.width/2+"px";p.style.top=r.top+r.height/2+"px";const an=i/10*6.28,d=30+Math.random()*30;p.style.setProperty("--dx",Math.cos(an)*d+"px");p.style.setProperty("--dy",Math.sin(an)*d+"px");document.body.append(p);setTimeout(()=>p.remove(),800)}}
async function loadCounts(items){const ids=items.map(i=>i.id).filter(i=>!(i in counts));if(!ids.length)return;
 try{const c=await J("/api/likecounts?ids="+ids.join(","));Object.assign(counts,c);ids.forEach(i=>$$(`[data-cn="${i}"]`).forEach(e=>e.textContent="♥ "+(counts[i]||0)))}catch(e){}}

/* ---------- cards ---------- */
const card=x=>{reg(x);return `<div class="card rv" data-id="${x.id}" tabindex="0" role="button" aria-label="${esc(x.title)}"><img loading="lazy" src="${x.poster}" alt="${esc(x.title)}">${x.rate?`<i class="rt">★ ${(+x.rate).toFixed(1)}</i>`:""}<button class="lk ${likes.has(x.id)?"on":""}" data-lk="${x.id}" aria-label="Yoqtirish">${HEART}</button><span class="cnt" data-cn="${x.id}">♥ ${counts[x.id]||0}</span><span class="sh"></span><b>${esc(x.title)}</b></div>`};
const cards=items=>items.map(card).join("");
const skel=n=>`<section class="pg"><div class="grid">${Array(n).fill('<div class="sk"></div>').join("")}</div></section>`;
function after(items){reveal();if(items)loadCounts(items)}
function reveal(){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.08});$$(".rv:not(.in)").forEach((e,i)=>{e.style.transitionDelay=Math.min(i%12,11)*45+"ms";io.observe(e)})}

/* ---------- pages ---------- */
let heroT,heroI=0;
async function home(){
 app.innerHTML=skel(8);
 const R=[["Bu hafta trendda","/trending/movie/week",""],["Hozir kinoteatrlarda","/movie/now_playing","&region=US"],["Tez orada chiqadi","/movie/upcoming","&region=US"],["Eng yaxshi Hollywood kinolari","/discover/movie","&sort_by=vote_average.desc&vote_count.gte=3000&with_origin_country=US&with_original_language=en"],["Jangari kinolar","/discover/movie","&sort_by=popularity.desc&with_genres=28"+US],["Multfilmlar","/discover/movie","&sort_by=popularity.desc&with_genres=16"+US],["Komediya","/discover/movie","&sort_by=popularity.desc&with_genres=35"+US],["Dahshat","/discover/movie","&sort_by=popularity.desc&with_genres=27"+US],["Fantastika","/discover/movie","&sort_by=popularity.desc&with_genres=878"+US],["O'zbek kinolari","/discover/movie","&with_original_language=uz&sort_by=popularity.desc&include_adult=false"]];
 const d=await Promise.allSettled(R.map(r=>api(r[1],r[2])));
 const rows=d.map((x,i)=>({t:R[i][0],items:x.status==="fulfilled"?x.value.results.map(fromT).filter(m=>m.poster):[]})).filter(r=>r.items.length);
 if(!rows.length)throw Error(d[0].reason?d[0].reason.message:"Ma'lumot bo'sh");
 const tops=rows[0].items.filter(x=>x.back&&x.about).slice(0,6);tops.forEach(reg);
 const cf=rows[0].items.slice(0,9).map(reg);
 app.innerHTML=`<section class="hero" id="hero"></section><section class="row"><h2>3D karusel</h2><div class="cf"><div class="cfi">${cf.map((m,i)=>`<div class="cfc" data-id="${m.id}" style="--i:${i}"><img src="${m.poster}" alt="${esc(m.title)}"></div>`).join("")}</div></div></section>`+rows.map(r=>`<section class="row"><h2>${esc(r.t)}</h2><div class="sc">${cards(r.items)}</div></section>`).join("");
 const setHero=i=>{const h=tops[i];if(!h)return;heroI=i;$("#hero").innerHTML=`<div class="bgi" style="background-image:url(${h.back})"></div><div class="tx st"><span class="tag">Premium tavsiya</span><h1>${esc(h.title)}</h1><div class="meta"><span class="chip">★ ${(+h.rate).toFixed(1)}</span><span class="chip">${esc(h.year)}</span></div><p>${esc(h.about.slice(0,230))}${h.about.length>230?"…":""}</p><button class="btn" data-id="${h.id}">▶ Batafsil va treyler</button></div><div class="stack" id="stk">${[1,2,3].map(k=>{const m=tops[(i+k)%tops.length];return `<img data-id="${m.id}" src="${m.poster}" alt="${esc(m.title)}">`}).join("")}</div><div class="dots">${tops.map((_,k)=>`<b data-h="${k}" class="${k===i?"on":""}"></b>`).join("")}</div>`;
  const hr=$("#hero"),sk=$("#stk");hr.onmousemove=e=>{const r=hr.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;if(sk)sk.style.transform=`rotateY(${x*30}deg) rotateX(${-y*20}deg)`};
  $$(".dots b").forEach(b=>b.onclick=()=>{clearInterval(heroT);setHero(+b.dataset.h);heroT=setInterval(()=>setHero((heroI+1)%tops.length),7000)})};
 setHero(0);clearInterval(heroT);heroT=setInterval(()=>{if(location.hash==="#/"||location.hash==="")setHero((heroI+1)%tops.length);else clearInterval(heroT)},7000);
 after(rows.flatMap(r=>r.items));
}
function browse(cfg){
 const f={genre:cfg.genre||"",sort:"popularity.desc",rate:0,year:"",reg:cfg.reg||"US",page:1};
 app.innerHTML=`<div class="banner st"><h1>${cfg.title}</h1><p>${cfg.sub}</p></div><section class="pg"><div class="flt" id="fl">
 <label>Saralash<select id="fs"><option value="popularity.desc">Mashhurlik</option><option value="vote_average.desc">Reyting</option><option value="primary_release_date.desc">Yangi</option><option value="revenue.desc">Kassa</option></select></label>
 <label>Davr<select id="fy"><option value="">Hammasi</option><option value="2020-2030">2020 va keyin</option><option value="2010-2019">2010-yillar</option><option value="2000-2009">2000-yillar</option><option value="1980-1999">1980–1999</option><option value="1900-1979">Klassika</option></select></label>
 <label>Mamlakat<select id="fr"><option value="US">Hollywood</option><option value="">Hammasi</option><option value="uz">O'zbek</option></select></label>
 <label>Min. reyting: <b id="rv">0</b><input type="range" id="fm" min="0" max="9" step="0.5" value="0"></label></div>
 ${cfg.genre?"":`<div class="gch" id="gc"><button class="on" data-g="">Hammasi</button>${GEN.map(g=>`<button data-g="${g[1]}">${g[0]}</button>`).join("")}</div>`}
 <div class="grid" id="gr"></div><div class="more"><button class="btn gh" id="mr">Yana yuklash</button></div></section>`;
 $("#fr").value=f.reg;
 const run=async(append)=>{const gr=$("#gr");if(!append){gr.innerHTML=Array(10).fill('<div class="sk"></div>').join("");f.page=1}
  let x=`&sort_by=${f.sort}&page=${f.page}&include_adult=false&vote_count.gte=${f.sort.startsWith("vote")?1000:100}&vote_average.gte=${f.rate}`;
  if(f.genre)x+="&with_genres="+f.genre;if(cfg.exclude)x+="&without_genres="+cfg.exclude;
  if(f.reg==="US")x+="&with_origin_country=US&with_original_language=en";if(f.reg==="uz")x=x.replace(/vote_count\.gte=\d+/,"vote_count.gte=0")+"&with_original_language=uz";
  if(f.year){const[a,b]=f.year.split("-");x+=`&primary_release_date.gte=${a}-01-01&primary_release_date.lte=${b}-12-31`}
  try{const r=await api("/discover/movie",x),it=r.results.map(fromT).filter(m=>m.poster);
   if(!append)gr.innerHTML="";if(!it.length&&!append)gr.innerHTML='<div class="empty"><div class="big">🎬</div><p>Hech narsa topilmadi. Filterni o\'zgartiring.</p></div>';
   gr.insertAdjacentHTML("beforeend",cards(it));$("#mr").style.display=f.page>=r.total_pages?"none":"";after(it)}catch(e){gr.innerHTML=`<p class="muted">${esc(e.message)}</p>`}};
 $("#fs").onchange=e=>{f.sort=e.target.value;run()};$("#fy").onchange=e=>{f.year=e.target.value;run()};$("#fr").onchange=e=>{f.reg=e.target.value;run()};
 $("#fm").oninput=e=>$("#rv").textContent=e.target.value;$("#fm").onchange=e=>{f.rate=e.target.value;run()};
 $("#mr").onclick=()=>{f.page++;run(true)};
 const gc=$("#gc");if(gc)gc.onclick=e=>{const b=e.target.closest("button");if(!b)return;$$("#gc button").forEach(x=>x.classList.toggle("on",x===b));f.genre=b.dataset.g;run()};
 run();
}
let ftab="likes";
function favorites(){
 if(!user){app.innerHTML=`<div class="empty" style="padding-top:140px"><div class="big">❤️</div><h2>Mening kinolarim</h2><p>Ko'rish uchun hisobingizga kiring.</p><br><a class="btn" href="#/login">Kirish</a></div>`;return}
 let wl=[];try{wl=JSON.parse(localStorage.getItem("msmWL"+user.id)||"[]")}catch(e){}wl.forEach(reg);
 const it=ftab==="likes"?[...likes.values()].reverse():wl;
 app.innerHTML=`<div class="banner st"><h1>Mening kinolarim</h1><p>Yoqqanlar va keyinroq ko'rish ro'yxati.</p></div><section class="pg"><div class="gch" id="ft"><button data-t="likes" class="${ftab==="likes"?"on":""}">♥ Yoqqanlar (${likes.size})</button><button data-t="wl" class="${ftab==="wl"?"on":""}">🔖 Keyinroq (${wl.length})</button></div>${it.length?`<div class="grid">${cards(it)}</div>`:`<div class="empty"><div class="big">🎞️</div><p>Bu yerda hali hech narsa yo'q.</p></div>`}</section>`;
 $("#ft").onclick=e=>{const b=e.target.closest("button");if(b){ftab=b.dataset.t;favorites()}};after(it)}
async function search(q){
 app.innerHTML=`<div class="banner st"><h1>«${esc(q)}»</h1><p>Qidiruv natijalari</p></div>`+skel(10);
 const r=await api("/search/movie","&include_adult=false&query="+encodeURIComponent(q)),it=r.results.map(fromT).filter(x=>x.poster);
 app.innerHTML=`<div class="banner"><h1>«${esc(q)}»</h1><p>${it.length} ta natija</p></div><section class="pg">${it.length?`<div class="grid">${cards(it)}</div>`:`<div class="empty"><div class="big">🔍</div><p>Hech narsa topilmadi.</p></div>`}</section>`;after(it);
}
function authPage(mode){
 if(user){location.hash="#/";return}const reg=mode==="register";
 app.innerHTML=`<div class="auth"><form class="ac" id="af" novalidate><h1>${reg?"Hisob yaratish":"Xush kelibsiz"}</h1><p class="s">${reg?"Bepul ro'yxatdan o'ting va kinolarni tomosha qiling":"Davom etish uchun hisobingizga kiring"}</p>
 ${reg?'<label>Ism<input name="name" autocomplete="name" required></label>':""}<label>Email<input name="email" type="email" autocomplete="email" required></label><label>Parol<input name="password" type="password" minlength="8" autocomplete="${reg?"new":"current"}-password" required></label>
 ${reg?'<div class="pwm"><i id="pwb"></i></div>':""}<label class="sp"><input type="checkbox" id="spw">Parolni ko'rsatish</label><div class="err" id="er"></div><button class="btn" type="submit">${reg?"Ro'yxatdan o'tish":"Kirish"}</button><p class="alt">${reg?'Hisobingiz bormi? <a href="#/login">Kirish</a>':'Hisobingiz yo\'qmi? <a href="#/register">Ro\'yxatdan o\'tish</a>'}</p></form></div>`;
const pw=$("#af [name=password]");$("#spw").onchange=e=>pw.type=e.target.checked?"text":"password";
 if(reg)pw.oninput=()=>{const v=pw.value;let sc=(v.length>=8)+(/[A-Z]/.test(v)&&/[a-z]/.test(v))+/\d/.test(v)+/[^\w]/.test(v)+(v.length>=12);const b=$("#pwb");b.style.width=sc*20+"%";b.style.background=sc<3?"var(--rd)":sc<4?"var(--ac)":"#3ddc84"};
 $("#af").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),b=e.target.querySelector("button");if(reg&&(d.password.length<8||!/\d/.test(d.password)||!/[A-Za-z]/.test(d.password))){$("#er").textContent="Parol kamida 8 ta belgi, harf va raqamdan iborat bo'lsin";return}b.disabled=true;$("#er").textContent="";
  try{const r=await J("/api/auth/"+mode,{method:"POST",body:JSON.stringify(d)});token=r.token;user=r.user;localStorage.setItem("msmToken",token);
   const l=await J("/api/likes");l.items.forEach(m=>{reg_(m)});userUI();toast("Salom, "+user.name+"! 🎬");const n=next;next="#/";location.hash=n&&!n.startsWith("#/log")&&!n.startsWith("#/reg")?n:"#/"}
  catch(er){$("#er").textContent=er.message;b.disabled=false}};
 const reg_=m=>{reg_.f=1;cache[m.id]=Object.assign(cache[m.id]||{},m);likes.set(m.id,m)};
}


const AR=async(q,pg)=>{const s="collection:feature_films AND mediatype:movies"+(q?` AND title:(${q.replace(/[^\w\s\u0400-\u04ff-]/g,"")})`:"");
 const r=await fetch("https://archive.org/advancedsearch.php?q="+encodeURIComponent(s)+"&fl[]=identifier&fl[]=title&fl[]=year&sort[]=downloads+desc&rows=40&page="+pg+"&output=json");return (await r.json()).response};
function freePage(){
 app.innerHTML=`<div class="banner st"><h1>Bepul to'liq filmlar 🎞️</h1><p>Internet Archive'dagi ochiq (public domain) filmlar — to'liq, qonuniy va bepul. Ko'rish uchun hisob kerak.</p></div><section class="pg"><div class="flt"><label>Qidirish<input id="fq" type="search" placeholder="Masalan: dracula" style="background:#12121c;border:1px solid var(--bd);border-radius:10px;padding:8px 12px;min-width:240px;outline:0"></label></div><div class="grid" id="fg"></div><div class="more"><button class="btn gh" id="fm2">Yana yuklash</button></div></section>`;
 let pg=1,q="",tt;const run=async ap=>{const g=$("#fg");if(!ap){g.innerHTML=Array(10).fill('<div class="sk"></div>').join("");pg=1}
  try{const r=await AR(q,pg),d=r.docs||[];if(!ap)g.innerHTML="";if(!d.length&&!ap)g.innerHTML='<div class="empty"><div class="big">🎬</div><p>Topilmadi.</p></div>';
   g.insertAdjacentHTML("beforeend",d.map(f=>`<div class="card rv" data-f="${esc(f.identifier)}" data-ft="${esc(f.title)}" tabindex="0"><img loading="lazy" src="https://archive.org/services/img/${encodeURIComponent(f.identifier)}" alt="${esc(f.title)}"><i class="rt">${esc(f.year||"")}</i><span class="sh"></span><b>${esc(f.title)}</b></div>`).join(""));
   $("#fm2").style.display=pg*40>=r.numFound?"none":"";reveal()}catch(e){g.innerHTML='<p class="muted">Internet Archive bilan aloqa yo\'q. Internetni tekshiring.</p>'}};
 $("#fq").oninput=e=>{clearTimeout(tt);tt=setTimeout(()=>{q=e.target.value.trim();run()},450)};$("#fm2").onclick=()=>{pg++;run(true)};run();
}
function showFree(id,title){if(!user)return needLogin("Filmni ko'rish uchun kiring yoki ro'yxatdan o'ting");
 const m=$("#modal");m.hidden=false;m.innerHTML=`<div class="box" role="dialog"><button class="x" aria-label="Yopish">×</button><div class="in" style="margin-top:0;padding-top:30px"><h2>${esc(title)}</h2><p class="muted">To'liq film · Internet Archive</p><div class="vid"><iframe src="https://archive.org/embed/${encodeURIComponent(id)}" allow="fullscreen" allowfullscreen></iframe></div></div></div>`}
/* ---------- modal ---------- */
const closeM=()=>{const m=$("#modal");m.hidden=true;m.innerHTML=""};
const lnk=(x,rg,n)=>{let h=rg&&rg.link||`https://www.themoviedb.org/movie/${x.rid}/watch`;if(!/^https:\/\//.test(h))h=`https://www.themoviedb.org/movie/${x.rid}/watch`;
 return (n&&n.length?`<h3 style="margin:18px 0 8px">Qayerda to'liq ko'rish mumkin</h3><div class="gch">${n.map(z=>`<span class="chip">${esc(z)}</span>`).join("")}</div>`:"")+`<a class="watch" target="_blank" rel="noopener noreferrer" href="${esc(h)}"><span>🎬 Kinoni to'liq ko'rish uchun shu yerni bosing</span><em>↗</em></a>`};
function show(x){
 const m=$("#modal");m.hidden=false;
 m.innerHTML=`<div class="box" role="dialog" aria-modal="true"><button class="x" aria-label="Yopish">×</button><div class="bk" style="background-image:url(${x.back||x.poster})"></div><div class="in" data-m="${x.id}"><h2 id="tt">${esc(x.title)}</h2><p class="muted" id="mt">${esc([x.year,x.rate&&"★ "+(+x.rate).toFixed(1)].filter(Boolean).join("  ·  "))}</p><p id="ab" style="margin-top:12px">${esc(x.about)||"Yuklanmoqda..."}</p>
 <div class="acts"><button class="btn" id="pl">▶ Treylerni ko'rish</button><button class="btn gh hrt ${likes.has(x.id)?"on":""}" id="mh" data-id="${x.id}">${HEART}<span>${likes.has(x.id)?"Yoqdi":"Yoqtirish"}</span></button><span class="chip" data-cn="${x.id}" style="align-self:center">♥ ${counts[x.id]||0}</span><button class="btn gh" id="mw"><span></span></button><button class="btn gh" id="ms">🔗 Ulashish</button></div><div id="tr"></div><div id="wp"></div><div id="ex"></div></div></div>`;
 loadCounts([x]);let vids=[];
 $("#wp").innerHTML=lnk(x);
 const wl=()=>{try{return JSON.parse(localStorage.getItem("msmWL"+(user?user.id:""))||"[]")}catch(e){return[]}};
 const wup=()=>{$("#mw span").textContent=wl().some(i=>i.id===x.id)?"🔖 Ro'yxatda":"🔖 Keyinroq"};wup();
 $("#mw").onclick=()=>{if(!user)return needLogin("Ro'yxat uchun kiring");let w=wl();w=w.some(i=>i.id===x.id)?w.filter(i=>i.id!==x.id):[cache[x.id],...w];localStorage.setItem("msmWL"+user.id,JSON.stringify(w.slice(0,200)));wup();toast("Yangilandi")};
 $("#ms").onclick=async()=>{const u=location.origin+location.pathname+"#/movie/"+x.rid;try{await navigator.clipboard.writeText(u);toast("Havola nusxalandi 🔗")}catch(e){toast(u)}};
 $("#mh").onclick=()=>toggleLike(x.id);
 $("#pl").onclick=()=>{if(!user)return needLogin("Videoni ko'rish uchun kiring yoki ro'yxatdan o'ting");
  if(!vids.length)return toast("Bu kino uchun video topilmadi. Pastdagi «Qayerda ko'rish» dan foydalaning");
  const em=k=>`https://www.youtube.com/embed/${k}?autoplay=1&rel=0`;
  $("#tr").innerHTML=`<div class="vid"><iframe id="vf" src="${em(vids[0].key)}" allow="autoplay;encrypted-media;fullscreen" allowfullscreen></iframe></div><div class="gch" id="vp" style="margin-top:12px">${vids.slice(0,8).map((v,i)=>`<button class="${i?"":"on"}" data-k="${v.key}">${esc(v.type)}: ${esc(v.name.slice(0,26))}</button>`).join("")}</div>`;
  $("#vp").onclick=e=>{const b=e.target.closest("button");if(!b)return;$$("#vp button").forEach(z=>z.classList.toggle("on",z===b));$("#vf").src=em(b.dataset.k)}};
 (async()=>{try{const p=(await J(`/api/movie/${x.rid}/watch/providers`)).results||{},rg=p.US||p.GB||Object.values(p)[0];const e=$(".in");if(!e||e.dataset.m!==x.id)return;
  const n=[...new Set([...(rg&&rg.flatrate||[]),...(rg&&rg.free||[]),...(rg&&rg.rent||[]),...(rg&&rg.buy||[])].map(z=>z.provider_name))].slice(0,10);
  $("#wp").innerHTML=lnk(x,rg,n)}catch(e){}})();
 (async()=>{try{const d=await J(`/api/movie/${x.rid}?language=uz-UZ&append_to_response=videos,credits,similar&include_video_language=en,uz,null`);
  if(!d.overview)d.overview=(await J(`/api/movie/${x.rid}?language=en-US`)).overview;
  const e=$(".in");if(!e||e.dataset.m!==x.id)return;
  $("#tt").textContent=d.title||x.title;$("#ab").textContent=d.overview||"Tavsif yo'q.";
  $("#mt").textContent=[x.year,x.rate&&"★ "+(+x.rate).toFixed(1),d.runtime&&d.runtime+" daqiqa",(d.genres||[]).map(g=>g.name).join(", ")].filter(Boolean).join("  ·  ");
  const vs=d.videos.results.filter(v=>v.site==="YouTube"),v=vs.find(v=>v.type==="Trailer")||vs[0];vids=[...vs].sort((p,q)=>(q.type==="Trailer")-(p.type==="Trailer"));
  const cs=(d.credits&&d.credits.cast||[]).slice(0,8),sm=((d.similar&&d.similar.results)||[]).map(fromT).filter(z=>z.poster).slice(0,10);
  $("#ex").innerHTML=(cs.length?`<h3 style="margin:18px 0 8px">Aktyorlar</h3><div class="gch">${cs.map(c=>`<span class="chip">${esc(c.name)}</span>`).join("")}</div>`:"")+(sm.length?`<h3 style="margin:18px 0 4px">O'xshash kinolar</h3><div class="sc">${cards(sm)}</div>`:"");reveal();loadCounts(sm)}catch(e){}})();
}

/* ---------- events ---------- */
document.addEventListener("click",e=>{
 const r=e.target.closest(".btn");if(r){const s=document.createElement("span"),b=r.getBoundingClientRect(),d=Math.max(b.width,b.height);s.className="rip";s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-b.left-d/2}px;top:${e.clientY-b.top-d/2}px`;r.append(s);setTimeout(()=>s.remove(),600)}
 const lk=e.target.closest("[data-lk]");if(lk){e.stopPropagation();return toggleLike(lk.dataset.lk)}
 if(e.target.closest(".x")||e.target.id==="modal")return closeM();
 const ff=e.target.closest("[data-f]");if(ff)return showFree(ff.dataset.f,ff.dataset.ft);
 const c=e.target.closest("[data-id]:not(#mh)");if(c&&cache[c.dataset.id])show(cache[c.dataset.id])});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeM();if(e.key==="Enter"&&e.target.classList.contains("card"))show(cache[e.target.dataset.id])});
// 3D tilt
document.addEventListener("mousemove",e=>{const c=e.target.closest(".card,.ac");if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,k=c.classList.contains("ac")?6:18;c.style.setProperty("--rx",(-y*k)+"deg");c.style.setProperty("--ry",(x*k)+"deg")});
document.addEventListener("mouseout",e=>{const c=e.target.closest(".card,.ac");if(c&&!c.contains(e.relatedTarget)){c.style.setProperty("--rx","0deg");c.style.setProperty("--ry","0deg")}});
addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();$("#q").focus()}});
addEventListener("scroll",()=>$("#hd").classList.toggle("sc",scrollY>20),{passive:true});
$("#rnd").onclick=async()=>{try{const r=await api("/discover/movie",`&sort_by=popularity.desc&page=${1+Math.floor(Math.random()*15)}&include_adult=false&vote_count.gte=500&with_origin_country=US&with_original_language=en`),it=r.results.map(fromT).filter(m=>m.poster);show(reg(it[Math.floor(Math.random()*it.length)]))}catch(e){toast(e.message)}};
addEventListener("mousemove",e=>{$("#cur").style.transform=`translate(${e.clientX}px,${e.clientY}px)`},{passive:true});
addEventListener("scroll",()=>{const d=document.documentElement;$("#prog").style.width=scrollY/Math.max(1,d.scrollHeight-innerHeight)*100+"%"},{passive:true});
let t;$("#q").oninput=e=>{clearTimeout(t);const v=e.target.value.trim();t=setTimeout(()=>{location.hash=v?"#/search/"+encodeURIComponent(v):"#/"},450)};

/* ---------- router ---------- */
async function route(){
 closeM();const h=location.hash||"#/",p=h.split("/")[1]||"home",key=p===""?"home":p;
 $$("#nav a").forEach(a=>a.classList.toggle("on",a.dataset.r===(key==="search"?"":key)));
 if(key!=="search")$("#q").value="";scrollTo(0,0);app.style.animation="none";void app.offsetWidth;app.style.animation="";
 try{
  if(key==="home")await home();
  else if(key==="movies")browse({title:"Barcha kinolar",sub:"Janr, davr, reyting bo'yicha filtrlang"});
  else if(key==="action")browse({title:"Jangari kinolar 💥",sub:"Portlashlar, quvish va jang sahnalari",genre:28});
  else if(key==="cartoons")browse({title:"Multfilmlar 🎈",sub:"Butun oila uchun animatsiya olami",genre:16});
  else if(key==="movie"){const id=+h.split("/")[2];if(!Number.isInteger(id)||id<1)throw Error("Noto'g'ri havola");const d=await J(`/api/movie/${id}?language=en-US`);const x=reg(fromT(d));await home();show(x)}
  else if(key==="free")freePage();
  else if(key==="favorites")favorites();
  else if(key==="search")await search(decodeURIComponent(h.split("/").slice(2).join("/")));
  else if(key==="login")authPage("login");
  else if(key==="register")authPage("register");
  else location.hash="#/";
 }catch(e){app.innerHTML=`<div class="empty" style="padding-top:140px"><div class="big">⚠️</div><p>${esc(e.message)}</p><br><button class="btn" id="rl">Qayta urinish</button></div>`;$("#rl").onclick=()=>location.reload()}
}
addEventListener("hashchange",()=>route());

/* ---------- 3D starfield ---------- */
(()=>{const c=$("#bg"),x=c.getContext("2d");let W,H,mx=0,my=0;const N=matchMedia("(max-width:700px)").matches?70:150,S=[];
 const rs=()=>{W=c.width=innerWidth;H=c.height=innerHeight};rs();addEventListener("resize",rs);
 const mk=()=>({x:(Math.random()-.5)*W*2,y:(Math.random()-.5)*H*2,z:Math.random()*W,c:Math.random()<.2?"255,176,32":"170,150,255"});for(let i=0;i<N;i++)S.push(mk());
 addEventListener("mousemove",e=>{mx=(e.clientX/W-.5)*120;my=(e.clientY/H-.5)*120});
 (function f(){x.clearRect(0,0,W,H);for(const s of S){s.z-=.8;if(s.z<=1){Object.assign(s,mk());s.z=W}
  const k=W/s.z,px=s.x*k/2+W/2-mx*k/4,py=s.y*k/2+H/2-my*k/4,r=Math.max(.2,(1-s.z/W)*2.4);
  x.beginPath();x.fillStyle=`rgba(${s.c},${(1-s.z/W)*.8})`;x.arc(px,py,r,0,7);x.fill()}requestAnimationFrame(f)})()})();

boot();
})();
