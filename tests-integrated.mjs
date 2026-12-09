import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bookHtml} from './dist/exports.mjs';
import {integratedPage,integratedSearchEntries} from './dist/integrated.mjs';
const d=JSON.parse(readFileSync(new URL('./dist/content.json',import.meta.url)));const m=d.integrated;
test('Instructor development preserves net time, all competencies and independent source boundaries',()=>{
 assert.equal(d.forms.length,27);assert.equal(d.units.length,8);assert.equal(d.methods.length,16);
 assert.equal(m.forms.length,20);assert.equal(m.competencies.length,8);assert.equal(m.competencies.flatMap(c=>c.criteria).length,24);
 let net=0,breaks=0;
 for(const w of m.workshops){let last=540;let a=0,b=0;for(const x of w.blocks){assert.equal(x.start,last);assert.equal(x.end-x.start,x.minutes);last=x.end;x.kind==='Mola'?b+=x.minutes:a+=x.minutes;}assert.equal(last,765);assert.equal(a,210);assert.equal(b,15);net+=a;breaks+=b;}
 assert.equal(net,2100);assert.equal(breaks,150);assert.equal(m.saha.planned_minutes,720);assert.equal(m.saha.new_course_changes_saha_timetable,false);
 for(const c of m.competencies)for(const s of m.stages)assert.equal(c.stages.includes(s.code),s.bt_competencies.includes(c.id));
 assert.equal(m.saha.human_decisions.length,11);assert(m.saha.human_decisions.every(x=>x.status==='Doğrulanamadı'));
 assert(!JSON.stringify(m).includes('trainer_notes'));assert(!JSON.stringify(m).includes('test_key'));assert(m.sources.every(s=>!s.url&&/^FFE-S\d\d$/.test(s.id)));
});
test('The full handbook and supported pages retain every new workshop, tool and criterion',()=>{
 const html=bookHtml(d);for(const w of m.workshops){for(const x of w.blocks)assert(html.includes(x.activity));assert(integratedPage(d,'atolye',w.id).includes(w.product));}
 for(const c of m.competencies)for(const criterion of c.criteria)assert(html.includes(criterion.replaceAll('&','&amp;')));
 for(const f of m.forms){assert(html.includes('id="bt-'+f.id+'"'));for(const field of f.fields)assert(html.includes(field.replaceAll('&','&amp;')));}
 for(const id of ['','yetkinlik','atolyeler','araclar','vakalar','eslestirme','takip','saha','kaynak'])assert(integratedPage(d,'butunlesik',id).includes('<h1'));
 assert.equal(integratedPage(d,'butunlesik','bilinmeyen'),null);assert.equal(integratedPage(d,'atolye','bilinmeyen'),null);
 for(const word of ['BT-A10','BT-FO-14','BT-C8','BT-V09'])assert(integratedSearchEntries(m).some(r=>(r.title+' '+r.body).includes(word)),word);
});
test('Authored text is escaped and the generic model contains no actual approvals or private answers',()=>{
 const x=structuredClone(d);x.integrated.competencies[0].title='<img src=x onerror=alert(1)>';
 const h=integratedPage(x,'butunlesik','yetkinlik');assert(!h.includes('<img src=x'));assert(h.includes('&lt;img'));
 assert(m.teacher_assessment.scale.NO.includes('sonuç bekler'));assert(m.teacher_assessment.scale['0'].startsWith('Gözlenmiş'));
 assert(m.teacher_assessment.aggregation.includes('en düşük'));assert(m.teacher_assessment.proposed_rule.includes('G2'));assert(m.teacher_assessment.legacy_rule.includes('21/30'));assert(m.teacher_assessment.saha_rule.includes('15/20'));
 assert.equal(m.version,'1.1.0');assert.equal(d.version,'1.2.0');assert.equal(m.components.skill,d.componentVersions.skill);
});
