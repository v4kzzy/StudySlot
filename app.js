(function(){
  'use strict';
  const E=StudyEngine, $=id=>document.getElementById(id);
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key='studyslot-v1';
  let data=E.sample(), plan=null, editing=null, draftResources=null;
  let message='', isError=false;
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
  function notice(text,error=false){message=text;isError=error;}
  function persist(){try{localStorage.setItem(key,JSON.stringify({data,plan}));}catch(e){notice('Browser storage is unavailable. Use Save project to keep a copy.',true);}}
  function render(){
    const count=plan?plan.length:0;
    const cost=plan?plan.reduce((v,a)=>v+Math.abs(a.slot-data.sessions.find(s=>s.id===a.session).preferred),0):null;
    $('stats').innerHTML=[['Sessions',data.sessions.length],['Scheduled',count],['Rooms',data.rooms.length],['Preference distance',cost===null?'—':cost]].map(([k,v])=>'<div class="stat"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('');
    $('notice').textContent=message;$('notice').className=isError?'error':'';
    const grid=$('grid');
    grid.style.gridTemplateColumns='130px repeat('+data.slots.length+', minmax(105px,1fr))';
    let html='<div class="cell headcell">Room / time</div>'+data.slots.map(t=>'<div class="cell headcell">'+esc(t)+'</div>').join('');
    for(const r of data.rooms){
      html+='<div class="cell roomcell">'+esc(r.name)+'<small>'+r.capacity+' seats</small></div>';
      for(let t=0;t<data.slots.length;t++){
        const a=plan?.find(a=>a.room===r.id&&a.slot===t);
        if(!a){html+='<div class="cell empty">—</div>';continue;}
        const s=data.sessions.find(s=>s.id===a.session),p=data.speakers.find(p=>p.id===s.speaker);
        const color=data.speakers.indexOf(p)%3;
        html+='<div class="cell"><button class="card c'+color+'" data-edit="'+esc(s.id)+'">'+esc(s.name)+'<small>'+esc(p.name)+' · '+s.attendance+' people</small></button></div>';
      }
    }
    grid.innerHTML=html;
    $('library').innerHTML=data.sessions.map(s=>'<button class="item" data-edit="'+esc(s.id)+'"><strong>'+esc(s.name)+'</strong><small>'+esc(data.speakers.find(p=>p.id===s.speaker).name)+' · '+s.attendance+' people</small><span class="tag">Prefers '+esc(data.slots[s.preferred])+'</span></button>').join('')||'<p>No sessions yet.</p>';
    $('csv').disabled=!plan;
  }
  function generate(){
    const result=E.solve(data);
    if(result.plan && !E.validate(data,result.plan).length){
      plan=result.plan;
      notice('Schedule validated · '+result.nodes.toLocaleString()+' search nodes · '+(result.limited?'Search limit reached, best found shown.':'Best preference score found.'));
    }else{plan=null;notice(result.errors.join(' '),true);}
    persist();render();
  }
  function openEditor(id){
    editing=id||null;
    const s=data.sessions.find(x=>x.id===id);
    $('editorTitle').textContent=s?'Edit session':'Add session';
    $('sName').value=s?.name||'';
    $('sCount').value=s?.attendance||10;
    $('sSpeaker').innerHTML=data.speakers.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
    $('sSpeaker').value=s?.speaker||data.speakers[0].id;
    $('sTime').innerHTML=data.slots.map((t,i)=>'<option value="'+i+'">'+esc(t)+'</option>').join('');
    $('sTime').value=s?.preferred??0;
    $('sPre').innerHTML='<option value="">None</option>'+data.sessions.filter(x=>x.id!==id).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
    $('sPre').value=s?.prerequisite||'';
    $('delete').hidden=!s;
    $('editor').showModal();
  }
  function commit(next){
    const errors=E.checkInput(next);
    if(errors.length){alert(errors.join('\n'));return false;}
    data=next;plan=null;notice('Changes saved. Generate a new schedule to update the timetable.');
    persist();render();return true;
  }
  $('sessionForm').addEventListener('submit',e=>{
    e.preventDefault();
    const next=E.clone(data),s={id:editing||uid(),name:$('sName').value.trim(),speaker:$('sSpeaker').value,attendance:Number($('sCount').value),preferred:Number($('sTime').value),prerequisite:$('sPre').value};
    if(editing) next.sessions=next.sessions.map(x=>x.id===editing?s:x);else next.sessions.push(s);
    if(commit(next)) $('editor').close();
  });
  $('delete').onclick=()=>{
    if(data.sessions.some(s=>s.prerequisite===editing)){alert('Remove this session as a prerequisite from dependent sessions first.');return;}
    if(!confirm('Delete this session?'))return;
    const next=E.clone(data);next.sessions=next.sessions.filter(s=>s.id!==editing);
    if(commit(next))$('editor').close();
  };
  function readResources(){
    const root=$('resourceFields');
    draftResources.rooms.forEach((r,i)=>{r.name=root.querySelector('[data-rname="'+i+'"]').value.trim();r.capacity=Number(root.querySelector('[data-cap="'+i+'"]').value);});
    draftResources.speakers.forEach((p,i)=>{
      p.name=root.querySelector('[data-pname="'+i+'"]').value.trim();
      p.available=[...root.querySelectorAll('[data-person="'+i+'"]:checked')].map(x=>Number(x.value));
    });
    draftResources.slots=draftResources.slots.map((_,i)=>root.querySelector('[data-slot="'+i+'"]').value.trim());
  }
  function renderResources(){
    const d=draftResources;
    $('resourceFields').innerHTML='<h3>Time slots</h3>'+d.slots.map((t,i)=>'<label>Slot '+(i+1)+'<input required maxlength="35" data-slot="'+i+'" value="'+esc(t)+'"></label>').join('')+
      '<h3>Rooms</h3>'+d.rooms.map((r,i)=>'<div class="resource-row"><label>Name<input required data-rname="'+i+'" value="'+esc(r.name)+'"></label><label>Capacity<input required type="number" min="1" data-cap="'+i+'" value="'+r.capacity+'"></label></div>').join('')+
      '<button type="button" id="addRoom">+ Room</button><h3>Speakers</h3>'+
      d.speakers.map((p,i)=>'<div class="resource-row"><label>Name<input required data-pname="'+i+'" value="'+esc(p.name)+'"></label><div class="checks">'+d.slots.map((t,j)=>'<label><input type="checkbox" data-person="'+i+'" value="'+j+'" '+(p.available.includes(j)?'checked':'')+'> '+esc(t)+'</label>').join('')+'</div></div>').join('')+
      '<button type="button" id="addPerson">+ Speaker</button>';
    $('addRoom').onclick=()=>{readResources();d.rooms.push({id:uid(),name:'New room',capacity:20});renderResources();};
    $('addPerson').onclick=()=>{readResources();d.speakers.push({id:uid(),name:'New speaker',available:d.slots.map((_,i)=>i)});renderResources();};
  }
  $('settings').onclick=()=>{draftResources=E.clone(data);renderResources();$('resource').showModal();};
  $('resourceForm').onsubmit=e=>{
    e.preventDefault();readResources();
    if(draftResources.slots.some(x=>!x)){alert('Enter a name for every time slot.');return;}
    if(commit(draftResources))$('resource').close();
  };
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
  document.addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b)openEditor(b.dataset.edit);});
  $('add').onclick=()=>openEditor();$('generate').onclick=generate;
  function download(name,content,type){
    const url=URL.createObjectURL(new Blob([content],{type}));
    const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('backup').onclick=()=>download('studyslot-project.json',JSON.stringify({version:1,data,plan},null,2),'application/json');
  $('csv').onclick=()=>{
    if(!plan)return;
    const quote=v=>{let s=String(v);if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const rows=[['Session','Speaker','Time','Room','Attendance'],...plan.slice().sort((a,b)=>a.slot-b.slot||a.room.localeCompare(b.room)).map(a=>{
      const s=data.sessions.find(s=>s.id===a.session);
      return [s.name,data.speakers.find(p=>p.id===s.speaker).name,data.slots[a.slot],data.rooms.find(r=>r.id===a.room).name,s.attendance];
    })];
    download('studyslot-timetable.csv',rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  };
  $('load').onclick=()=>$('file').click();
  function acceptProject(p){
    const d=p?.data;
    if(p?.version!==1||!d||E.checkInput(d).length||d.slots.length>24||d.rooms.length>12||d.speakers.length>60||d.sessions.length>60||
      d.slots.some(t=>typeof t!=='string'||!t.trim()))throw Error('Invalid or oversized StudySlot project.');
    if(p.plan!==null && (!Array.isArray(p.plan)||E.validate(d,p.plan).length))throw Error('The saved schedule is invalid.');
    return {data:d,plan:p.plan};
  }
  $('file').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>2000000)throw Error('Project file is too large.');
      const p=acceptProject(JSON.parse(await f.text()));
      if(confirm('Open this project and replace the current workspace?')){data=p.data;plan=p.plan;notice('Project opened.');persist();render();}
    }catch(err){alert(err.message);}
    finally{e.target.value='';}
  };
  try{const saved=localStorage.getItem(key);if(saved){const p=acceptProject({...JSON.parse(saved),version:1});data=p.data;plan=p.plan;}}catch(e){}
  if(!plan)generate();else{notice('Saved schedule loaded and validated.');render();}
})();
