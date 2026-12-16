/* 方向 13 · 模式检索与对照台（无依赖） */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
document.querySelectorAll('img[data-img]').forEach(function(im){var k=im.getAttribute('data-img');if(window.IMG&&IMG[k])im.src=IMG[k];});
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function tw(s){var w=0;for(var i=0;i<s.length;i++)w+=s.charCodeAt(i)<128?6.6:11.5;return w;}
// ---------- 三分支总图 ----------
var PATHS={n:['in','gen','human','chk','gate','out'],t:['in','gen','local','human','chk','gate','out'],r:['in','gen','human','chk','gate','regen','chk','gate','out']};
var NOTE={n:'正常：按场景列出模式 → 远程模型补遗漏的状态（只列不判）→ 人写反例、画线框 → axe、键盘脚本和引用链接自动检查 → 人工评审 → 发布卡片，同时更新检索台数据和缺口清单。',
 t:'模型超时：补状态这一步超过 20 秒（建议值）没有返回，就改用本地的状态模板（超时 / 拒答 / 可能不准确 / 转人工四项空表）由人直接填，流程不中断。模型只是辅助，模板保证四个状态不会漏。',
 r:'人工退回：评审发现反例不成立、依据链接打不开或检查项写得没法验收，就只重写被退回的这张卡，重新跑自动检查后再评审，其他卡不受影响。'};
var svg=document.querySelector('.branch-svg'),cur='n',timer=null;
function lit(b,upto){if(!svg)return;var p=PATHS[b],n=upto==null?p.length:upto;
 svg.querySelectorAll('.e').forEach(function(e){e.classList.remove('lit-n','lit-t','lit-r');});
 svg.querySelectorAll('.nd').forEach(function(g){g.classList.remove('lit','warn','cur');});
 for(var i=0;i<n;i++){var g=svg.querySelector('.nd[data-n="'+p[i]+'"]');if(g){g.classList.add('lit');if(i===n-1)g.classList.add('cur');if(b==='t'&&p[i]==='gen')g.classList.add('warn');if(b==='r'&&p[i]==='regen')g.classList.add('warn');}
  if(i>0){var e=svg.querySelector('.e[data-a="'+p[i-1]+'"][data-b="'+p[i]+'"]');if(e)e.classList.add('lit-'+b);}}
 var nt=$('branchNote');if(nt)nt.textContent=NOTE[b];}
document.querySelectorAll('#branch [data-b]').forEach(function(bt){bt.onclick=function(){cur=bt.getAttribute('data-b');clearInterval(timer);
 document.querySelectorAll('#branch [data-b]').forEach(function(x){x.classList.toggle('on',x===bt);x.setAttribute('aria-selected',String(x===bt));});lit(cur);};});
