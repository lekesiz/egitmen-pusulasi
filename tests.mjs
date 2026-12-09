import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blankPlan,normalizePlan,allocate,agenda,planTotals,planIssues,dayOffset,stageDate,examplePlan,searchContent,recommendedMethods,ratio,activeGoals,goalDurations,importProgramFile,VERSION,RESOURCE_FILES} from './dist/core.mjs';
import {STORAGE_KEY,RECOVERY_KEY,emptyWorkbook,decodeWorkbook,loadWorkbook,writeWorkbook,saveRecoveryWorkspace} from './dist/workbook.mjs';
import {bookHtml,formHtml,planHtml,promptFor} from './dist/exports.mjs';
const data=JSON.parse(readFileSync(new URL('./dist/content.json',import.meta.url)));
test('A–Z, forms and gates cover the complete reusable cycle',()=>{
 assert.deepEqual(data.stages.map(s=>s.code),'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
 assert.equal(data.forms.length,27); assert.equal(data.gates.length,8);
 const forms=new Set(data.forms.map(f=>f.id));assert.equal(forms.size,27);
 assert(forms.has('F24-A')&&forms.has('F24-B')&&!forms.has('F24'));
 const covered=new Set(data.gates.flatMap(g=>g.stages));
 assert.deepEqual([...covered].sort(),'ABCDEFGHIJKLMNOPQRSTUVWYZ'.split(''));
 for(const s of data.stages){assert.equal(s.tasks.length,4);assert.equal(s.checks.length,5);assert(s.owner&&s.inputs&&s.evidence&&s.exit_criteria&&s.human_decision);for(const id of s.forms)assert(forms.has(id),`${s.code} links ${id}`);}
 for(const g of data.gates)assert(g.human_owner&&g.exit_criteria);
});
test('Method and development content has usable tasks, evidence and valid references',()=>{
 assert.equal(data.methods.length,16);assert.equal(data.units.length,8);assert.equal(data.modalities.length,6);assert.equal(data.cases.length,10);
 const ids=new Set(data.sources.map(s=>s.id)),methods=new Set(data.methods.map(m=>m.id));
 for(const m of data.methods){assert(m.steps.length>=4&&m.preparation.length>=2&&m.evidence.length);for(const k of ['when','avoid_when','common_mistake','online_adaptation','asynchronous_adaptation','accessibility','ai_support','human_decision'])assert(m[k]?.length>20,`${m.id}/${k}`);for(const id of m.source_ids)assert(ids.has(id));}
 for(const u of data.units){assert(u.objectives.length>=3&&u.sections.length>=3&&u.practice.steps.length>=3&&u.self_check.length>=3&&u.evidence.length);u.source_ids.forEach(id=>assert(ids.has(id)));u.method_ids.forEach(id=>assert(methods.has(id)));}
 for(const s of data.sources)if(s.url)assert.equal(new URL(s.url).protocol,'https:');
});
test('New plans have no imported SAHA duration, score or presumed capacity',()=>{
 const p=blankPlan();assert.equal(p.learningMinutes,0);assert.equal(p.participants,0);assert.equal(p.goals[0].criterion,'');
 assert(!('score' in p)&&!('approval' in p));assert(!/SAHA/.test(data.forms.find(f=>f.id==='F13').title));
 assert(!/SAHA-[A-Z0-9-]+/.test(JSON.stringify(data)));
});
test('Import is bounded, whitelisted, escaped on export and carries no approvals',()=>{
 const raw={name:'<img src=x onerror=alert(1)>',participants:-3,learningMinutes:1e10,modality:'yuz-yuze',startDate:'2026-02-31',endDate:'2026-12-12',approval:'approved',secret:'ignore',goals:Array.from({length:25},()=>({task:'<script>evil()</script>',type:'arbitrary',criterion:'<b>test</b>'}))};
 const p=normalizePlan(raw);assert.equal(p.participants,0);assert.equal(p.learningMinutes,100000);assert.equal(p.goals.length,20);assert.equal(p.modality,'yuz-yuze');assert.throws(()=>normalizePlan({...raw,modality:'javascript:evil'}));assert.throws(()=>normalizePlan({...raw,risk:'unrecognized risk'}));assert.equal(p.startDate,'');assert.equal(p.endDate,'2026-12-12');assert(!('approval' in p)&&!('secret' in p));
 const html=planHtml(p,data);assert(!html.includes('<img src=x')&&!html.includes('<script>'));assert(html.includes('&lt;img'));assert(html.includes('Onay kaydı: verilmedi'));
 assert.throws(()=>normalizePlan(null));assert.throws(()=>normalizePlan([]));
});
test('Time allocation preserves integer totals at zero, odd and large durations',()=>{
 for(const n of [0,1,2,7,17,181,100000])for(const w of [[1],[1,1,1],[15,20,45,20],[0,1,0]]){const r=allocate(n,w);assert.equal(r.reduce((a,b)=>a+b,0),n);assert(r.every(x=>Number.isInteger(x)&&x>=0));}
 for(const w of [[],[0,0],[-1,2],[Infinity,1],[NaN],[1e308,1e308]])assert.throws(()=>allocate(100,w));
});
test('Agenda never counts breaks, logistics or buffer as learning',()=>{
 const p=examplePlan();p.learningMinutes=181;p.goals.push({...p.goals[0]});const a=agenda(p),t=planTotals(p);
 assert.equal(a.reduce((n,x)=>n+x.minutes,0),181);assert.equal(t.presence,221);assert.deepEqual(t,{learning:181,breaks:20,logistics:10,buffer:10,presence:221});
 assert.equal(agenda(blankPlan()).length,0);assert(planIssues(blankPlan()).some(x=>x.includes('kapasitesi')));
});
test('Trainer can adapt time shares without changing the total or grading weights',()=>{
 const p=examplePlan();p.learningMinutes=101;p.goals[0].weight=1;p.goals[1].weight=2;p.flowWeights=[0,1,3,1];
 const rows=agenda(p);assert.equal(rows.reduce((n,x)=>n+x.minutes,0),101);assert.equal(rows.filter(x=>x.goal===1).reduce((n,x)=>n+x.minutes,0),34);assert.equal(rows.filter(x=>x.goal===2).reduce((n,x)=>n+x.minutes,0),67);assert(!rows.some(x=>x.title==='Hedef ve ön bilgi'));
 p.flowWeights=[0,0,0,0];assert.deepEqual(normalizePlan(p).flowWeights,[0,0,0,0]);assert.equal(agenda(p).length,0);assert(planIssues(p).some(x=>x.includes('süre payı')));
});
test('Relative dates respect course end, leap days and invalid dates',()=>{
 assert.equal(dayOffset('2028-02-28',1),'29 Şubat 2028');assert.equal(dayOffset('2026-02-31',1),null);assert.equal(dayOffset('',1),null);
 const p={...blankPlan(),startDate:'2027-01-01',endDate:'2027-01-31'};
 assert(stageDate(p,data.stages.find(s=>s.code==='U')).includes('3 Şubat 2027'));
 assert(stageDate(p,data.stages.find(s=>s.code==='W')).includes('2 Mart 2027'));
 assert(stageDate({...p,endDate:''},data.stages.find(s=>s.code==='W')).includes('hesaplanmadı'));
 assert(stageDate({...p,endDate:'2026-12-01'},data.stages[0]).includes('düzeltilmeli'));
 assert(stageDate(p,data.stages.find(s=>s.code==='X')).includes('sürekli'));
});
test('Unknown, zero denominator, zero success and invalid ratios remain distinct',()=>{
 assert.equal(ratio('',10),'Bilgi eksik');assert.equal(ratio(0,0),'Hesaplanamaz: payda 0');assert.equal(ratio(0,10),'%0 (0/10)');assert.equal(ratio(8,10),'%80 (8/10)');assert.equal(ratio(11,10),'Pay / payda geçersiz');assert.equal(ratio(2.5,10),'Pay / payda geçersiz');
});
test('Turkish search and method recommendations resolve to reachable content',()=>{
 assert(searchContent(data,'İHTİYAÇ').length>0);assert(searchContent(data,'rubrik').some(r=>r.url==='#/form/F13'));assert.equal(searchContent(data,'x').length,0);
 for(const type of ['bilgi','uygulama','karar','iletisim'])recommendedMethods({type}).forEach(id=>assert(data.methods.some(m=>m.id===id)));
});
test('All 27 blank forms provide fields and no automatic save or approval claims',()=>{
 for(const f of data.forms){assert(f.fields.length>=5&&f.steps.length>=3&&f.check);const html=formHtml(f,undefined,data);assert(html.includes('contenteditable="true"'));assert(html.includes('otomatik kaydolmaz'));assert(!/<script\b|<iframe\b|<link\b|<img\b/i.test(html));assert(f.anonymous?html.includes('katılımcı imzası istenmez')&&!html.includes('Yetkili insan kararı / imza: ____________________'):html.includes('Yetkili insan kararı / imza: ____________________'));}
});
test('Offline handbook includes the same units, methods, forms and source identifiers',()=>{
 const html=bookHtml(data);for(const x of [...data.units,...data.methods,...data.forms])assert(html.includes(x.title.replace(/&/g,'&amp;')));for(const s of data.stages)assert(html.includes(`${s.code} · ${s.title}`));assert(!html.includes('contenteditable="true"'));assert(html.includes('PED12')&&html.includes('Türkiye’de resmî yetki oluşturmaz'));assert(!/<script\b|<iframe\b/i.test(html));
});
test('AI prompt remains a draft with explicit unknowns and human decisions',()=>{
 const text=promptFor(blankPlan());assert(text.includes('[ad belirlenmedi]'));assert(text.includes('Eksik koşulu gerçekmiş gibi doldurma'));assert(text.includes('yetkili insana aittir'));assert(!text.includes('SAHA-'));
});
test('Goal identifiers stay stable when earlier goals are blank',()=>{
 const p=blankPlan();p.learningMinutes=101;p.goals.push({...examplePlan().goals[0],weight:1});
 assert.deepEqual(activeGoals(p).map(g=>g.number),[2]);assert(agenda(p).every(row=>row.goal===2));assert(planHtml(p,data).includes('Hedef 2:'));assert(promptFor(p).includes('2. Görev:'));
});
test('Zero allocated goal time is reported instead of silently omitting a goal',()=>{
 const p=examplePlan();p.learningMinutes=1;p.goals[0].weight=100;p.goals[1].weight=1;
 assert.deepEqual(goalDurations(p).map(g=>g.minutes),[1,0]);assert(planIssues(p).some(x=>x.includes('Hedef 2')&&x.includes('ayrılamadı')));
});
test('Program import retains the existing source and creates no inherited decisions',()=>{
 const original=examplePlan(),snapshot=JSON.stringify(original);const p=importProgramFile({schemaVersion:1,plan:original,approval:'approved',checks:{A:true}});
 assert.equal(JSON.stringify(original),snapshot);assert.notEqual(p.id,original.id);assert(!('checks' in p)&&!('approval' in p));assert.equal(p.name,original.name);
 for(const bad of [{schemaVersion:2,plan:original},{schemaVersion:1},{schemaVersion:1,plan:[]},{schemaVersion:1,plan:{...original,learningMinutes:Infinity}},{schemaVersion:1,plan:{...original,participants:-1}},{schemaVersion:1,plan:{...original,startDate:'2026-02-31'}},{schemaVersion:1,plan:{...original,goals:Array(21).fill(original.goals[0])}}])assert.throws(()=>importProgramFile(bad));
});
const memoryStorage=(entries={})=>{const values=new Map(Object.entries(entries));return {values,getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,v)};};
test('Legacy workbooks migrate without losing plans or treating text as approved checks',()=>{
 const state=emptyWorkbook();state.plans.push(examplePlan());delete state.schemaVersion;state.activeId=state.plans[1].id;state.checks={[state.plans[0].id]:{A:{0:true,1:'true',2:'approved',3:false}}};state.readUnits={U01:true,U02:'true'};
 const loaded=decodeWorkbook(JSON.stringify(state));assert.equal(loaded.plans.length,2);assert.equal(loaded.activeId,state.activeId);assert.deepEqual(loaded.checks[state.plans[0].id].A,{0:true});assert.deepEqual(loaded.readUnits,{U01:true});
});
test('Unreadable stored data is never overwritten by the blank fallback',()=>{
 const original='{"plans":[broken';const storage=memoryStorage({[STORAGE_KEY]:original});const info=loadWorkbook(storage);
 assert(info.blocked);assert.equal(info.backup,original);assert(!info.notice.includes('broken')&&!info.notice.includes('Unexpected token'));assert.equal(writeWorkbook(storage,info,info.state),false);assert.equal(storage.getItem(STORAGE_KEY),original);
 info.state.plans[0].name='Kurgusal kurtarma taslağı';const separate=saveRecoveryWorkspace(storage,info,info.state);assert(!separate.blocked);assert.equal(storage.getItem(STORAGE_KEY),original);assert(storage.getItem(RECOVERY_KEY).includes('Kurgusal kurtarma taslağı'));assert.equal(loadWorkbook(storage).state.plans[0].name,'Kurgusal kurtarma taslağı');
});
test('Unsupported or ambiguous stored workbooks are preserved for recovery',()=>{
 const state=emptyWorkbook();for(const raw of [{...state,schemaVersion:9},{...state,plans:[state.plans[0],state.plans[0]]},{...state,plans:Array(31).fill(state.plans[0])},{...state,plans:[{...state.plans[0],id:'__proto__'}]}]){
  const text=JSON.stringify(raw),storage=memoryStorage({[STORAGE_KEY]:text}),info=loadWorkbook(storage);assert(info.blocked);assert(!writeWorkbook(storage,info,info.state));assert.equal(storage.getItem(STORAGE_KEY),text);
 }
});
test('Unavailable storage and quota failures do not erase the last persisted draft',()=>{
 const blocked={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};const info=loadWorkbook(blocked);assert(!info.available);assert(!writeWorkbook(blocked,info,info.state));
 const state=emptyWorkbook(),text=JSON.stringify(state),storage=memoryStorage({[STORAGE_KEY]:text});storage.setItem=()=>{throw Error('quota')};assert(!writeWorkbook(storage,loadWorkbook(storage),state));assert.equal(storage.getItem(STORAGE_KEY),text);
});
test('All handbook questions, checks, access classes and form-specific instructions are exported',()=>{
 const html=bookHtml(data),escaped=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 for(const s of data.stages){for(const check of s.checks)assert(html.includes(escaped(check)),s.code+' check');for(const q of s.questions)assert(html.includes(escaped(q)),s.code+' question');}
 assert.equal(new Set(data.forms.map(f=>JSON.stringify(f.steps))).size,27);
 for(const f of data.forms)for(const step of f.steps)assert(html.includes(escaped(step)),f.id);
 assert(html.includes('Dört değerlendirme sorusunu ayırın')&&html.includes('Eğitmenler arası hizalama'));
});
test('Offline handbook navigation and source anchors all resolve uniquely',()=>{
 const html=bookHtml(data);const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);const hrefs=[...html.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const id of hrefs)assert(ids.includes(id),id);
});
test('Search includes education formats and the full form guidance',()=>{
 assert(searchContent(data,'eşzamanlı hibrit').some(r=>r.url==='#/bicim/hibrit'));assert(searchContent(data,'katılımcı imzası').some(r=>['#/form/F14','#/form/F15'].includes(r.url)));
});
test('Source dates and generic/SAHA profiles remain explicitly distinct',()=>{
 const cdc=data.sources.find(s=>s.id==='PED01'),eef=data.sources.find(s=>s.id==='PED13');assert.equal(cdc.publication_date,'2024-05-15');assert.equal(cdc.last_updated,'2026-10-01');assert.equal(eef.publication_date,'2021-07');assert.equal(eef.uploaded_on,'2021-08-16');
 assert.equal(data.version,VERSION);assert.equal(data.componentVersions.skill,'1.5.0');assert(RESOURCE_FILES.book.includes(VERSION));assert.equal(data.forms.find(f=>f.id==='F07').sensitivity,'Kişiye bağlı kayıt');
});


test('Published download files are the current canonical exports, not stale generated copies',()=>{
 assert.equal(readFileSync(new URL('./dist/downloads/'+RESOURCE_FILES.book,import.meta.url),'utf8'),bookHtml(data));
 assert.equal(readFileSync(new URL('./dist/downloads/'+RESOURCE_FILES.sample,import.meta.url),'utf8').replace(/Program kimliği:<\/strong> [^<]+/,'Program kimliği:</strong> FIXTURE'),planHtml(examplePlan(),data).replace(/Program kimliği:<\/strong> [^<]+/,'Program kimliği:</strong> FIXTURE'));
});
