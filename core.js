(function (root) {
  'use strict';
  const LIMITS = Object.freeze({source: 100000, lines: 2000, tasks: 200, fileBytes: 500000, snapshotBytes: 5000000});
  const STATUSES = ['', '미착수', '진행', '완료', '보류', '취소'];
  const labels = new Map([['업무','task'],['할 일','task'],['액션','task'],['task','task'],['action','task'],['담당','owner'],['담당자','owner'],['owner','owner'],['assignee','owner'],['기한','due'],['마감','due'],['due','due'],['deadline','due'],['상태','status'],['status','status']]);
  const fail = message => { throw Error(message); };
  const linesOf = source => source.split(/\r\n|\n|\r/);
  function date(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y,m,d] = s.split('-').map(Number), days = [31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
    return y>=1 && m>=1 && m<=12 && d>=1 && d<=days[m-1];
  }
  function pipe(text) {
    let s=text.trim(); if (s.startsWith('|')) s=s.slice(1); if (s.endsWith('|') && !s.endsWith('\\|')) s=s.slice(0,-1);
    const out=[];let value='';
    for(let i=0;i<s.length;i++) { if(s[i]==='\\'&&s[i+1]==='|'){value+='|';i++;} else if(s[i]==='|'){out.push(value.trim());value='';} else value+=s[i]; }
    out.push(value.trim());return out;
  }
  const key = s => labels.get(s.trim().replace(/^(?:\*\*|`)|(?:\*\*|`)$/g,'').toLowerCase());
  function newItem(id, origin, sourceLine, sourceText, fields={}) {
    return {id,origin,sourceLine,sourceText,task:fields.task||'',owner:fields.owner||'',due:fields.due||'',status:fields.status||'',noDue:false,reviewed:false,excluded:false};
  }
  function parse(source, metadata={}) {
    if(typeof source!=='string'||source.length>LIMITS.source) fail('원문은 100,000자 이하로 나눠 주세요.');
    const lines=linesOf(source); if(lines.length>LIMITS.lines) fail('원문은 2,000줄 이하로 나눠 주세요.');
    const model={version:1,title:metadata.title||'',meetingDate:metadata.meetingDate||'',source,items:[],notes:[]};
    const add=(origin,line,text,fields)=>{if(model.items.length>=LIMITS.tasks)fail('업무는 200개 이하로 나눠 주세요.');model.items.push(newItem('a'+(model.items.length+1),origin,line,text,fields));};
    let header=null;
    for(let i=0;i<lines.length;i++) {
      const raw=lines[i],trimmed=raw.trim(); if(!trimmed){header=null;continue;}
      const cells=pipe(raw), next=i+1<lines.length?pipe(lines[i+1]):[];
      if(cells.length>1&&next.length===cells.length&&next.every(s=>/^:?-{3,}:?$/.test(s))) {
        const mapping=cells.map(key),mapped=mapping.filter(Boolean);
        if(mapping.includes('task')&&new Set(mapped).size===mapped.length){header=mapping;i++;continue;}
      }
      if(header&&trimmed.includes('|')) {
        if(cells.length===header.length){const fields={};header.forEach((field,j)=>{if(field)fields[field]=cells[j];});add('table',i+1,raw,fields);continue;}
      } else header=null;
      if(/^#{1,6}\s/.test(trimmed))continue;
      const bullet=trimmed.replace(/^(?:[-*+]\s+|\d+[.)]\s+)/,'');
      const parts=pipe(bullet),fields={};let valid=true;
      for(const part of parts){const match=/^([^:：]+)[:：]\s*(.*)$/.exec(part),field=match?key(match[1]):null;if(!field||Object.hasOwn(fields,field)){valid=false;break;}fields[field]=match[2].trim();}
      if(valid&&Object.hasOwn(fields,'task')) add('labeled',i+1,raw,fields);
      else model.notes.push({line:i+1,text:raw,decision:'pending',itemId:''});
    }
    return model;
  }
  function uncertain(s) {return /[?？]|확인\s*필요|추후\s*(?:지정|확인)|^(?:미정|미확정|미확인|미지정|tbd|todo|pending)(?:$|[\s(（])/i.test(s.trim());}
  function assess(item) {
    const issues=[];
    if(!item.task.trim()||uncertain(item.task))issues.push('업무 확인 필요');
    if(!item.owner.trim()||uncertain(item.owner))issues.push('담당자 확인 필요');
    if(item.noDue){if(item.due.trim())issues.push('기한 없음과 날짜가 함께 입력됨');}
    else if(!date(item.due.trim()))issues.push('기한을 실제 YYYY-MM-DD로 확인');
    if(!STATUSES.includes(item.status))issues.push('원문 상태 확인 필요');
    if(!item.reviewed)issues.push('검토 확인 필요');
    return issues;
  }
  function inspect(model) {
    const selected=model.items.filter(x=>!x.excluded),groups=new Map();
    for(const item of selected){const k=JSON.stringify([item.task.trim(),item.owner.trim(),item.due.trim(),item.noDue]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item.id);}
    const duplicateIds=new Set(Array.from(groups.values()).filter(g=>g.length>1).flat());
    const items=model.items.map(item=>({...item,issues:item.excluded?[]:[...assess(item),...(duplicateIds.has(item.id)?['같은 업무·담당자·기한이 반복됨']:[])],ready:!item.excluded&&assess(item).length===0&&!duplicateIds.has(item.id)}));
    const ready=items.filter(x=>x.ready).length,pending=model.notes.filter(x=>x.decision==='pending').length;
    return {items,summary:{selected:selected.length,ready,needsReview:selected.length-ready,excluded:model.items.length-selected.length,pendingNotes:pending,referenceNotes:model.notes.filter(x=>x.decision==='reference').length},complete:selected.length>0&&ready===selected.length&&pending===0};
  }
  function edit(model,id,patch) {
    const item=model.items.find(x=>x.id===id);if(!item)fail('업무를 찾지 못했습니다.');
    for(const k of Object.keys(patch))if(!['task','owner','due','status','noDue','reviewed','excluded'].includes(k))fail('지원하지 않는 수정 항목입니다.');
    const material=Object.keys(patch).some(k=>k!=='reviewed'&&item[k]!==patch[k]);
    Object.assign(item,patch);if(material)item.reviewed=false;
  }
  function addManual(model) {
    if(model.items.length>=LIMITS.tasks)fail('업무는 200개 이하로 나눠 주세요.');
    let number=1;while(model.items.some(x=>x.id==='m'+number))number++;
    const item=newItem('m'+number,'manual',null,'');model.items.push(item);return item;
  }
  function promote(model,line) {
    const note=model.notes.find(x=>x.line===line);if(!note)fail('원문 줄을 찾지 못했습니다.');
    if(note.decision==='task')return model.items.find(x=>x.id===note.itemId);
    if(model.items.length>=LIMITS.tasks)fail('업무는 200개 이하로 나눠 주세요.');
    const item=newItem('p'+line,'promoted',line,note.text,{task:note.text.trim()});
    model.items.push(item);note.decision='task';note.itemId=item.id;return item;
  }
  function markReference(model,line,reference=true) {
    const note=model.notes.find(x=>x.line===line);if(!note||note.decision==='task')fail('이미 업무로 등록한 줄은 업무 카드에서 제외 여부를 바꿔 주세요.');
    note.decision=reference?'reference':'pending';
  }
  function object(value,keys,where) {
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))fail(where+' 형식을 확인해 주세요.');
  }
  function string(value,max,where) {if(typeof value!=='string'||value.length>max||value.includes('\u0000'))fail(where+' 길이나 형식을 확인해 주세요.');}
  function restore(input) {
    object(input,['version','title','meetingDate','source','items','notes'],'저장본');
    if(input.version!==1)fail('저장본 version은 1이어야 합니다.');
    string(input.title,200,'회의 제목');string(input.meetingDate,10,'회의일');if(input.meetingDate&&!date(input.meetingDate))fail('회의일 형식을 확인해 주세요.');
    string(input.source,LIMITS.source,'원문');const original=parse(input.source,{title:input.title,meetingDate:input.meetingDate});
    if(!Array.isArray(input.items)||input.items.length>LIMITS.tasks||!Array.isArray(input.notes)||input.notes.length!==original.notes.length)fail('업무 또는 원문 목록을 확인해 주세요.');
    const ids=new Set(),sourceLines=linesOf(input.source);
    const items=input.items.map(item=>{
      object(item,['id','origin','sourceLine','sourceText','task','owner','due','status','noDue','reviewed','excluded'],'업무');
      string(item.id,20,'업무 ID');if(!/^[amp][1-9]\d*$/.test(item.id)||ids.has(item.id))fail('업무 ID가 잘못되었거나 중복됩니다.');ids.add(item.id);
      for(const [k,n] of [['task',2000],['owner',200],['due',100],['status',50],['sourceText',LIMITS.source]])string(item[k],n,k);
      for(const k of ['noDue','reviewed','excluded'])if(typeof item[k]!=='boolean')fail(k+' 설정이 잘못되었습니다.');
      if(!['labeled','table','manual','promoted'].includes(item.origin))fail('업무 출처를 확인해 주세요.');
      if(item.origin==='manual'){if(!item.id.startsWith('m')||item.sourceLine!==null||item.sourceText!=='')fail('직접 추가한 업무의 출처가 잘못되었습니다.');}
      else if(!Number.isInteger(item.sourceLine)||item.sourceLine<1||sourceLines[item.sourceLine-1]!==item.sourceText)fail('업무 원문과 줄 번호가 일치하지 않습니다.');
      if(item.origin==='promoted'&&item.id!=='p'+item.sourceLine)fail('원문 등록 업무의 ID가 잘못되었습니다.');
      if(item.origin==='labeled'||item.origin==='table'){
        const base=original.items.find(x=>x.id===item.id);if(!base||base.origin!==item.origin||base.sourceLine!==item.sourceLine||base.sourceText!==item.sourceText)fail('추출 업무의 출처가 저장 원문과 다릅니다.');
      }
      return {...item};
    });
    for(const item of original.items)if(!items.some(x=>x.id===item.id&&x.origin===item.origin))fail('원래 추출한 업무가 저장본에서 빠졌습니다. 삭제 대신 제외를 사용해 주세요.');
    const seenLines=new Set();
    const notes=input.notes.map(note=>{
      object(note,['line','text','decision','itemId'],'원문 검토');const base=original.notes.find(x=>x.line===note.line);
      if(!base||base.text!==note.text||seenLines.has(note.line)||!['pending','reference','task'].includes(note.decision))fail('원문 검토 목록이 원문과 다릅니다.');seenLines.add(note.line);
      if(note.decision==='task'){if(!items.some(x=>x.id===note.itemId&&x.origin==='promoted'&&x.sourceLine===note.line))fail('원문과 등록 업무 연결이 없습니다.');}
      else if(note.itemId!=='')fail('원문 분류의 업무 연결이 잘못되었습니다.');
      return {...note};
    });
    for(const item of items.filter(x=>x.origin==='promoted'))if(!notes.some(x=>x.itemId===item.id&&x.decision==='task'))fail('등록 업무의 원문 연결이 없습니다.');
    return {version:1,title:input.title,meetingDate:input.meetingDate,source:input.source,items,notes};
  }
  function rows(model) {
    const result=inspect(model);
    return [['review_state','task','owner','due','no_due','input_status','review_notes','source_line','source_text','origin','meeting_title','meeting_date','pending_source_lines'],...result.items.filter(x=>!x.excluded).map(x=>[x.ready?'reviewed':'needs_review',x.task,x.owner,x.due,x.noDue?'true':'false',x.status,x.issues.join(' / '),x.sourceLine??'',x.sourceText,x.origin,model.title,model.meetingDate,result.summary.pendingNotes])];
  }
  const api={LIMITS,STATUSES,date,pipe,parse,inspect,edit,addManual,promote,markReference,restore,rows};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MeetingActions=api;
})(typeof window!=='undefined'?window:globalThis);
