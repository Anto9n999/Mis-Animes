{
const $=s=>document.querySelector(s),D=$('#dlg'),C=window.CONFIG||{},online=!!(C.url&&C.key);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const url=u=>/^https:\/\//.test(u||'')?esc(u):'';
// Criterios y pesos de la pestaña "Puntuaje" (suman 10)
const CRIT=[['Originalidad',1.5,'¿Cómo de original es la idea?'],['Animación',1.5,'¿Qué tal es la animación?'],['Trama',2,'¿Qué tal es la historia?'],['Adictividad',1,'¿Cuánto te enganchó?'],['Final o provisional',1,'¿Qué te pareció el final (o cómo va por ahora)?'],['Valoración personal',1,'¿Cuánto te gustó a ti, personalmente?'],['Emoción',1,'¿Cuánto te hizo sentir?'],['Recomendable',1,'¿Cuánto se lo recomendarías a alguien?']];
const RANGOS=[['Basura',0],['Horrible',5],['Malo',7],['Aceptable',7.95],['Bueno',8.41],['Recomendado',8.61],['Muy bueno',8.95],['TOP',9.6],['Pick',10]];
const rango=n=>{let r=0;RANGOS.forEach((x,i)=>{if(n>=x[1])r=i});return r};
const fmt=n=>n==null?'–':String(n).replace('.',',');
const num=s=>{const t=String(s).trim().replace(',','.');const n=Number(t);return t!==''&&n>=0&&n<=10?n:null};
const hecho=a=>Array.isArray(a.crit)&&a.crit.length===8&&a.crit.every(v=>typeof v==='number');
const nueva=a=>Math.round(CRIT.reduce((s,c,i)=>s+a.crit[i]*c[1]/10,0)*100)/100;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let L=[],clave='',filtro=null;
const lee=k=>{try{return localStorage.getItem(k)}catch{return null}};
const pon=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
const completo=()=>L.length>0&&L.every(hecho);
const nota=a=>completo()?nueva(a):a.nota;
// Orden en que los vio: Kimetsu (id 11 en la hoja) es el 1; los anteriores no cuentan.
const PRIMERO=11;let ORD=new Map;
const ordena=()=>{ORD=new Map(L.filter(a=>a.id>=PRIMERO).sort((a,b)=>a.id-b.id).map((a,i)=>[a.id,i+1]))};
const edita=()=>!online||!!clave;

/* ---------- Guardado ---------- */
const api=async(ruta,cuerpo)=>{const r=await fetch(C.url+'/rest/v1/'+ruta,{method:cuerpo?'POST':'GET',headers:{apikey:C.key,Authorization:'Bearer '+C.key,'Content-Type':'application/json'},body:cuerpo&&JSON.stringify(cuerpo)});if(!r.ok)throw Error((await r.json().catch(()=>({}))).message||'Error '+r.status);const t=await r.text();return t?JSON.parse(t):null};
async function carga(){
  if(!online){try{L=JSON.parse(lee('animes.v1'))||structuredClone(window.DATOS)}catch{L=structuredClone(window.DATOS)}return}
  clave=lee('animes.clave')||'';let o=0,p;L=[];do{p=await api('animes?select=datos&order=id&limit=1000&offset='+o);L.push(...p.map(x=>x.datos));o+=1000}while(p.length===1000);
}
// Aplica el cambio solo si se ha podido guardar.
async function guarda(a){
  const N=L.some(x=>x.id===a.id)?L.map(x=>x.id===a.id?a:x):[...L,a];
  try{if(online)await api('rpc/anime_guardar',{p_clave:clave,p_id:a.id,p_datos:a});else if(!pon('animes.v1',JSON.stringify(N)))throw Error('el navegador no deja guardar')}
  catch(e){avisa('No se ha guardado: '+e.message);return false}
  const antes=completo();L=N;pinta();if(!antes&&completo())avisa('¡Todos los cuestionarios hechos! Ya se ven las notas nuevas.');return true}
async function borra(a){
  const N=L.filter(x=>x.id!==a.id);
  try{if(online)await api('rpc/anime_borrar',{p_clave:clave,p_id:a.id});else if(!pon('animes.v1',JSON.stringify(N)))throw Error('el navegador no deja guardar')}
  catch(e){avisa('No se ha borrado: '+e.message);return}
  L=N;D.close();pinta();avisa('Borrado: '+a.titulo,()=>guarda(a))}
let tAviso;function avisa(t,des){const A=$('#aviso');A.textContent=t;if(des){const b=document.createElement('button');b.textContent='Deshacer';b.onclick=()=>{A.classList.remove('on');des()};A.append(b)}
  (D.open?D:document.body).append(A);A.classList.add('on');clearTimeout(tAviso);tAviso=setTimeout(()=>A.classList.remove('on'),des?9000:4500)}
D.addEventListener('close',()=>{document.body.append($('#aviso'))});

/* ---------- Lista ---------- */
const por=(a,extra='')=>`<span class="por"><span class="sin">${esc(a.titulo)}</span>${url(a.img)?`<img src="${url(a.img)}" alt="" loading="lazy" style="position:relative" onerror="this.remove()">`:''}${extra}</span>`;
const numHtml=a=>ORD.has(a.id)?`<span class="num" title="Orden en que lo vi">${ORD.get(a.id)}</span>`:'';
const notaHtml=a=>`<span class="nota">${fmt(nota(a))}${completo()?`<small>antes ${fmt(a.nota)}</small>`:''}</span>`;
function pinta(){
  ordena();
  const n=L.length,m=n?L.reduce((s,a)=>s+nota(a),0)/n:0,hechos=L.filter(hecho).length;
  $('#resumen').textContent=`${n} animes, nota media ${fmt(Math.round(m*100)/100)}`;
  $('#b-anadir').hidden=!edita();$('#b-cuest').hidden=!edita()||completo();$('#b-cuest').textContent=`Cuestionario ${hechos}/${n}`;
  const cs=RANGOS.map((_,i)=>L.filter(a=>rango(nota(a))===i).length),mx=Math.max(1,...cs);
  $('#rangos').innerHTML=RANGOS.map((r,i)=>`<button class="rango" data-i="${i}" aria-pressed="${filtro===i}"><b>${cs[i]}</b><i style="height:${Math.max(3,cs[i]/mx*85)}px"></i><span>${r[0]}</span></button>`).join('');
  const G=$('#f-genero'),v=G.value;G.innerHTML='<option value="">Todos los géneros</option>'+[...new Set(L.flatMap(a=>a.generos||[]))].sort().map(g=>`<option value="${esc(g)}">${esc(GEN[g]||g)}</option>`).join('');G.value=v;if(G.selectedIndex<0)G.value='';
  lista()}
const GEN={Action:'Acción',Adventure:'Aventura',Comedy:'Comedia',Drama:'Drama',Ecchi:'Ecchi',Fantasy:'Fantasía',Horror:'Terror','Mahou Shoujo':'Chicas mágicas',Mecha:'Mecha',Music:'Música',Mystery:'Misterio',Psychological:'Psicológico',Romance:'Romance','Sci-Fi':'Ciencia ficción','Slice of Life':'Vida cotidiana',Sports:'Deportes',Supernatural:'Sobrenatural',Thriller:'Thriller'};
function lista(){
  const q=norm($('#f-busca').value.trim()),g=$('#f-genero').value,o=$('#f-orden').value;
  const V=L.filter(a=>(filtro===null||rango(nota(a))===filtro)&&(!g||(a.generos||[]).includes(g))&&(!q||norm([a.titulo,a.mote,a.romaji,a.ingles].join(' ')).includes(q)));
  V.sort({mejor:(a,b)=>nota(b)-nota(a),peor:(a,b)=>nota(a)-nota(b),lista:(a,b)=>(ORD.get(a.id)||1e6+a.id)-(ORD.get(b.id)||1e6+b.id),nuevo:(a,b)=>b.id-a.id,az:(a,b)=>a.titulo.localeCompare(b.titulo,'es'),anio:(a,b)=>(b.anio||0)-(a.anio||0)}[o]);
  $('#cuenta').textContent=V.length?(V.length===L.length?'':`${V.length} de ${L.length} animes`):(L.length?'Ningún anime coincide con esos filtros.':'La lista está vacía.');
  $('#lista').innerHTML=V.map(a=>`<li><button class="carta" data-id="${a.id}">${por(a,numHtml(a)+notaHtml(a))}<strong>${esc(a.titulo)}</strong><em>${esc(a.mote||RANGOS[rango(nota(a))][0])}</em></button></li>`).join('')}
$('#rangos').onclick=e=>{const b=e.target.closest('button');if(b){const i=+b.dataset.i;filtro=filtro===i?null:i;pinta();$(`#rangos [data-i="${i}"]`).focus()}};
$('#f-busca').oninput=$('#f-genero').onchange=lista;$('#f-orden').onchange=()=>{pon('animes.orden',$('#f-orden').value);lista()};
$('#lista').onclick=e=>{const b=e.target.closest('.carta');if(b)ficha(L.find(a=>a.id===+b.dataset.id))};

/* ---------- Diálogos ---------- */
const abre=h=>{document.body.append($('#aviso'));D.innerHTML='<button class="x" aria-label="Cerrar">×</button>'+h;D.querySelector('.x').onclick=()=>D.close();if(!D.open)D.showModal();D.scrollTop=0};
function ficha(a){
  const f=completo(),d=[a.anio,{TV:'Serie',TV_SHORT:'Serie corta',MOVIE:'Película',OVA:'OVA',ONA:'ONA',SPECIAL:'Especial'}[a.formato],a.eps&&a.formato!=='MOVIE'?a.eps+' episodios':''].filter(Boolean).join(', ');
  abre(`<h2>${esc(a.titulo)}</h2><div class="ficha">${por(a,notaHtml(a))}<div><strong>${RANGOS[rango(nota(a))][0]}</strong>${a.mote?`<p>${esc(a.mote)}</p>`:''}${ORD.has(a.id)?`<p>Visto en el puesto ${ORD.get(a.id)}</p>`:''}<p class="sua">${esc(d)}</p>${(a.generos||[]).length?`<p class="gens">${a.generos.map(g=>`<span>${esc(GEN[g]||g)}</span>`).join('')}</p>`:''}${a.anot?`<p>${esc(a.anot)}</p>`:''}<p><a class="yt" href="${/^[\w-]{11}$/.test(a.trailer||'')?'https://www.youtube.com/watch?v='+a.trailer:'https://www.youtube.com/results?search_query='+encodeURIComponent((a.romaji||a.titulo)+' anime trailer')}" target="_blank" rel="noopener">${/^[\w-]{11}$/.test(a.trailer||'')?'Ver tráiler en YouTube':'Buscar tráiler en YouTube'}</a></p>${url(a.url)&&a.resF!=='AniList'?`<p><a href="${url(a.url)}" target="_blank" rel="noopener" style="color:inherit">Ver en AniList</a></p>`:''}</div></div>${resHtml(a)}
  ${f?`<div class="crit">${CRIT.map((c,i)=>`<span>${c[0]}</span><div class="barra"><i style="width:${a.crit[i]*10}%"></i></div><b>${fmt(a.crit[i])}</b>`).join('')}</div>`:''}
  ${edita()?`<div class="fila"><button class="pri" id="e">Editar</button>${f?'':`<button id="c">${hecho(a)?'Repetir su cuestionario':'Hacer su cuestionario'}</button>`}<button class="mal" id="d">Borrar</button></div>`:''}`);
  if(edita()){$('#e').onclick=()=>form(a);if(!f)$('#c').onclick=()=>cuest(a);$('#d').onclick=()=>borra(a)}}

async function busca(q){const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:'query($q:String){Page(perPage:8){media(search:$q,type:ANIME){id title{romaji english} format seasonYear genres episodes siteUrl description(asHtml:false) trailer{id site} coverImage{large}}}}',variables:{q}})});if(!r.ok)throw 0;return(await r.json()).data.Page.media}
const deAni=m=>({al:m.id,romaji:m.title.romaji,ingles:m.title.english,img:m.coverImage.large,anio:m.seasonYear,generos:m.genres,formato:m.format,eps:m.episodes,url:m.siteUrl,trailer:m.trailer?.site==='youtube'?m.trailer.id:null});
// Resumen de los animes nuevos: sinopsis de AniList traducida con MyMemory; si falla, queda en inglés.
async function resumen(m){
  const texto=h=>new DOMParser().parseFromString(h,'text/html').body.textContent;
  let t=(m.description||'').replace(/~!.*?!~/gs,'').replace(/<[^>]+>/g,' ');const f=t.match(/\(Source:\s*([^)]+)\)/i);
  t=texto(t).replace(/\(Source:[\s\S]*/i,'').replace(/\bNotes?:[\s\S]*/,'').replace(/\s+/g,' ').trim();
  if(!t)return{res:'',resF:'',resU:'',resO:'',resT:''};
  if(t.length>440){const c=t.slice(0,440),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('! '),c.lastIndexOf('? '));t=i>120?c.slice(0,i+1):c.replace(/\s\S*$/,'')+'…'}
  const b={res:t,resF:'AniList',resU:'',resO:f?f[1].trim():'',resT:'ingles'};
  try{const r=await(await fetch('https://api.mymemory.translated.net/get?langpair=en%7Ces&q='+encodeURIComponent(t),{signal:AbortSignal.timeout(8000)})).json();
    if(Number(r.responseStatus)===200&&r.responseData.translatedText)return{...b,res:texto(r.responseData.translatedText),resT:'auto'}}catch{}
  return b}
