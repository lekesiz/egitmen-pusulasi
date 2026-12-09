export const VERSION='1.2.0';
export const RESOURCE_FILES={book:'Egitmen_Pusulasi_El_Kitabi_1.2.0.html',forms:'27_Genel_Form_Sablonlari_1.2.0.zip',sample:'Ornek_Egitim_Uygulama_Plani_1.2.0.html'};
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const normalizeText=v=>String(v??'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function blankPlan(){return {schemaVersion:1,id:globalThis.crypto?.randomUUID?.()||`p-${Date.now()}`,name:'',audience:'',country:'Türkiye',modality:'yuz-yuze',level:'Karışık / henüz doğrulanmadı',age:'Yetişkin',participants:0,ownerRole:'Eğitmen / program sorumlusu',startDate:'',endDate:'',learningMinutes:0,breakMinutes:0,logisticsMinutes:0,bufferMinutes:0,flowWeights:[15,20,45,20],risk:'Standart öğrenme ortamı',goals:[{task:'',condition:'',criterion:'',evidence:'',type:'uygulama'}]};}
const text=(v,max=2000)=>typeof v==='string'?v.slice(0,max):'';
const int=(v,max=100000)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
export function normalizePlan(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Geçerli program dosyası değil.');
 const p=blankPlan();
 for(const k of ['name','audience','country','modality','level','age','ownerRole','startDate','endDate','risk'])p[k]=text(raw[k],k==='audience'?2000:500)||p[k];
 p.id=text(raw.id,100)||p.id;
 const choices={country:['Türkiye','Fransa','Diğer / ayrıca doğrulanacak'],modality:['yuz-yuze','canli-online','asenkron','karma','hibrit','is-basi'],level:['Karışık / henüz doğrulanmadı','Başlangıç','Orta','İleri'],age:['Yetişkin','Reşit olmayanlar'],risk:['Standart öğrenme ortamı','Kişisel / gizli veri kullanılan alan','Fiziksel / mesleki güvenlik riski','Resmî yeterlilik veya düzenlenmiş alan']};
 for(const [key,allowed] of Object.entries(choices))if(!allowed.includes(p[key]))throw Error(`Desteklenmeyen program alanı: ${key}. Dosyayı kaynağında kontrol edin.`);
 if(p.startDate&&!validDate(p.startDate))p.startDate='';
 if(p.endDate&&!validDate(p.endDate))p.endDate='';
 for(const k of ['participants','learningMinutes','breakMinutes','logisticsMinutes','bufferMinutes'])p[k]=int(raw[k],k==='participants'?10000:100000);
 p.flowWeights=Array.isArray(raw.flowWeights)&&raw.flowWeights.length===4?raw.flowWeights.map(v=>int(v,1000)):p.flowWeights;
 p.goals=Array.isArray(raw.goals)?raw.goals.slice(0,20).filter(g=>g&&typeof g==='object').map(g=>({task:text(g.task),condition:text(g.condition),criterion:text(g.criterion),evidence:text(g.evidence),weight:Math.max(1,int(g.weight,100)||1),type:['bilgi','uygulama','karar','iletisim'].includes(g.type)?g.type:'uygulama'})):p.goals;
 if(!p.goals.length)p.goals=blankPlan().goals;
 return p;
}
export function allocate(total,weights){
 const n=int(total);if(!Array.isArray(weights)||!weights.length||weights.some(x=>!Number.isFinite(x)||x<0)||weights.every(x=>x===0))throw Error('Süre ağırlıkları geçersiz.');
 const sum=weights.reduce((a,b)=>a+b,0);if(!Number.isFinite(sum)||sum<=0)throw Error('Süre ağırlıkları hesaplanamıyor.');const values=weights.map(w=>Math.floor(n*w/sum));
 const order=weights.map((w,i)=>({i,rest:n*w/sum-values[i]})).sort((a,b)=>b.rest-a.rest||a.i-b.i);
 for(let left=n-values.reduce((a,b)=>a+b,0),i=0;i<left;i++)values[order[i%order.length].i]++;
 return values;
}
export function planTotals(p){const learning=int(p.learningMinutes),breaks=int(p.breakMinutes),logistics=int(p.logisticsMinutes),buffer=int(p.bufferMinutes);return {learning,breaks,logistics,buffer,presence:learning+breaks+logistics+buffer};}
export function activeGoals(p){return p.goals.map((g,index)=>({...g,number:index+1})).filter(g=>g.task.trim());}
export function goalDurations(p){const goals=activeGoals(p);if(!goals.length)return [];const chunks=allocate(p.learningMinutes,goals.map(g=>Math.max(1,Number(g.weight)||1)));return goals.map((g,i)=>({...g,minutes:chunks[i]}));}
export function agenda(p){
 const goals=goalDurations(p);const weights=p.flowWeights||[15,20,45,20];if(!goals.length||!p.learningMinutes||weights.every(v=>v===0))return [];
 return goals.flatMap((g,i)=>{const minutes=allocate(g.minutes,weights);return ['Hedef ve ön bilgi','Açıklamalı örnek / model','Bireysel uygulama / deneme','Kanıt, geri bildirim ve yeniden deneme'].map((title,j)=>({goal:g.number,task:g.task,title,minutes:minutes[j],kind:['Açıklama','Modelleme','Uygulama','Kontrol'][j]})).filter(x=>x.minutes>0);});
}
export function planIssues(p){
 const issues=[];if(!p.name.trim())issues.push('Program adı ve kimliği netleştirilmeli.');if(!p.audience.trim())issues.push('Hedef kitle ve iş/öğrenme ihtiyacı açıklanmalı.');
 if(!p.learningMinutes)issues.push('Planlı öğrenme süresi girilmeli; mola, lojistik ve tampon ayrı tutulmalı.');if(!p.participants)issues.push('Katılımcı kapasitesi belirlenmeli.');
 if(p.startDate&&p.endDate&&p.endDate<p.startDate)issues.push('Bitiş tarihi başlangıçtan önce olamaz; takip tarihleri hesaplanmadı.');
 if(p.flowWeights?.every(v=>v===0))issues.push('Öğretim adımlarının en az birine süre payı ayırın.');
 if(p.flowWeights&&(p.flowWeights[2]===0||p.flowWeights[3]===0))issues.push('Uygulama veya kanıt adımında süre payı sıfır: bireysel kanıtın nerede üretileceğini ve inceleneceğini yeniden kontrol edin.');
 const active=activeGoals(p);if(!active.length)issues.push('En az bir gözlenebilir öğrenme görevi yazılmalı.');
 active.forEach((g,i)=>{if(!g.condition.trim())issues.push(`Hedef ${g.number}: görev koşulu/kaynağı belirlenmeli.`);if(!g.evidence.trim())issues.push(`Hedef ${g.number}: bireysel kanıt tanımlanmalı.`);if(!g.criterion.trim())issues.push(`Hedef ${g.number}: kabul ölçütü yetkili insanca belirlenmeli.`);});
 const zeroTime=goalDurations(p).filter(g=>g.minutes===0);if(p.learningMinutes&&zeroTime.length)issues.push(`Hedef ${zeroTime.map(g=>g.number).join(', ')} için öğrenme süresi ayrılamadı; süreyi veya payları yeniden düzenleyin.`);
 if(p.learningMinutes&&active.length&&p.learningMinutes/active.length<20)issues.push('Hedef başına süre dar: kapsamı, uygulama ve geri bildirim kapasitesini pilotta sınayın. Bu bir otomatik uygunluk sınırı değildir.');
 if(p.age==='Reşit olmayanlar')issues.push('Çocukların katılımı için yaşa uygun tasarım, yetkili izin ve koruma/bildirim düzeni ayrıca doğrulanmalı.');
 if(p.risk!=='Standart öğrenme ortamı')issues.push('Alan/veri/güvenlik riskleri yetkili uzmanla incelenmeli; kritik açıklar tamamlanmadan başlatma kararı verilmemeli.');
 issues.push('İzin/belge yetkisi, anahtar/rubrik, erişilebilirlik, veri ve başlatma için gerçek insan onayı bu sitede verilmiş sayılmaz.');return issues;
}
export function recommendedMethods(goal){return ({bilgi:['M01','M13','M05'],uygulama:['M02','M03','M10'],karar:['M06','M09','M12'],iletisim:['M08','M04','M12']}[goal.type])||['M02','M03'];}
export function validDate(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return false;const d=new Date(`${date}T12:00:00Z`);return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===date;}
export function dayOffset(date,days){if(!validDate(date)||!Number.isFinite(Number(days)))return null;const d=new Date(`${date}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+Number(days));return new Intl.DateTimeFormat('tr-TR',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(d);}
export function examplePlan(kind='iletisim'){
 const p=blankPlan();const common={name:'Örnek — Etkili İletişim Atölyesi',audience:'Yeni ekip liderleri; zor görüşmelerde dinleme ve ortak anlayışı kontrol etme ihtiyacı. Kurgusal program örneğidir.',learningMinutes:180,breakMinutes:20,logisticsMinutes:10,bufferMinutes:10,participants:12,goals:[{task:'Zorlu bir görüşmede karşı tarafın ihtiyacını kendi sözleriyle özetler.',condition:'Kurgusal rol kartı, çift çalışması ve gözlem formuyla.',criterion:'Dinleme, doğru yeniden ifade ve teyit sorusu ölçütlerini program sorumlusu önceden onaylar; bu örnekte geçme eşiği verilmemiştir.',evidence:'Her kişinin kısa rol oyunu ve ölçüte dayalı gözlem notu.',type:'iletisim'},{task:'Bir sonraki adımı sorumlu ve teyit yoluyla açıklaştırır.',condition:'Aynı senaryonun ikinci denemesinde.',criterion:'Adım, sorumlu rol ve ortak teyit görülebilir olmalı; nihai karar insana aittir.',evidence:'Bireysel görüşme özeti ve ikinci deneme gözlemi.',type:'karar'}]};
 if(kind==='tablo'){common.name='Örnek — Tabloyla Rapor Hazırlama';common.audience='Temel tablo kullanabilen ofis çalışanları; kurgusal veriyle tutarlı rapor hazırlama ihtiyacı.';common.goals=[{task:'Kurgusal tabloda yinelenen veya eksik satırları belirler ve bulgusunu kaynağa bağlar.',condition:'Önceden hazırlanmış güvenli veri kümesi ve onaylı tablo aracıyla.',criterion:'Saptama ve gerekçenin yeterlik düzeyi pilotta/rubrikte belirlenir; hazır geçme puanı yoktur.',evidence:'İlk rapor, kontrol kaydı ve gerekçeli son rapor.',type:'uygulama'}];}
 if(kind==='dil'){common.name='Örnek — İş Görüşmesinde Yabancı Dil';common.audience='Benzer başlangıç dil düzeyindeki yetişkinler; kısa iş görüşmesinde anlaşılma ve teyit ihtiyacı.';common.goals=[{task:'Kurgusal bir görüşmede görevini açıklar, anlamadığı bilgiyi sorar ve teyit eder.',condition:'Yaşa/düzeye uygun rol kartı, metin ve ses alternatifiyle.',criterion:'Anlaşılabilirlik, soru ve teyit davranışını tanımlayan programa özgü rubrik gerekir.',evidence:'Bireysel rol oyunu gözlemi ve kısa öz değerlendirme.',type:'iletisim'}];}
 return {...p,...common};
}
export function searchContent(data,query){
 const q=normalizeText(query).trim();if(q.length<2)return [];
 const entries=[...data.stages.map(x=>({kind:'Etap',title:`${x.code} · ${x.title}`,body:[x.explanation,...x.tasks,x.evidence,...x.questions,...x.checks,x.inputs,x.owner,x.exit_criteria,x.ai_support,x.human_decision,x.mistake].join(' '),url:`#/surec/${x.code}`})),...data.methods.map(x=>({kind:'Yöntem',title:x.title,body:[x.summary,x.when,...x.steps,...x.preparation,...x.evidence,x.accessibility,x.online_adaptation,x.asynchronous_adaptation,x.common_mistake].join(' '),url:`#/yontem/${x.id}`})),...data.units.map(x=>({kind:'Eğitmen gelişimi',title:x.title,body:[x.intro,...x.sections.map(s=>s.body),x.practice.task,...x.practice.steps,...x.self_check,...x.evidence].join(' '),url:`#/gelisim/${x.id}`})),...data.forms.map(x=>({kind:'Form',title:`${x.id} · ${x.title}`,body:[x.use,...x.fields,...x.steps,x.check].join(' '),url:`#/form/${x.id}`})),...data.cases.map(x=>({kind:'Durum rehberi',title:x.title,body:[x.description,...x.steps,x.warning].join(' '),url:`#/durum/${x.id}`})),...data.modalities.map(x=>({kind:'Eğitim biçimi',title:x.title,body:[x.summary,...x.before,...x.during,...x.after,x.evidence].join(' '),url:`#/bicim/${x.id}`})),...data.gates.map(x=>({kind:'İnsan inceleme kapısı',title:x.id+' · '+x.title,body:x.exit_criteria+' '+x.human_owner,url:'#/kalite'}))];
 const terms=q.split(/\s+/);return entries.map(x=>({...x,rank:normalizeText(x.title).includes(q)?2:1})).filter(x=>terms.every(t=>normalizeText(x.title+' '+x.body).includes(t))).sort((a,b)=>b.rank-a.rank||a.title.localeCompare(b.title,'tr')).slice(0,30);
}

export function ratio(n,d){if(n==null||d==null||(typeof n==='string'&&!n.trim())||(typeof d==='string'&&!d.trim()))return 'Bilgi eksik';if(!['string','number'].includes(typeof n)||!['string','number'].includes(typeof d))return 'Pay / payda geçersiz';n=Number(n);d=Number(d);if(!Number.isFinite(n)||!Number.isFinite(d)||n<0||d<0||n>d||!Number.isInteger(n)||!Number.isInteger(d))return 'Pay / payda geçersiz';if(d===0)return 'Hesaplanamaz: payda 0';return `%${(n/d*100).toLocaleString('tr-TR',{maximumFractionDigits:1})} (${n}/${d})`;}

export function stageDate(p,s){
 if(s.code==='X')return 'A–Z boyunca sürekli; tek bir tarihe bağlı değildir.';
 if(p.startDate&&p.endDate&&p.endDate<p.startDate)return 'Başlangıç ve bitiş tarihleri düzeltilmeli.';
 if(s.code<'P')return dayOffset(p.startDate,s.proposed_day_offset)||'Başlangıç tarihi girilmedi.';
 if(['P','Q'].includes(s.code))return p.startDate?`${dayOffset(p.startDate,0)}${p.endDate?' – '+dayOffset(p.endDate,0):' ve eğitim boyunca; bitiş tarihi girilmedi.'}`:'Başlangıç tarihi girilmedi.';
 if(!validDate(p.endDate))return 'Bitiş tarihi girilmedi; eğitim sonrası tarih hesaplanmadı.';
 if(s.code==='W')return [7,30,60,90].map(n=>`Bitiş +${n} gün: ${dayOffset(p.endDate,n)}`).join(' · ')+' (uyarlanabilir takip önerileri)';
 const date=dayOffset(p.endDate,s.proposed_day_offset);
 return ['R','S','T'].includes(s.code)?`Eğitim sırasında; kayıt kontrolü: ${date}`:`Bitiş sonrası öneri: ${date}`;
}

export function importProgramFile(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schemaVersion!==1)throw Error('Program dosyası sürümü desteklenmiyor.');
 const value=raw.plan??raw;
 if(!value||typeof value!=='object'||Array.isArray(value)||!Object.hasOwn(value,'name')||!Array.isArray(value.goals))throw Error('Bu dosya bir program taslağı içermiyor. Program alanını ve hedef listesini kontrol edin.');
 for(const key of ['startDate','endDate'])if(value[key]&&!validDate(value[key]))throw Error('Dosyadaki tarih geçersiz: '+key);
 const limits={participants:10000,learningMinutes:100000,breakMinutes:100000,logisticsMinutes:100000,bufferMinutes:100000};
 for(const [key,max] of Object.entries(limits))if(value[key]!==undefined&&(!Number.isFinite(value[key])||!Number.isInteger(value[key])||value[key]<0||value[key]>max))throw Error('Dosyadaki sayı sınır dışında veya geçersiz: '+key);
 if(value.goals.length>20)throw Error('Dosyada en fazla 20 hedef olabilir; hedefler sessizce silinmedi.');
 const enums=['bilgi','uygulama','karar','iletisim'];
 for(const g of value.goals){if(!g||typeof g!=='object'||Array.isArray(g))throw Error('Hedef kaydı geçersiz.');if(g.type!==undefined&&!enums.includes(g.type))throw Error('Hedef davranışı türü desteklenmiyor.');for(const key of ['task','condition','criterion','evidence'])if(g[key]!==undefined&&(typeof g[key]!=='string'||g[key].length>2000))throw Error('Hedef metni geçersiz veya 2000 karakterden uzun.');if(g.weight!==undefined&&(!Number.isInteger(g.weight)||g.weight<1||g.weight>100))throw Error('Hedef süre payı 1–100 arasında tam sayı olmalı.');}
 if(value.flowWeights!==undefined&&(!Array.isArray(value.flowWeights)||value.flowWeights.length!==4||value.flowWeights.some(v=>!Number.isInteger(v)||v<0||v>1000)))throw Error('Dört öğretim adımının payları 0–1000 arasında tam sayı olmalı.');
 const p=normalizePlan(value);p.id=blankPlan().id;return p;
}
