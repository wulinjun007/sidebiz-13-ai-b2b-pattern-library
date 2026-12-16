(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
// 1 流式
var TEXT='先确认审批人和金额上限，再提交。超过五万元需要二级审批，系统会在两个工作日内通知你结果。',pos=0,timer=null,firstTimer=null,stopReason=null;
function setStatus(t){$('streamStatus').textContent=t;}
function startStream(resume){
 var send=$('sendBtn');if(!resume){pos=0;$('answer').textContent='';}
 $('contBtn').hidden=true;send.textContent='停止生成';send.dataset.state='streaming';setStatus('正在回答…');stopReason=null;
 var slow=$('slowCk').checked&&!resume;
 firstTimer=setTimeout(function(){if(pos===0&&send.dataset.state==='streaming'){stop('timeout');}},slow?99999:10000);
 if(slow){setTimeout(function(){if(send.dataset.state==='streaming'&&pos===0)stop('timeout');},1500);return;}
 timer=setInterval(function(){pos++;$('answer').textContent=TEXT.slice(0,pos);if(pos>=TEXT.length){clearInterval(timer);clearTimeout(firstTimer);send.textContent='发送：报销怎么审批？';send.dataset.state='';setStatus('回答完成');}},40);
}
function stop(reason){clearInterval(timer);clearTimeout(firstTimer);stopReason=reason;var send=$('sendBtn');send.textContent='重新生成';send.dataset.state='';
 if(reason==='timeout'){setStatus('响应超时：模型在 1.5 秒内没有返回内容（演示值）。可以重新生成。');}
 else{setStatus('已停止，保留了已生成的 '+pos+' 个字');$('contBtn').hidden=pos>=TEXT.length;}}
$('sendBtn').onclick=function(){if(this.dataset.state==='streaming')stop('user');else startStream(false);};
$('contBtn').onclick=function(){startStream(true);};
// 2 引用
document.querySelectorAll('.cite').forEach(function(b){b.onclick=function(){var p=$(b.getAttribute('aria-controls'));var open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));p.hidden=!open;};});
// 3 模态对话框（APG Dialog Modal）
var opener=null;
function openDlg(){opener=document.activeElement;
 var root=$('modalRoot');root.innerHTML='<div class="modal-back"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="dlgT" aria-describedby="dlgD"><h2 id="dlgT" tabindex="-1" style="font-size:18px">将要执行：创建 3 张报销工单</h2><p id="dlgD">对象：王一、陈二、赵三（虚构）。影响：3 张工单进入部门审批。此操作可在 10 分钟内撤回。</p><p><button class="btn" id="dlgOk" type="button">确认创建 3 张工单</button> <button class="btn ghost" id="dlgNo" type="button">取消</button></p></div></div>';
 document.querySelector('main').setAttribute('inert','');
 $('dlgT').focus();
 $('dlgOk').onclick=function(){closeDlg('已创建 3 张工单（演示，未真正提交）');};$('dlgNo').onclick=function(){closeDlg('已取消，没有执行任何操作');};
 root.querySelector('.modal').addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();closeDlg('已取消，没有执行任何操作');return;}
  if(e.key==='Tab'){var f=[].slice.call(root.querySelectorAll('button'));var first=f[0],last=f[f.length-1];
   if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('dlgT'))){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});}