var sb=$('stepBtn');if(sb)sb.onclick=function(){clearInterval(timer);var i=1,n=PATHS[cur].length;lit(cur,1);if(RM){lit(cur);return;}timer=setInterval(function(){i++;lit(cur,i);if(i>=n)clearInterval(timer);},650);};
lit('n');
// ---------- 线框 ----------
var INK='#1f1d1a',TEAL='#127a73',TL='#d6ece9',MU='#4f4a42',PA='#efe4cc',RED='#b3403a';
function T(x,y,s,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+(o.fs||11)+'" fill="'+(o.c||INK)+'"'+(o.a?' text-anchor="'+o.a+'"':'')+(o.b?' font-weight="700"':'')+'>'+esc(s)+'</text>';}
function wf(list){var o=['<svg viewBox="0 0 320 200" class="wf" role="img" aria-label="线框示意（自绘）" xmlns="http://www.w3.org/2000/svg" font-family="PingFang SC,Noto Sans SC,sans-serif"><rect width="320" height="200" fill="#fffdf7"/>'];
 list.forEach(function(w){var k=w[0];
  if(k==='bubble'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="'+w[4]+'" rx="10" fill="'+(w[5]==='r'?'#fff':PA)+'" stroke="'+INK+'"/>');if(w[5]==='l')o.push('<rect x="'+(w[1]+10)+'" y="'+(w[2]+w[4]/2-3)+'" width="'+(w[3]*0.6)+'" height="6" fill="'+MU+'" opacity=".55"/>');}
  else if(k==='lines'){for(var i=0;i<w[4];i++)o.push('<rect x="'+w[1]+'" y="'+(w[2]+i*10)+'" width="'+(w[3]*(i===w[4]-1&&w[4]>1?0.6:1))+'" height="5" fill="'+MU+'" opacity=".45"/>');}
  else if(k==='caret'){o.push('<rect x="'+w[1]+'" y="'+(w[2]-10)+'" width="3" height="12" fill="'+TEAL+'"/>');}
  else if(k==='input'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="'+w[4]+'" fill="#fff" stroke="'+INK+'"/>'+T(w[1]+8,w[2]+w[4]/2+4,w[5],{c:MU}));}
  else if(k==='btn'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="'+w[4]+'" fill="'+(w[6]?TEAL:'#fff')+'" stroke="'+(w[6]?TEAL:INK)+'"/>'+T(w[1]+w[3]/2,w[2]+w[4]/2+4,w[5],{c:w[6]?'#fff':INK,a:'middle'}));}
  else if(k==='chip'){var cw=tw(w[3])+14;o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+cw+'" height="20" rx="10" fill="'+TL+'" stroke="'+TEAL+'"/>'+T(w[1]+7,w[2]+14,w[3],{c:'#0b5953'}));}
  else if(k==='step'){var st=w[4];o.push('<circle cx="'+(w[1]+7)+'" cy="'+(w[2]+7)+'" r="7" fill="'+(st===2?TEAL:'#fff')+'" stroke="'+(st===0?MU:TEAL)+'" stroke-width="'+(st===1?2.5:1.2)+'"/>'+(st===2?'<path d="M'+(w[1]+3.5)+' '+(w[2]+7)+' l2.5 2.5 l4.5 -5" stroke="#fff" fill="none" stroke-width="1.6"/>':'')+T(w[1]+20,w[2]+11,w[3],{c:st===0?MU:INK,b:st===1}));}
  else if(k==='bar'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="8" fill="'+PA+'"/><rect x="'+w[1]+'" y="'+w[2]+'" width="'+(w[3]*w[4])+'" height="8" fill="'+TEAL+'"/>');}
  else if(k==='text'){o.push(T(w[1],w[2],w[3],{c:INK}));}
  else if(k==='box'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="'+w[4]+'" fill="none" stroke="'+INK+'" stroke-dasharray="4 3"/>'+T(w[1]+8,w[2]+16,w[5],{c:INK}));}
  else if(k==='badge'){o.push('<circle cx="'+w[1]+'" cy="'+w[2]+'" r="8" fill="'+RED+'"/>'+T(w[1],w[2]+4,w[3],{c:'#fff',a:'middle',fs:10}));}
  else if(k==='hl'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="'+w[4]+'" fill="'+TL+'" stroke="'+TEAL+'" stroke-dasharray="3 2"/>');}
  else if(k==='menu'){var mw=0;w[3].forEach(function(s){mw=Math.max(mw,tw(s));});mw+=20;o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+mw+'" height="'+(w[3].length*20+6)+'" fill="#fff" stroke="'+INK+'"/>');w[3].forEach(function(s,i){o.push(T(w[1]+10,w[2]+18+i*20,s));});}
  else if(k==='sup'){o.push('<rect x="'+w[1]+'" y="'+(w[2]-10)+'" width="13" height="13" fill="#fff" stroke="'+TEAL+'"/>'+T(w[1]+6.5,w[2]+0.5,w[3],{c:TEAL,a:'middle',fs:9}));}
  else if(k==='tag'){var gw=tw(w[3])+10;o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+gw+'" height="16" fill="#fff" stroke="'+RED+'"/>'+T(w[1]+5,w[2]+12,w[3],{c:RED,fs:10}));}
  else if(k==='alert'){o.push('<rect x="'+w[1]+'" y="'+w[2]+'" width="'+w[3]+'" height="'+w[4]+'" fill="#f6dcd8" stroke="'+RED+'"/>'+T(w[1]+10,w[2]+w[4]/2+4,'! '+w[5],{c:INK}));}
  else if(k==='row'){o.push('<rect x="'+w[1]+'" y="'+(w[2]+3)+'" width="12" height="12" fill="'+(w[3]?TEAL:'#fff')+'" stroke="'+INK+'"/>'+(w[3]?'<path d="M'+(w[1]+2.5)+' '+(w[2]+9)+' l3 3 l5 -6" stroke="#fff" fill="none" stroke-width="1.5"/>':'')+'<rect x="'+(w[1]+22)+'" y="'+(w[2]+6)+'" width="120" height="5" fill="'+MU+'" opacity=".45"/><rect x="'+(w[1]+180)+'" y="'+(w[2]+6)+'" width="60" height="5" fill="'+MU+'" opacity=".45"/><line x1="'+w[1]+'" y1="'+(w[2]+22)+'" x2="'+(w[1]+292)+'" y2="'+(w[2]+22)+'" stroke="#d8ccb2"/>');}
 });o.push('</svg>');return o.join('');}
// ---------- 检索台 ----------
var P=window.PAT;if(!P||!$('deck'))return;
var cards=P.cards,MVP=P.mvp,KEY='pat13-marks',marks={},cmpSel=[],scene='全部';
try{marks=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){marks={};}
var STATUS=['未标注','已具备','缺失','不适用'];
function save(){try{localStorage.setItem(KEY,JSON.stringify(marks));}catch(e){}sum();}
function hay(c){return [c.title,c.scene,c.problem,c.anti,c.hmi].concat(c.solution,c.a11y,c.checks,c.states.map(function(s){return s[0]+s[1];})).join(' ').toLowerCase();}
function lst(tag,arr){return '<'+tag+'>'+arr.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</'+tag+'>';}
function backHtml(c){return '<h4>标准解法</h4>'+lst('ol',c.solution)+'<h4>状态与异常</h4><ul>'+c.states.map(function(s){return '<li><b>'+esc(s[0]==='幻觉提示'?'可能不准确':s[0]==='人工接管'?'转人工':s[0])+'</b>：'+esc(s[1])+'</li>';}).join('')+'</ul><h4>反例</h4><p>'+esc(c.anti)+'</p><h4>可访问性要点</h4>'+lst('ul',c.a11y)+'<h4>HMI 座舱迁移</h4><p>'+esc(c.hmi)+'</p><h4>检查项</h4>'+lst('ul',c.checks)+'<h4>依据</h4><ul>'+c.refs.map(function(r){return '<li><a href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(r.label)+'</a></li>';}).join('')+'</ul>';}
var deck=$('deck'),els=[];
cards.forEach(function(c,ix){
 var a=document.createElement('article');a.className='ic';a.id='p-'+c.id;a.setAttribute('aria-labelledby','t-'+c.id);
 var mvp=MVP.indexOf(c.id)>=0;
 a.innerHTML='<div class="ic-in"><div class="face front"><span class="tabl">'+esc(c.scene)+'</span><span class="num">No.'+String(ix+1).padStart(2,'0')+(mvp?' · MVP':'')+'</span><h3 id="t-'+c.id+'">'+esc(c.title)+'</h3><p class="prob">'+esc(c.problem)+'</p>'+wf(c.wf)+
  '<div class="row"><button type="button" class="mini flipb" aria-pressed="false">翻面</button><button type="button" class="mini detb">详情</button><button type="button" class="mini cmpb" aria-pressed="false">对照</button><select class="mk" aria-label="自家产品情况：'+esc(c.title)+'">'+STATUS.map(function(s){return '<option>'+s+'</option>';}).join('')+'</select></div></div>'+
  '<div class="face back" inert><span class="tabl">'+esc(c.scene)+'</span><h3>'+esc(c.title)+'</h3>'+backHtml(c)+'<div class="row"><button type="button" class="mini flipb2">翻回正面</button></div></div></div>';
 deck.appendChild(a);
 var front=a.querySelector('.front'),back=a.querySelector('.back'),fb=a.querySelector('.flipb');
 function flip(on){a.classList.toggle('flip',on);fb.setAttribute('aria-pressed',String(on));if(on){front.setAttribute('inert','');back.removeAttribute('inert');a.querySelector('.flipb2').focus();}else{back.setAttribute('inert','');front.removeAttribute('inert');fb.focus();}}
 fb.onclick=function(){flip(true);};a.querySelector('.flipb2').onclick=function(){flip(false);};
 a.querySelector('.detb').onclick=function(){openDetail(c,this);};
 var cb=a.querySelector('.cmpb');cb.onclick=function(){toggleCmp(c.id);};
 var mk=a.querySelector('.mk');mk.value=marks[c.id]||'未标注';mk.onchange=function(){if(mk.value==='未标注')delete marks[c.id];else marks[c.id]=mk.value;save();};
 els.push({c:c,el:a,h:hay(c),mvp:mvp});
});
function filter(){var q=($('q').value||'').trim().toLowerCase(),n=0;
 els.forEach(function(x){var okS=scene==='全部'||(scene==='MVP 10'?x.mvp:x.c.scene===scene);var okQ=!q||q.split(/\s+/).every(function(t){return x.h.indexOf(t)>=0;});x.el.hidden=!(okS&&okQ);if(!x.el.hidden)n++;});
 $('hits').textContent='显示 '+n+' / '+cards.length+' 张';
 var em=$('noHit');if(!em){em=document.createElement('p');em.id='noHit';em.className='note';deck.parentNode.insertBefore(em,deck.nextSibling);}
 em.hidden=n>0;if(!n)em.textContent='没有符合的卡。试试换个词，或切回「全部」场景（当前场景：'+scene+'）。';}
$('q').addEventListener('input',filter);
document.querySelectorAll('.scene').forEach(function(b){b.onclick=function(){scene=b.getAttribute('data-scene');document.querySelectorAll('.scene').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});filter();};});
// 详情
var dlg=$('dlg'),opener=null;
function openDetail(c,btn){opener=btn;$('dlgBody').innerHTML='<p class="small mono">'+esc(c.scene)+'</p><h3 id="dlgTitle">'+esc(c.title)+'</h3><p>'+esc(c.problem)+'</p>'+wf(c.wf)+backHtml(c)+'<p><button type="button" class="btn" id="dlgClose">关闭</button></p>';
 $('dlgClose').onclick=function(){dlg.close();};if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');$('dlgTitle').setAttribute('tabindex','-1');$('dlgTitle').focus();}
dlg.addEventListener('close',function(){if(opener)opener.focus();});
// 对照
function toggleCmp(id){var i=cmpSel.indexOf(id);if(i>=0)cmpSel.splice(i,1);else{cmpSel.push(id);if(cmpSel.length>2)cmpSel.shift();}
 els.forEach(function(x){x.el.querySelector('.cmpb').setAttribute('aria-pressed',String(cmpSel.indexOf(x.c.id)>=0));});renderCmp();}
function renderCmp(){var box=$('cmp');if(!cmpSel.length){box.innerHTML='';return;}
 box.innerHTML=cmpSel.map(function(id){var c=cards.filter(function(x){return x.id===id;})[0];return '<article><p class="small mono">对照 · '+esc(c.scene)+'</p><h4>'+esc(c.title)+'</h4><p>'+esc(c.problem)+'</p>'+backHtml(c)+'</article>';}).join('')+(cmpSel.length<2?'<article><p class="small">再选一张卡的「对照」，就能并排比较。</p></article>':'');}
// 缺口清单
function sum(){var cnt={'已具备':0,'缺失':0,'不适用':0};Object.keys(marks).forEach(function(k){if(cnt[marks[k]]!=null)cnt[marks[k]]++;});var n=cnt['已具备']+cnt['缺失']+cnt['不适用'];
 $('gapSum').textContent=n?('已标注 '+n+' / '+cards.length+' · 缺失 '+cnt['缺失']+' · 已具备 '+cnt['已具备']+' · 不适用 '+cnt['不适用']):'尚未标注：在每张卡右下角选择自家产品的情况';}
function today(){var d=new Date(Date.now()+8*3600e3);return d.toISOString().slice(0,10);}
function buildMd(){var name=($('pname').value||'自家产品').trim(),miss=cards.filter(function(c){return marks[c.id]==='缺失';}),un=cards.filter(function(c){return !marks[c.id];});
 var L=['# '+name+' · 交互模式缺口清单','','生成日期：'+today()+'（上海时间）· 来源：方向 13 模式检索与对照台（https://wulinjun007.github.io/sidebiz-13-ai-b2b-pattern-library/）','','> 这是一份自查清单，依据是公开规范与个人整理，不代表任何行业标准。',''];
 L.push('## 缺失（'+miss.length+'）','');
 miss.forEach(function(c){L.push('### '+c.title+'（'+c.scene+'）','',c.problem,'','检查项：');c.checks.forEach(function(x){L.push('- [ ] '+x);});L.push('','异常状态：');c.states.forEach(function(s){L.push('- '+(s[0]==='幻觉提示'?'可能不准确':s[0]==='人工接管'?'转人工':s[0])+'：'+s[1]);});L.push('','可访问性：');c.a11y.forEach(function(x){L.push('- '+x);});L.push('','依据：');c.refs.forEach(function(r){L.push('- ['+r.label+']('+r.url+')');});L.push('');});
 ['已具备','不适用'].forEach(function(s){var g=cards.filter(function(c){return marks[c.id]===s;});L.push('## '+s+'（'+g.length+'）','');g.forEach(function(c){L.push('- '+c.title+'（'+c.scene+'）');});L.push('');});
 L.push('## 未标注（'+un.length+'）','');un.forEach(function(c){L.push('- '+c.title+'（'+c.scene+'）');});return L.join('\n');}
function csvq(s){return '"'+String(s).replace(/"/g,'""')+'"';}
function buildCsv(){var L=['id,场景,模式,自家情况,检查项'];cards.forEach(function(c){L.push([c.id,c.scene,c.title,marks[c.id]||'未标注',c.checks.join('；')].map(csvq).join(','));});return '\ufeff'+L.join('\r\n');}
function dl(name,text,type){var b=new Blob([text],{type:type}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove();},500);}
$('dlMd').onclick=function(){dl('pattern-gap-list-'+today()+'.md',buildMd(),'text/markdown;charset=utf-8');};
$('dlCsv').onclick=function(){dl('pattern-gap-list-'+today()+'.csv',buildCsv(),'text/csv;charset=utf-8');};
$('clearMark').onclick=function(){marks={};save();document.querySelectorAll('.mk').forEach(function(s){s.value='未标注';});};
window.PAT13={buildMd:buildMd,buildCsv:buildCsv};
sum();filter();
})();