const resHtml=a=>{if(!a.res)return'';const u=url(a.resU||a.url),n=esc(a.resF),q={auto:'Traducción automática de la sinopsis de',ingles:'Sinopsis en inglés de'}[a.resT]||'Resumen en español a partir de';
  return `<p class="sino">${esc(a.res)}</p><p class="sua">${q} ${u?`<a href="${u}" target="_blank" rel="noopener">${n}</a>`:n}${a.resO?` (texto original: ${esc(a.resO)})`:''}</p>`};
function form(a){
  const f=completo();let ani=null,eleg,t,turno=0;
  abre(`<h2>${a?'Editar':'Añadir anime'}</h2><form id="fo"><label>${a?'Cambiar portada: buscar en AniList':'Buscar en AniList'}<input id="q" type="search" autocomplete="off" placeholder="Escribe el nombre"></label><div class="res" id="res"></div>
  <label>Anime<input id="i-t" required value="${esc(a?.titulo)}"></label><label>Sobrenombre<input id="i-m" value="${esc(a?.mote)}"></label><label>Puntuación (0 a 10)<input id="i-n" inputmode="decimal" required value="${a?fmt(a.nota):''}"></label>
  ${f?`<div class="dos">${CRIT.map((c,i)=>`<label>${c[0]} <span class="sua">vale ${fmt(c[1])}</span><input id="i-c${i}" inputmode="decimal" required value="${a?fmt(a.crit[i]):''}"></label>`).join('')}</div><label>Anotación<textarea id="i-a" rows="2">${esc(a?.anot)}</textarea></label>`:''}
  <p id="err" class="mal" role="alert"></p><div class="fila"><button class="pri" id="ok">Guardar</button></div></form>`);
  (a?$('#i-n'):$('#q')).focus();
  $('#q').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
  $('#q').oninput=()=>{clearTimeout(t);const q=$('#q').value.trim(),yo=++turno,R=$('#res');if(q.length<2){R.textContent='';return}
    t=setTimeout(async()=>{let M;try{M=await busca(q)}catch{if(yo===turno)R.textContent='AniList no responde. Puedes rellenar el nombre a mano y poner la portada después.';return}
      if(yo!==turno)return;R.innerHTML=M.map((m,i)=>`<button type="button" data-i="${i}"><img src="${url(m.coverImage.large)}" alt=""><span>${esc(m.title.romaji)}<br><span class="sua">${esc([m.title.english,m.seasonYear].filter(Boolean).join(', '))}</span></span></button>`).join('')||'Sin resultados. Puedes escribir el nombre a mano.';
      R.onclick=e=>{const b=e.target.closest('button');if(!b)return;const m=M[b.dataset.i];ani=deAni(m);eleg=m;if(!a)$('#i-t').value=m.title.romaji;R.textContent='Elegido: '+m.title.romaji;$('#i-n').focus()}},450)};
  $('#fo').onsubmit=async e=>{e.preventDefault();const E=x=>$('#err').textContent=x,n=num($('#i-n').value),ti=$('#i-t').value.trim();
    if(!ti)return E('Falta el nombre.');if(n===null)return E('La puntuación tiene que ser un número de 0 a 10.');
    const dup=L.find(x=>x.id!==a?.id&&(norm(x.titulo)===norm(ti)||ani&&x.al===ani.al));if(dup&&!a)return E(`Ya lo tienes en la lista: ${dup.titulo} (${fmt(dup.nota)}).`);
    const N={...(a||{id:Math.max(0,...L.map(x=>x.id))+1,crit:null,anot:''}),...(ani||{}),titulo:ti,mote:$('#i-m').value.trim(),nota:n};
    if(f){N.crit=CRIT.map((_,i)=>num($('#i-c'+i).value));const i=N.crit.indexOf(null);if(i>=0)return E(`${CRIT[i][0]}: pon un número de 0 a 10.`);N.anot=$('#i-a').value.trim()}
    $('#ok').disabled=true;$('#ok').textContent='Guardando…';if(ani&&!(a?.res&&a.al===ani.al))Object.assign(N,await resumen(eleg));if(await guarda(N)){D.close();avisa('Guardado: '+ti)}else{$('#ok').disabled=false;$('#ok').textContent='Guardar'}}}

