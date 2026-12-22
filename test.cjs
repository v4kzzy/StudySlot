const assert=require('node:assert/strict');
const E=require('./engine.js');
let passed=0;
function test(name,fn){
  try{fn();passed++;console.log('PASS '+name);}
  catch(e){console.error('FAIL '+name,e.message);process.exitCode=1;}
}
const d=E.sample(),r=E.solve(d);
test('sample has a solution',()=>assert.ok(r.plan));
test('solution passes independent validation',()=>assert.deepEqual(E.validate(d,r.plan),[]));
test('all sessions scheduled once',()=>assert.equal(new Set(r.plan.map(a=>a.session)).size,d.sessions.length));
test('deterministic results',()=>assert.deepEqual(E.solve(d).plan,r.plan));
test('missing session rejected',()=>assert.ok(E.validate(d,r.plan.slice(1)).length));
test('duplicate session rejected',()=>assert.ok(E.validate(d,[...r.plan,r.plan[0]]).length));
test('invalid room rejected',()=>assert.ok(E.validate(d,[{...r.plan[0],room:'bad'},...r.plan.slice(1)]).length));
test('invalid slot rejected',()=>assert.ok(E.validate(d,[{...r.plan[0],slot:99},...r.plan.slice(1)]).length));
test('capacity violation rejected',()=>{
  const x=E.clone(d);x.rooms.forEach(r=>r.capacity=1);
  assert.ok(E.validate(x,r.plan).some(e=>e.includes('Capacity')));
});
test('speaker availability enforced',()=>{
  const x=E.clone(d);x.speakers.forEach(p=>p.available=[]);
  assert.ok(E.validate(x,r.plan).some(e=>e.includes('unavailable')));
  assert.equal(E.solve(x).plan,null);
});
test('room collision rejected',()=>{
  const p=E.clone(r.plan);p[1].room=p[0].room;p[1].slot=p[0].slot;
  assert.ok(E.validate(d,p).some(e=>e.includes('Room collision')));
});
test('speaker collision rejected',()=>{
  const p=E.clone(r.plan),a=p.find(x=>x.session==='s1'),b=p.find(x=>x.session==='s6');
  b.slot=a.slot;
  assert.ok(E.validate(d,p).some(e=>e.includes('Speaker collision')));
});
test('prerequisite order enforced',()=>{
  const p=E.clone(r.plan),a=p.find(x=>x.session==='s1'),b=p.find(x=>x.session==='s6');
  b.slot=a.slot;
  assert.ok(E.validate(d,p).some(e=>e.includes('Prerequisite order')));
});
test('prerequisite cycle rejected',()=>{
  const x=E.clone(d);x.sessions[0].prerequisite='s6';
  assert.ok(E.checkInput(x).some(e=>e.includes('cycle')));
  assert.equal(E.solve(x).plan,null);
});
test('missing speaker rejected',()=>{
  const x=E.clone(d);x.sessions[0].speaker='missing';assert.ok(E.checkInput(x).length);
});
test('impossible capacity reported',()=>{
  const x=E.clone(d);x.rooms.forEach(r=>r.capacity=1);
  const result=E.solve(x);assert.equal(result.plan,null);assert.equal(result.limited,false);
});
test('zero search budget reported',()=>{const r=E.solve(d,0);assert.equal(r.plan,null);assert.equal(r.limited,true);});
test('preference score calculated correctly',()=>{
  const cost=r.plan.reduce((v,a)=>v+Math.abs(a.slot-d.sessions.find(s=>s.id===a.session).preferred),0);
  assert.equal(r.score,cost);
});
test('empty session list has an empty schedule',()=>{
  const x=E.clone(d);x.sessions=[];assert.deepEqual(E.solve(x).plan,[]);
});
let seed=15;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
test('100 seeded feasible randomized cases',()=>{
  for(let n=0;n<100;n++){
    const x={
      slots:['A','B','C','D'],rooms:[{id:'r1',name:'One',capacity:20},{id:'r2',name:'Two',capacity:20}],
      speakers:[],sessions:[]
    };
    for(let i=0;i<4;i++){
      const available=[i];
      for(let t=0;t<4;t++)if(t!==i&&random()<0.5)available.push(t);
      x.speakers.push({id:'p'+i,name:'Person '+i,available});
      x.sessions.push({id:'s'+i,name:'Session '+i,speaker:'p'+i,attendance:1+Math.floor(random()*20),preferred:Math.floor(random()*4),prerequisite:i===3?'s0':''});
    }
    const result=E.solve(x);
    assert.ok(result.plan,'case '+n);
    assert.deepEqual(E.validate(x,result.plan),[],'case '+n);
  }
});
console.log('\n'+passed+'/20 tests passed.');