function closeDlg(msg){$('modalRoot').innerHTML='';document.querySelector('main').removeAttribute('inert');$('approveStatus').textContent=msg;if(opener)opener.focus();}
$('openDlg').onclick=openDlg;
// 4/5 批量与筛选
var depts=['财务','销售','研发'],all=[],i;for(i=0;i<23;i++)all.push({id:i,name:'员工'+(101+i),dept:depts[i%3],amount:30000+((i*7919)%45000)});
var filters=[{k:'dept',v:'财务',label:'部门：财务'}],page=0,sel={},PS=5;
function rows(){return all.filter(function(r){return filters.every(function(f){return f.k==='dept'?r.dept===f.v:r.amount>f.v;});});}
function render(){var R=rows(),pr=R.slice(page*PS,page*PS+PS);
 $('chips').innerHTML='';filters.forEach(function(f,ix){var s=document.createElement('span');s.className='chip';s.textContent=f.label+' ';var b=document.createElement('button');b.type='button';b.textContent='×';b.setAttribute('aria-label','清除 '+f.label);b.onclick=function(){filters.splice(ix,1);sel={};render();};s.appendChild(b);$('chips').appendChild(s);});
 if(filters.length){var c=document.createElement('button');c.type='button';c.className='linkbtn';c.textContent='清除全部';c.onclick=function(){filters=[];sel={};render();};$('chips').appendChild(c);}
 $('count').textContent='共 '+R.length+' 条';
 var tb=$('tb');tb.innerHTML='';pr.forEach(function(r){var tr=document.createElement('tr');tr.innerHTML='<td><input type="checkbox"></td><td></td><td></td><td></td>';var cb=tr.querySelector('input');cb.checked=!!sel[r.id];cb.setAttribute('aria-label','选择 '+r.name);cb.onchange=function(){if(cb.checked)sel[r.id]=1;else delete sel[r.id];upd(R,pr);};tr.children[1].textContent=r.name;tr.children[2].textContent=r.dept;tr.children[3].textContent=r.amount.toLocaleString();tb.appendChild(tr);});
 $('empty').hidden=R.length>0;
 if(!R.length){var without=filters.length?all.filter(function(r){return filters.slice(0,-1).every(function(f){return f.k==='dept'?r.dept===f.v:r.amount>f.v;});}).length:0;
  $('empty').innerHTML='';var p=document.createElement('span');p.textContent='没有符合「'+filters.map(function(f){return f.label;}).join(' + ')+'」的记录。去掉「'+filters[filters.length-1].label+'」有 '+without+' 条。 ';var b2=document.createElement('button');b2.type='button';b2.className='btn ghost';b2.textContent='去掉这个条件';b2.onclick=function(){filters.pop();render();};$('empty').appendChild(p);$('empty').appendChild(b2);}
 upd(R,pr);}
function upd(R,pr){var n=Object.keys(sel).length,onPage=pr.filter(function(r){return sel[r.id];}).length,pa=$('pageAll');
 pa.checked=pr.length>0&&onPage===pr.length;pa.indeterminate=onPage>0&&onPage<pr.length;pa.setAttribute('aria-checked',pa.indeterminate?'mixed':String(pa.checked));
 $('batchOk').disabled=n===0;$('batchOk').textContent=n?'批量通过 '+n+' 条':'批量通过';
 var bn=$('selBanner');bn.hidden=n===0;bn.innerHTML='';
 if(n){var t=document.createElement('span');t.textContent=(n===R.length?'已选全部 '+R.length+' 条筛选结果。':'已选 '+n+' 条（本页 '+onPage+' 条）。');bn.appendChild(t);
  if(n<R.length&&onPage===pr.length){var a=document.createElement('button');a.type='button';a.className='linkbtn';a.id='selAllFiltered';a.textContent=' 选择全部 '+R.length+' 条筛选结果';a.onclick=function(){R.forEach(function(r){sel[r.id]=1;});render();};bn.appendChild(a);}}
 $('count').textContent='共 '+R.length+' 条'+(n?'，已选 '+n+' 条':'');}
$('pageAll').onchange=function(){var R=rows(),pr=R.slice(page*PS,page*PS+PS),on=this.checked;pr.forEach(function(r){if(on)sel[r.id]=1;else delete sel[r.id];});upd(R,pr);};
$('addFilter').onclick=function(){if(!filters.some(function(f){return f.k==='amount';}))filters.push({k:'amount',v:80000,label:'金额 > 80,000'});sel={};render();};
$('batchOk').onclick=function(){$('count').textContent='已批量通过 '+Object.keys(sel).length+' 条（演示）';sel={};render();};
render();
})();