/* ---------- Cuestionario: una pregunta por criterio, se guarda cada respuesta ---------- */
const saltados=new Set;
function siguiente(){const P=L.filter(a=>!hecho(a)&&!saltados.has(a.id));if(!P.length&&saltados.size){saltados.clear();return siguiente()}
  return P.find(a=>a.crit?.some(v=>v!=null)&&a.crit.filter(v=>v!=null).length>1)||P[Math.floor(Math.random()*P.length)]}
function cuest(a,paso){
  if(!a){abre('<h2>Cuestionario</h2><p>Has completado todos los cuestionarios.</p>');return}
  const cr=a.crit||Array(8).fill(null);if(paso==null){paso=cr.findIndex(v=>v==null);if(paso<0)paso=0}
  const c=CRIT[paso],h=L.filter(hecho).length,v=cr[paso];
  abre(`<h2>${esc(a.titulo)}</h2><p class="sua" style="margin:0">${h} de ${L.length} animes completados</p><div class="barra"><i style="width:${h/L.length*100}%"></i></div>
  <div class="ficha">${por(a)}<div><p class="sua" style="margin:0">Pregunta ${paso+1} de 8: ${c[0].toLowerCase()}, vale ${fmt(c[1])} puntos</p><p class="preg">${c[2]}</p>
  <div class="nums">${Array.from({length:11},(_,i)=>`<button data-n="${i}" aria-pressed="${v===i}">${i}</button>`).join('')}</div>
  <form id="fd" class="fila" style="margin:0"><input id="dec" style="width:175px" inputmode="decimal" aria-label="Nota con decimales" placeholder="O con decimales" value="${v!=null?fmt(v):''}"><button class="pri">${v!=null?'Dejar esta':'Responder'}</button></form></div></div>
  <div class="fila"><button id="atras" ${paso?'':'disabled'}>Anterior</button><button id="salta">Otro anime</button></div>`);
  const resp=async n=>{if(n===null)return avisa('Pon un número de 0 a 10.');D.querySelectorAll('button:not(.x)').forEach(b=>b.disabled=true);const k=[...cr];k[paso]=n;const N={...a,crit:k};
    if(!await guarda(N))return cuest(a,paso);if(paso<7)return cuest(N,paso+1);const falta=k.indexOf(null);if(falta>=0)return cuest(N,falta);fin(N)};
  D.querySelector('.nums').onclick=e=>{if(e.target.dataset.n)resp(+e.target.dataset.n)};$('#fd').onsubmit=e=>{e.preventDefault();resp(num($('#dec').value))};
  $('#atras').onclick=()=>cuest(a,paso-1);$('#salta').onclick=()=>{saltados.add(a.id);cuest(siguiente())}}
