'use strict';
const $=id=>document.getElementById(id);
let model=null,revision=0,ioToken=0,page=0;
let savedSignature='',checkpointKind='',exitGuardActive=false;
function workSignature(){return JSON.stringify([model,$('title').value,$('meeting-date').value,$('source').value.replace(/\r\n?/g,'\n')]);}
function hasWork(){return Boolean(model||$('title').value||$('meeting-date').value||$('source').value);}
function hasUnsavedWork(){return workSignature()!==savedSignature;}
function guardExit(event){if(hasUnsavedWork()){event.preventDefault();event.returnValue='';}}
function refreshPersistence(){
  const dirty=hasUnsavedWork();
  if(dirty&&!exitGuardActive){window.addEventListener('beforeunload',guardExit);exitGuardActive=true;}
  else if(!dirty&&exitGuardActive){window.removeEventListener('beforeunload',guardExit);exitGuardActive=false;}
  $('save-source').disabled=!$('source').value;
  $('replace-area').hidden=!hasWork();$('restore-source').disabled=!model;
  $('save-state').textContent=!hasWork()?'자동 저장은 없습니다. 원문은 TXT, 정리한 작업은 JSON으로 저장하세요.':dirty?'저장본에 반영하지 않은 변경이 있습니다. 정리 전 메모는 원문 TXT로 보관할 수 있습니다.':checkpointKind==='json'?'현재 내용으로 작업 JSON 저장을 요청했습니다. 다운로드 파일을 확인해 주세요.':checkpointKind==='import'?'불러온 저장본에서 변경한 내용이 없습니다.':'자동 저장은 없습니다. 작업 파일을 보관해 주세요.';
}
function rememberWork(kind){savedSignature=workSignature();checkpointKind=kind;refreshPersistence();}
function touch(){revision++;$('replace-confirm').checked=false;}
function error(message){$('error').textContent=message;}
function changedSource(){return model&&$('source').value.replace(/\r\n?/g,'\n')!==model.source.replace(/\r\n?/g,'\n');}
function canReplace(includeDraft=true){const exists=includeDraft?hasWork():Boolean(model&&(model.source.trim()||model.items.length));if(exists&&!$('replace-confirm').checked){error('현재 메모나 작업을 교체하려면 교체 확인을 선택해 주세요. 필요하면 먼저 원문 TXT 또는 작업 JSON을 저장하세요.');$('replace-area').hidden=false;return false;}return true;}
function metadata(){if(model){model.title=$('title').value;model.meetingDate=$('meeting-date').value;}}
function refreshSummary(){
  refreshPersistence();
  if(!model)return;
  const result=MeetingActions.inspect(model),s=result.summary;
  $('stats').replaceChildren();
  for(const [label,number,cls] of [['선택 업무',s.selected,''],['검토 완료',s.ready,'ready'],['확인 필요 업무',s.needsReview,'pending'],['미검토 원문',s.pendingNotes,'pending']]){const div=document.createElement('div');div.className='stat '+cls;const span=document.createElement('span');span.textContent=label;const strong=document.createElement('strong');strong.textContent=number;div.append(span,strong);$('stats').append(div);}
  const dirty=changedSource();$('review-work').disabled=dirty;$('save-csv').disabled=dirty||!s.selected;$('save-json').disabled=dirty;
  $('review-state').textContent=dirty?'원문이 바뀌었습니다. 기존 수정 내용을 보존한 상태로 내보내기를 멈췄습니다. 원문을 복원하거나 교체 확인 후 다시 정리하세요.':result.complete?'선택한 업무와 원문 문장의 검토를 마쳤습니다.':`업무 ${s.needsReview}개와 원문 ${s.pendingNotes}줄의 확인이 남아 있습니다. 제외 업무 ${s.excluded}개 · 참고 문장 ${s.referenceNotes}줄`;
  for(const item of result.items){const card=$('task-'+item.id);if(!card)continue;const state=card.querySelector('.state');state.textContent=item.excluded?'제외됨':item.ready?'검토 완료':'확인 필요';state.className='state'+(item.ready?' ready':'');card.querySelector('.task-issues').textContent=item.issues.join(' · ');card.querySelector('[data-field=reviewed]').checked=item.reviewed;}
}
function update(id,patch){MeetingActions.edit(model,id,patch);touch();error('');refreshSummary();}
function field(label,value,tag='input',type='text'){
  const wrap=document.createElement('div'),name=document.createElement('label'),control=document.createElement(tag);name.textContent=label;if(tag==='input')control.type=type;control.value=value;control.setAttribute('aria-label',label);wrap.append(name,control);return{wrap,control};
}
function renderTasks(){
  $('tasks').replaceChildren();const shown=MeetingActions.inspect(model).items.filter(x=>!x.excluded||$('show-excluded').checked);
  $('task-empty').hidden=shown.length>0;
  for(const item of shown){
    const card=document.createElement('article');card.id='task-'+item.id;card.className='task'+(item.excluded?' excluded':'');
    const head=document.createElement('div');head.className='task-header';const heading=document.createElement('h3');heading.textContent=item.sourceLine?`원문 ${item.sourceLine}줄 · ${item.origin==='promoted'?'직접 등록':'값 추출'}`:'직접 추가';const state=document.createElement('span');state.className='state';head.append(heading,state);card.append(head);
    if(item.sourceText){const source=document.createElement('div');source.className='source-quote';source.textContent=item.sourceText;card.append(source);}
    const fields=document.createElement('div');fields.className='task-fields';
    for(const [key,label,max] of [['task','업무',2000],['owner','담당자',200],['due','기한 (YYYY-MM-DD)',100]]){
      const f=field(label,item[key],key==='task'?'textarea':'input');f.control.maxLength=max;f.control.dataset.field=key;if(key==='task')f.wrap.className='wide';if(key==='due')f.control.disabled=item.noDue;
      f.control.addEventListener('input',()=>update(item.id,{[key]:f.control.value}));fields.append(f.wrap);
    }
    const status=field('원문 상태 (선택)',item.status,'select');
    for(const value of MeetingActions.STATUSES)status.control.add(new Option(value||'미입력',value));if(!MeetingActions.STATUSES.includes(item.status))status.control.add(new Option('원문: '+item.status,item.status));status.control.value=item.status;status.control.dataset.field='status';status.control.addEventListener('change',()=>update(item.id,{status:status.control.value}));fields.append(status.wrap);card.append(fields);
    const options=document.createElement('div');options.className='task-options';
    for(const [key,label] of [['noDue','기한 없음으로 확인'],['reviewed','내용 검토 확인'],['excluded','내보내기에서 제외']]){
      const wrap=document.createElement('label');wrap.className='check';const input=document.createElement('input');input.type='checkbox';input.checked=item[key];input.dataset.field=key;const text=document.createElement('span');text.textContent=label;wrap.append(input,text);
      input.addEventListener('change',()=>{if(key==='noDue'){const due=card.querySelector('[data-field=due]');due.disabled=input.checked;if(input.checked)due.value='';update(item.id,{noDue:input.checked,due:due.value});}else update(item.id,{[key]:input.checked});if(key==='excluded')renderTasks();});options.append(wrap);
    }
    card.append(options);const issues=document.createElement('p');issues.className='task-issues';card.append(issues);$('tasks').append(card);
  }
  refreshSummary();
}
function renderNotes(){
  $('notes').replaceChildren();const notes=model.notes.filter(x=>$('note-filter').value==='all'||x.decision==='pending'),pages=Math.max(1,Math.ceil(notes.length/20));page=Math.min(page,pages-1);
  for(const note of notes.slice(page*20,page*20+20)){
    const div=document.createElement('article');div.className='note'+(note.decision==='reference'?' ref':'');const label=document.createElement('h3');label.textContent=`원문 ${note.line}줄 · `+{pending:'미검토',reference:'참고 문장',task:'업무 등록됨'}[note.decision];const text=document.createElement('p');text.textContent=note.text;div.append(label,text);const actions=document.createElement('div');actions.className='actions';
    if(note.decision!=='task'){
      const promote=document.createElement('button');promote.textContent='업무로 등록';promote.addEventListener('click',()=>{try{const item=MeetingActions.promote(model,note.line);touch();error('');renderTasks();renderNotes();$('task-'+item.id)?.scrollIntoView({block:'center'});}catch(e){error(e.message);}});actions.append(promote);
      const reference=document.createElement('button');reference.className='secondary';reference.textContent=note.decision==='reference'?'미검토로 되돌리기':'참고 문장으로 분류';reference.addEventListener('click',()=>{MeetingActions.markReference(model,note.line,note.decision!=='reference');touch();renderNotes();refreshSummary();});actions.append(reference);
    }else{const jump=document.createElement('button');jump.className='secondary';jump.textContent='업무 카드 보기';jump.addEventListener('click',()=>{$('show-excluded').checked=true;renderTasks();$('task-'+note.itemId)?.scrollIntoView({block:'center'});});actions.append(jump);}
    div.append(actions);$('notes').append(div);
  }
  if(!notes.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='이 목록에 남은 문장이 없습니다.';$('notes').append(empty);}
  $('page-info').textContent=`${notes.length}줄 · ${page+1}/${pages}쪽`;$('prev-page').disabled=page===0;$('next-page').disabled=page>=pages-1;
}
function install(next){model=MeetingActions.restore(next);touch();ioToken++;$('title').value=model.title;$('meeting-date').value=model.meetingDate;$('source').value=model.source;$('replace-confirm').checked=false;$('replace-area').hidden=false;$('review-panel').hidden=false;$('show-excluded').checked=false;page=0;error('');renderTasks();renderNotes();$('status').textContent='원문과 추출값을 확인해 주세요. 저장 JSON으로 다음에 이어서 작업할 수 있습니다.';}
function analyze(){if(!canReplace(false))return;try{if(!$('source').value.trim())throw Error('정리할 회의 원문을 입력해 주세요.');install(MeetingActions.parse($('source').value,{title:$('title').value,meetingDate:$('meeting-date').value}));}catch(e){error(e.message);}}
function snapshot(){if(!model||changedSource())throw Error('원문 변경을 정리하거나 복원한 뒤 저장해 주세요.');metadata();return MeetingActions.restore(model);}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('analyze').addEventListener('click',analyze);
$('source').addEventListener('input',()=>{touch();$('replace-confirm').checked=false;error('');refreshSummary();});
for(const id of ['title','meeting-date'])$(id).addEventListener('input',()=>{touch();metadata();error('');refreshPersistence();});
$('restore-source').addEventListener('click',()=>{if(model){$('source').value=model.source;$('replace-confirm').checked=false;touch();error('');refreshSummary();$('status').textContent='현재 작업의 원문을 복원했습니다. 업무 수정 내용은 유지했습니다.';}});
$('sample').addEventListener('click',()=>{if(canReplace())install(MeetingActions.parse(MeetingSample.source,MeetingSample));});
$('clear').addEventListener('click',()=>{if(!canReplace())return;model=null;touch();ioToken++;for(const id of ['title','meeting-date','source','text-file','json-file'])$(id).value='';$('review-panel').hidden=$('replace-area').hidden=true;$('replace-confirm').checked=false;error('');$('status').textContent='원문을 넣거나 가상 예제로 시작하세요.';rememberWork('');});
$('add-task').addEventListener('click',()=>{try{const item=MeetingActions.addManual(model);touch();renderTasks();$('task-'+item.id).scrollIntoView({block:'center'});}catch(e){error(e.message);}});
$('show-excluded').addEventListener('change',renderTasks);$('note-filter').addEventListener('change',()=>{page=0;renderNotes();});$('prev-page').addEventListener('click',()=>{page--;renderNotes();});$('next-page').addEventListener('click',()=>{page++;renderNotes();});
$('open-text').addEventListener('click',()=>{if(!canReplace())return;$('text-file').value='';$('text-file').click();});
$('text-file').addEventListener('change',async()=>{const file=$('text-file').files[0];if(!file)return;const token=++ioToken,rev=revision;try{if(file.size>MeetingActions.LIMITS.fileBytes)throw Error('TXT·MD는 UTF-8, 500 KB 이하로 나눠 주세요.');const source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());if(token!==ioToken||rev!==revision)return;if(source.length>MeetingActions.LIMITS.source)throw Error('원문은 100,000자 이하로 나눠 주세요.');if(!canReplace())return;$('source').value=source;$('replace-confirm').checked=false;touch();error('');refreshSummary();$('status').textContent='파일을 읽었습니다. 원문 정리하기를 눌러 주세요.';}catch(e){if(token===ioToken)error('파일을 읽지 못했습니다. UTF-8 형식과 크기를 확인해 주세요. '+e.message);}});
$('open-json').addEventListener('click',()=>{if(!canReplace())return;$('json-file').value='';$('json-file').click();});
$('json-file').addEventListener('change',async()=>{const file=$('json-file').files[0];if(!file)return;const token=++ioToken,rev=revision;try{if(file.size>MeetingActions.LIMITS.snapshotBytes)throw Error('작업 JSON이 너무 큽니다. 회의를 나눠 주세요.');const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));if(token!==ioToken||rev!==revision)return;const next=MeetingActions.restore(data);if(!canReplace())return;install(next);rememberWork('import');}catch(e){if(token===ioToken)error('저장본을 열지 못했습니다. 현재 작업은 유지했습니다. '+e.message);}});
$('save-json').addEventListener('click',()=>{try{const text=JSON.stringify(snapshot(),null,2)+'\n';if(new Blob([text]).size>MeetingActions.LIMITS.snapshotBytes)throw Error('저장본이 너무 큽니다. 회의를 나눠 정리해 주세요.');download('meeting-review.json',text,'application/json');rememberWork('json');$('status').textContent='작업 JSON 저장을 요청했습니다. 전체 원문도 포함되어 있으니 다운로드 파일을 확인해 주세요.';}catch(e){error(e.message);}});
$('save-csv').addEventListener('click',()=>{try{download('meeting-actions.csv',CSVReview.csv(MeetingActions.rows(snapshot())),'text/csv;charset=utf-8');$('status').textContent='선택 업무 CSV를 내려받았습니다. 확인 필요 항목과 미검토 원문 수를 확인하세요.';}catch(e){error(e.message);}});

$('save-source').addEventListener('click',()=>{if(!$('source').value)return;try{download('meeting-source.txt',$('source').value,'text/plain;charset=utf-8');$('status').textContent='원문 TXT 저장을 요청했습니다. 제목·회의일·업무 수정값은 포함하지 않습니다. 정리한 작업은 JSON으로도 저장하세요.';}catch(e){error(e.message);}});
rememberWork('');
