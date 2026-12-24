/*
 * O comportamento do site da wiki, sem nada de fora: páginas pelo "#", busca, índice, cartão ao passar o mouse,
 * ficha ao acaso e o mapa (nomes que não se atropelam, ampliar). Vai como texto dentro do arquivo.
 */
export const WIKI_JS = String.raw`(function(){
var d=document,root=d.documentElement;root.classList.add('js');
function $(s,c){return(c||d).querySelector(s)}function $$(s,c){return[].slice.call((c||d).querySelectorAll(s))}
var q=$('#busca'),nav=$('#indice'),btn=$('#menu'),list=$('#resultados ul'),conta=$('#achados'),base=d.title,pages=$$('.page');
// Cada imagem vai uma vez só no arquivo; os rostos pequenos usam a mesma, por aqui.
var css='';
$$('.entry .portrait').forEach(function(i){css+='[data-of="'+i.closest('.entry').id+'"]{background-image:url("'+i.src+'");color:transparent}'});
$$('.map-box>img').forEach(function(i,n){css+='[data-mapa="'+n+'"]{background-image:url("'+i.src+'")}'});
var st=d.createElement('style');st.textContent=css;d.head.appendChild(st);

var atual='',alturas={},porLink=false,foco=false;
function show(id){pages.forEach(function(p){p.classList.toggle('on',p.id===id)})}
// O endereço devolve os acentos em código; um link cortado no meio cai no início.
function aqui(){try{return decodeURIComponent(location.hash.slice(1))||'inicio'}catch(e){return'inicio'}}
function route(){
  var id=aqui(),p=d.getElementById(id);
  if(!p||!p.classList.contains('page')||id==='resultados')id='inicio';
  p=d.getElementById(id);show(id);q.value='';some();
  $$('a',nav).forEach(function(a){if(a.getAttribute('href')==='#'+id){a.setAttribute('aria-current','page');var g=a.closest('details');if(g)g.open=true}else a.removeAttribute('aria-current')});
  var h=$('h1,h2',p);d.title=id==='inicio'||!h?base:(h.dataset.nome||h.textContent)+' — '+base;
  fecha();
  window.scrollTo(0,porLink?0:alturas[id]||0);
  if(foco&&h){h.tabIndex=-1;h.focus({preventScroll:true})}
  porLink=false;foco=true;atual=id;arruma();
}
function fecha(){nav.classList.remove('aberto');btn.setAttribute('aria-expanded','false')}
function vai(id){some();alturas[atual]=window.scrollY;porLink=true;if(aqui()===id)route();else location.hash=id}

function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
var fichas=$$('.entry').map(function(el){var c=el.cloneNode(true);$$('.pager,.migalhas,.legenda,.thumb,.mini',c).forEach(function(x){x.remove()});
  $$('p,li,h2,h3,h4,dt,dd,div,header,small,.quem strong,.citam a,.when',c).forEach(function(x){x.parentNode.insertBefore(d.createTextNode(' '),x.nextSibling)});var h=$('h2',el);
  return{id:el.id,nome:h.textContent,n:norm(h.textContent),chaves:norm(el.dataset.search||''),kind:($('.kind',el)||{}).textContent||'',resumo:($('.summary',el)||{}).textContent||'',texto:c.textContent.replace(/\s+/g,' ').trim(),tom:el.style.getPropertyValue('--k')}});
function rosto(f){var t=d.createElement('span');t.className='thumb';t.dataset.of=f.id;t.style.setProperty('--k',f.tom);t.textContent=(f.nome.trim()[0]||'?').toUpperCase();t.setAttribute('aria-hidden','true');return t}
function pedaco(f,t){var i=norm(f.texto).indexOf(t);if(i<0||f.n.indexOf(t)>=0)return null;var s=d.createElement('small'),a=Math.max(0,i-40);
  s.appendChild(d.createTextNode((a?'…':'')+f.texto.slice(a,i)));var m=d.createElement('mark');m.textContent=f.texto.slice(i,i+t.length);s.appendChild(m);s.appendChild(d.createTextNode(f.texto.slice(i+t.length,i+t.length+70)+'…'));return s}
function procura(){
  var t=norm(q.value.trim());if(!t){show(atual||'inicio');return}
  var achou=fichas.map(function(f){var p=f.n===t?5:f.n.indexOf(t)===0?4:f.n.indexOf(t)>0?3:f.chaves.indexOf(t)>=0?2:norm(f.texto).indexOf(t)>=0?1:0;return{f:f,p:p}}).filter(function(x){return x.p}).sort(function(a,b){return b.p-a.p||a.f.n.localeCompare(b.f.n)});
  list.innerHTML='';
  achou.slice(0,60).forEach(function(x){var li=d.createElement('li'),a=d.createElement('a'),c=d.createElement('span');a.className='card';a.href='#'+x.f.id;a.appendChild(rosto(x.f));
    var b=d.createElement('strong');b.textContent=x.f.nome;c.appendChild(b);var m=d.createElement('small');m.textContent=[x.f.kind,x.f.resumo].filter(Boolean).join(' · ');c.appendChild(m);var s=pedaco(x.f,t);if(s)c.appendChild(s);a.appendChild(c);li.appendChild(a);list.appendChild(li)});
  conta.textContent=achou.length?(achou.length===1?'1 achado':achou.length+' achados'):'Nada com “'+q.value.trim()+'”.';
  show('resultados');window.scrollTo(0,0);
}
q.addEventListener('input',procura);
q.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=$('a',list);if(q.value.trim()&&a){e.preventDefault();vai(a.getAttribute('href').slice(1));q.blur()}}else if(e.key==='Escape'){q.value='';procura()}});
d.addEventListener('keydown',function(e){if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(d.activeElement.tagName)){e.preventDefault();q.focus()}});
btn.addEventListener('click',function(){var o=nav.classList.toggle('aberto');btn.setAttribute('aria-expanded',String(o));if(o)window.scrollTo(0,0)});
$$('[data-acaso]').forEach(function(b){b.addEventListener('click',function(){var a=$$('article.entry').filter(function(x){return x.id!==atual});if(a.length)vai(a[Math.floor(Math.random()*a.length)].id)})});

// O mapa: primeiro as regiões, depois os marcadores e os dias de viagem; o nome que cairia em cima de outro se cala (o número e a lista dizem qual é).
function arruma(){$$('.page.on .map-box').forEach(function(box){
  var lim=box.getBoundingClientRect(),postos=[];
  $$('.pin',box).forEach(function(p){postos.push(p.getBoundingClientRect())});
  $$('.region',box).concat($$('.pin span',box),$$('.road-days',box)).forEach(function(l){
    l.classList.remove('mudo');l.style.removeProperty('--dx');var r=l.getBoundingClientRect();
    if(l.parentNode!==box){var dx=r.left<lim.left+4?lim.left+4-r.left:r.right>lim.right-4?lim.right-4-r.right:0;if(dx){l.style.setProperty('--dx',dx+'px');r=l.getBoundingClientRect()}}
    var bate=r.top<lim.top||postos.some(function(o){return r.left<o.right+2&&r.right>o.left-2&&r.top<o.bottom&&r.bottom>o.top});
    if(bate)l.classList.add('mudo');else postos.push(r)})})}
var espera;window.addEventListener('resize',function(){clearTimeout(espera);espera=setTimeout(arruma,150)});
$$('.map button').forEach(function(b){b.addEventListener('click',function(){var m=b.closest('.map'),g=m.classList.toggle('grande'),r=$('.mapa-rolagem',m);b.textContent=g?'Diminuir':'Ampliar';if(g){r.scrollLeft=(r.scrollWidth-r.clientWidth)/2;r.scrollTop=(r.scrollHeight-r.clientHeight)/2}arruma()})});
$$('.map-box>img').forEach(function(i){if(!i.complete)i.addEventListener('load',arruma)});
if(d.fonts&&d.fonts.ready)d.fonts.ready.then(arruma);

// Com mouse: parar num nome mostra quem é, sem sair da página.
var espiada=null,vez;
function some(){clearTimeout(vez);if(espiada){espiada.remove();espiada=null}}
if(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  d.addEventListener('mouseover',function(e){var a=e.target.closest&&e.target.closest('main a[href^="#f-"]');if(!a||a.matches('.card,.rosto,.quem,.pager a')||a.contains(e.relatedTarget))return;some();
    vez=setTimeout(function(){var f=fichas.filter(function(x){return'#'+x.id===a.getAttribute('href')})[0];if(!f)return;
      espiada=d.createElement('div');espiada.className='espiada';espiada.setAttribute('aria-hidden','true');espiada.appendChild(rosto(f));var c=d.createElement('span'),b=d.createElement('strong'),k=d.createElement('small'),s=d.createElement('small');
      b.textContent=f.nome;k.textContent=f.kind;s.textContent=f.resumo.length>150?f.resumo.slice(0,147)+'…':f.resumo;c.appendChild(b);c.appendChild(k);c.appendChild(s);espiada.appendChild(c);d.body.appendChild(espiada);
      var r=a.getBoundingClientRect(),h=espiada.offsetHeight;espiada.style.left=Math.max(8,Math.min(r.left,innerWidth-336))+'px';espiada.style.top=(r.bottom+h+12>innerHeight?r.top-h-8:r.bottom+8)+'px'},280)});
  d.addEventListener('mouseout',function(e){var a=e.target.closest&&e.target.closest('a');if(a&&!a.contains(e.relatedTarget))some()});
  window.addEventListener('scroll',some,{passive:true});
}
// Os links internos mudam só o "#" (na prévia do app, um "#x" solto iria para o endereço do app).
d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();vai(a.getAttribute('href').slice(1))});
window.addEventListener('hashchange',route);route()})();`
