(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StudyEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const clone = x => JSON.parse(JSON.stringify(x));
  function sample() {
    return {
      slots: ['Mon 10:00','Mon 11:00','Tue 10:00','Tue 11:00','Wed 10:00','Wed 11:00'],
      rooms: [{id:'r1',name:'Studio A',capacity:24},{id:'r2',name:'Studio B',capacity:12},{id:'r3',name:'Lab',capacity:18}],
      speakers: [
        {id:'p1',name:'Maya Chen',available:[0,1,2,4,5]},
        {id:'p2',name:'Alex Rivera',available:[0,1,3,4,5]},
        {id:'p3',name:'Sam Patel',available:[0,2,3,4]},
        {id:'p4',name:'Jordan Lee',available:[1,2,3,5]},
        {id:'p5',name:'Taylor Kim',available:[0,1,2,3,4,5]}
      ],
      sessions: [
        {id:'s1',name:'Web foundations',speaker:'p1',attendance:18,preferred:0,prerequisite:''},
        {id:'s2',name:'Data structures',speaker:'p2',attendance:22,preferred:0,prerequisite:''},
        {id:'s3',name:'Python workshop',speaker:'p3',attendance:14,preferred:1,prerequisite:''},
        {id:'s4',name:'UX research',speaker:'p4',attendance:10,preferred:1,prerequisite:''},
        {id:'s5',name:'SQL essentials',speaker:'p5',attendance:16,preferred:2,prerequisite:''},
        {id:'s6',name:'Frontend lab',speaker:'p1',attendance:12,preferred:2,prerequisite:'s1'},
        {id:'s7',name:'Algorithms lab',speaker:'p2',attendance:18,preferred:3,prerequisite:'s2'},
        {id:'s8',name:'Data analysis',speaker:'p3',attendance:15,preferred:4,prerequisite:'s3'}
      ]
    };
  }
  function checkInput(d) {
    const errors=[];
    if (!d || !Array.isArray(d.slots)||!Array.isArray(d.rooms)||!Array.isArray(d.speakers)||!Array.isArray(d.sessions)) return ['Invalid planner data.'];
    if (!d.slots.length||!d.rooms.length||!d.speakers.length) errors.push('At least one slot, room and speaker are required.');
    for (const [label,items] of [['room',d.rooms],['speaker',d.speakers],['session',d.sessions]]) {
      if (items.some(x=>!x || typeof x.id!=='string'||!x.id||typeof x.name!=='string'||!x.name.trim()) || new Set(items.map(x=>x.id)).size!==items.length) errors.push('Invalid or duplicate '+label+'.');
    }
    if(errors.length) return errors;
    for(const r of d.rooms) if(!Number.isInteger(r.capacity)||r.capacity<1) errors.push('Invalid capacity for '+r.name);
    for(const p of d.speakers) if(!Array.isArray(p.available)||p.available.some(t=>!Number.isInteger(t)||t<0||t>=d.slots.length)) errors.push('Invalid availability for '+p.name);
    for(const s of d.sessions) {
      if(!d.speakers.some(p=>p.id===s.speaker)||!Number.isInteger(s.attendance)||s.attendance<1||!Number.isInteger(s.preferred)||s.preferred<0||s.preferred>=d.slots.length) errors.push('Invalid settings for '+s.name);
      if(s.prerequisite && !d.sessions.some(x=>x.id===s.prerequisite)) errors.push('Missing prerequisite for '+s.name);
      let seen=new Set([s.id]), cur=s;
      while(cur && cur.prerequisite) {
        if(seen.has(cur.prerequisite)) {errors.push('Prerequisite cycle involving '+s.name);break;}
        seen.add(cur.prerequisite);cur=d.sessions.find(x=>x.id===cur.prerequisite);
      }
    }
    return errors;
  }
  function validate(d,plan) {
    const errors=checkInput(d);
    if(errors.length) return errors;
    if(!Array.isArray(plan)) return ['No schedule.'];
    const seen=new Map(), occupied=new Set(), speakers=new Set();
    for(const a of plan) {
      const s=d.sessions.find(x=>x.id===a.session),r=d.rooms.find(x=>x.id===a.room);
      if(!s||!r||!Number.isInteger(a.slot)||a.slot<0||a.slot>=d.slots.length) {errors.push('Invalid assignment.');continue;}
      if(seen.has(s.id)) errors.push('Duplicate session: '+s.name);
      seen.set(s.id,a);
      if(r.capacity<s.attendance) errors.push('Capacity exceeded: '+s.name);
      if(!d.speakers.find(p=>p.id===s.speaker).available.includes(a.slot)) errors.push('Speaker unavailable: '+s.name);
      const rk=a.room+'|'+a.slot,pk=s.speaker+'|'+a.slot;
      if(occupied.has(rk)) errors.push('Room collision.');
      if(speakers.has(pk)) errors.push('Speaker collision.');
      occupied.add(rk);speakers.add(pk);
    }
    for(const s of d.sessions) {
      if(!seen.has(s.id)) errors.push('Unscheduled: '+s.name);
      if(s.prerequisite && seen.has(s.id) && (!seen.has(s.prerequisite)||seen.get(s.prerequisite).slot>=seen.get(s.id).slot)) errors.push('Prerequisite order: '+s.name);
    }
    return errors;
  }
  function solve(d,limit=25000) {
    const errors=checkInput(d);
    if(errors.length) return {plan:null,errors,nodes:0,limited:false};
    const byId=new Map(d.sessions.map(s=>[s.id,s]));
    const domains=new Map(d.sessions.map(s=>{
      const p=d.speakers.find(p=>p.id===s.speaker), choices=[];
      for(const slot of [...new Set(p.available)]) for(const r of d.rooms)
        if(r.capacity>=s.attendance) choices.push({session:s.id,room:r.id,slot,cost:Math.abs(slot-s.preferred)});
      choices.sort((a,b)=>a.cost-b.cost||a.slot-b.slot||a.room.localeCompare(b.room));
      return [s.id,choices];
    }));
    const assigned=new Map();
    function fits(c) {
      const s=byId.get(c.session), pre=assigned.get(s.prerequisite);
      if(pre && pre.slot>=c.slot) return false;
      for(const a of assigned.values()) {
        const other=byId.get(a.session);
        if(a.slot===c.slot&&(a.room===c.room||other.speaker===s.speaker)) return false;
        if(other.prerequisite===s.id&&a.slot<=c.slot) return false;
      }
      return true;
    }
    let best=null,bestCost=Infinity,nodes=0,limited=false;
    function visit(cost) {
      if(nodes>=limit) {limited=true;return;}
      nodes++;
      if(cost>=bestCost) return;
      if(assigned.size===d.sessions.length) {
        best=[...assigned.values()].map(({session,room,slot})=>({session,room,slot}));bestCost=cost;return;
      }
      let id=null,options=null,lower=cost;
      for(const s of d.sessions) if(!assigned.has(s.id)) {
        const choices=domains.get(s.id).filter(fits);
        if(!choices.length) return;
        lower+=choices[0].cost;
        if(!options||choices.length<options.length) {id=s.id;options=choices;}
      }
      if(lower>=bestCost) return;
      for(const c of options) {
        if(nodes>=limit) {limited=true;break;}
        assigned.set(id,c);visit(cost+c.cost);assigned.delete(id);
      }
    }
    visit(0);
    return {plan:best,score:best?bestCost:null,nodes,limited,errors:best?[]:[limited?'Search limit reached before finding a schedule.':'No feasible schedule for these constraints.']};
  }
  return {sample,clone,checkInput,validate,solve};
});