function fin(a){const q=L.filter(x=>!hecho(x)).length;
  abre(q?`<h2>Hecho: ${esc(a.titulo)}</h2><p>Respuestas guardadas. ${q===1?'Falta 1 anime':`Faltan ${q} animes`} para que se vean las notas nuevas.</p><div class="fila"><button class="pri" id="s">Siguiente anime</button><button id="p">Parar por hoy</button></div>`:'<h2>¡Todos completados!</h2><p>Las notas nuevas ya son las principales y las de antes se quedan en pequeño.</p><div class="fila"><button class="pri" id="p">Ver la lista</button></div>');
  if(q)$('#s').onclick=()=>cuest(siguiente());$('#p').onclick=()=>D.close()}

/* ---------- Opciones ---------- */
const baja=(t,n,tipo)=>{const u=URL.createObjectURL(new Blob([t],{type:tipo})),a=document.createElement('a');a.href=u;a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
async function sube(N){const C=N.filter(a=>JSON.stringify(orden(a))!==JSON.stringify(orden(L.find(x=>x.id===a.id)||{})));let n=0;
  try{for(const a of C){await api('rpc/anime_guardar',{p_clave:clave,p_id:a.id,p_datos:a});L=L.some(x=>x.id===a.id)?L.map(x=>x.id===a.id?a:x):[...L,a];n++;$('#aviso').textContent=`Subiendo ${n} de ${C.length}`;$('#aviso').classList.add('on')}D.close();pinta();avisa(n?`Copia subida: ${n} animes cambiados`:'La copia es igual que la lista.')}
  catch(e){pinta();avisa(`Se han subido ${n} de ${C.length}: ${e.message}. Vuelve a intentarlo.`)}}
const orden=a=>Object.keys(a).sort().map(k=>[k,a[k]]);
function mas(){
  abre(`<h2>Opciones</h2><p>Descarga la lista para abrirla en Google Sheets o Excel.</p><button id="csv">Descargar hoja (.csv)</button>
  ${!online?`<p>Copia completa, con portadas y cuestionarios. Los cambios se guardan solo en este navegador.</p><div class="fila"><button id="js">Descargar copia</button><button id="im">Recuperar una copia</button><input id="fi" type="file" accept=".json" hidden></div>`:clave?'<p>Copia completa, con portadas y cuestionarios. Al recuperar una, sus animes sustituyen a los de aquí.</p><div class="fila"><button id="js">Descargar copia</button><button id="im">Recuperar una copia</button><input id="fi" type="file" accept=".json" hidden></div><p>Estás editando en este dispositivo.</p><button id="fuera">Dejar de editar aquí</button>':`<form id="fk"><p>Esta lista solo la puede cambiar su dueño.</p><label>Clave de edición<input id="k" type="password" autocomplete="current-password"></label><button class="pri">Entrar</button></form>`}`);
  $('#csv').onclick=()=>{const f=completo()||edita(),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';baja('\ufeff'+[['','ANIME','SOBRENOM','PUNTUACIÓ','CATEGORIA',...(f?[...CRIT.map(c=>c[0]),'Anotació']:[])],...[...L].sort((a,b)=>a.id-b.id).map(a=>[ORD.get(a.id)||'',a.titulo,a.mote||'-',fmt(a.nota),RANGOS[rango(a.nota)][0],...(f?[...CRIT.map((_,j)=>a.crit?.[j]==null?'':fmt(a.crit[j])),a.anot]:[])])].map(r=>r.map(q).join(',')).join('\r\n'),'mis-animes.csv','text/csv')};
  if(edita()){$('#js').onclick=()=>baja(JSON.stringify(L),'mis-animes-copia.json','application/json');$('#im').onclick=()=>$('#fi').click();
    $('#fi').onchange=async e=>{try{const N=JSON.parse(await e.target.files[0].text());if(!Array.isArray(N)||!N.length||!N.every(a=>Number.isInteger(a.id)&&typeof a.titulo==='string'&&typeof a.nota==='number'))throw 0;if(online)return await sube(N);const V=L;if(!pon('animes.v1',JSON.stringify(N)))throw 0;L=N;D.close();pinta();avisa('Copia recuperada: '+N.length+' animes',()=>{pon('animes.v1',JSON.stringify(V));L=V;pinta()})}catch{avisa('Ese archivo no es una copia válida.')}}}
  if(online&&clave)$('#fuera').onclick=()=>{clave='';pon('animes.clave','');D.close();pinta()};
  else if(online)$('#fk').onsubmit=async e=>{e.preventDefault();const k=$('#k').value.trim();try{if(!await api('rpc/anime_clave_ok',{p_clave:k}))return avisa('Esa clave no es correcta.');clave=k;pon('animes.clave',k);D.close();pinta()}catch(x){avisa('No se ha podido comprobar: '+x.message)}}}
$('#b-anadir').onclick=()=>form();$('#b-cuest').onclick=()=>cuest(siguiente());$('#b-mas').onclick=mas;
$('#f-orden').value=lee('animes.orden')||'mejor';if($('#f-orden').selectedIndex<0)$('#f-orden').value='mejor';
$('#cuenta').textContent='Cargando la lista…';
carga().then(pinta).catch(()=>{$('#cuenta').textContent='No se ha podido cargar la lista. Recarga la página para volver a intentarlo.'});
}
