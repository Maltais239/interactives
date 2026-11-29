import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import {webcrypto} from 'node:crypto';
import * as model from '../model.js';import * as seed from '../seed.js';
const {initial}=seed;
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import .*\n/gm,'');
function environment(storage=new Map()){
 const handlers={},nodes={};
 for(const name of ['#app','#editor','#brief','#restore','#toast'])nodes[name]={innerHTML:'',open:false,scrollTop:0,classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelector(){return null;},showModal(){this.open=true;},close(){this.open=false;}};
 const sandbox={...model,...seed,dateToday:model.today,initial,console,Intl,Date,URL,URLSearchParams,Blob,structuredClone,crypto:webcrypto,setTimeout:()=>0,clearTimeout(){},requestAnimationFrame(){},location:{hash:''},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},window:{addEventListener(){},lucide:{createIcons(){}}},document:{readyState:'loading',querySelector:q=>nodes[q]??null,addEventListener:(name,fn)=>(handlers[name]??=[]).push(fn)},FormData:class{constructor(form){this.values=form.values;}[Symbol.iterator](){return Object.entries(this.values)[Symbol.iterator]();}}};
 vm.createContext(sandbox);vm.runInContext(source,sandbox);return {sandbox,handlers,nodes,storage,run:code=>vm.runInContext(code,sandbox)};
}
test('all screens render without a browser or map service',()=>{const env=environment();for(const view of ['today','ahead','territory','accounts','visits','planner','conferences','opportunities','resources']){env.run(`u.view=${JSON.stringify(view)};render()`);assert.ok(env.nodes['#app'].innerHTML.includes('WESTWARD'));assert.ok(env.nodes['#app'].innerHTML.includes('DEMO WORKSPACE'));assert.ok(!env.nodes['#app'].innerHTML.includes('undefined'));}});
test('logging a contact saves its next step, closes the linked task and survives reload',()=>{const env=environment();env.run('form("contact","","greater-victoria","a1")');const values={accountId:'greater-victoria',person:'Curriculum team',role:'Curriculum',channel:'Call',date:'2026-11-26',notes:'Agreed on a useful workflow.',outcome:'Baseline agreed',nextTitle:'Review the baseline together',nextDate:'2026-12-03',nextChannel:'Online meeting',completeTask:'on'};const event={preventDefault(){},target:{id:'entry-form',dataset:{kind:'contact'},values}};env.handlers.submit[0](event);const saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.contacts.at(-1).notes,values.notes);assert.equal(saved.contacts.at(-1).isDemo,false);assert.equal(saved.actions.at(-1).title,values.nextTitle);assert.equal(saved.actions.find(a=>a.id==='a1').done,true);const reloaded=environment(env.storage);assert.equal(reloaded.run('d.contacts.at(-1).outcome'),'Baseline agreed');assert.equal(reloaded.run('d.actions.at(-1).channel'),'Online meeting');});
test('customer notes render as text rather than executable markup',()=>{const env=environment();env.run('d.accounts[0].name="<img src=x onerror=alert(1)>";u.view="accounts";render()');const html=env.nodes['#app'].innerHTML;assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));});
test('a stale tab does not overwrite a newer workspace',()=>{const env=environment();env.storage.set(model.KEY,'newer workspace from another tab');env.run('commit(n=>n.accounts[0].notes="my unsaved edit")');assert.equal(env.storage.get(model.KEY),'newer workspace from another tab');assert.equal(env.run('storageOK'),false);});
test('opening an existing workspace automatically persists the expanded directory and keeps private work',()=>{const old=initial('2026-11-26'),ids=new Set(JSON.parse(fs.readFileSync(new URL('../data/directory-overrides.json',import.meta.url),'utf8')).map(a=>a.id));old.accounts=old.accounts.filter(a=>ids.has(a.id));for(const a of old.accounts)for(const key of ['catalogueId','boundaryIds','provinces','officialName','hasBoundary','locationBasis'])delete a[key];delete old.directoryVersion;delete old.directoryExclusions;old.mode='live';old.accounts[0].notes='My existing district notes';const storage=new Map([[model.KEY,JSON.stringify(old)]]),env=environment(storage),saved=JSON.parse(storage.get(model.KEY));assert.equal(env.run('d.accounts.length'),185);assert.equal(saved.accounts.length,185);assert.equal(saved.mode,'live');assert.equal(saved.accounts[0].notes,old.accounts[0].notes);assert.deepEqual(saved.contacts,old.contacts);assert.deepEqual(saved.actions,old.actions);const again=environment(storage);assert.equal(again.run('directoryUpgradeCount'),0);});
test('existing reference pins upgrade to office locations once while custom coordinates stay saved',()=>{
 const old=initial('2026-11-26');for(const a of old.accounts){Object.assign(a,a.referenceLocation);for(const k of ['office','officeOrigin','locationOrigin','directoryLocation'])delete a[k];}old.directoryVersion='2026-11-26-directory-v1';old.accounts[0].notes='My own district notes';old.accounts[1].lat+=.01;
 const storage=new Map([[model.KEY,JSON.stringify(old)]]);environment(storage);const saved=JSON.parse(storage.get(model.KEY));assert.equal(saved.accounts[0].lat,initial().accounts[0].lat);assert.equal(saved.accounts[0].notes,old.accounts[0].notes);assert.equal(saved.accounts[1].lat,old.accounts[1].lat);assert.ok(saved.accounts[1].office.address);const once=storage.get(model.KEY);environment(storage);assert.equal(storage.get(model.KEY),once);
});
test('editing district notes preserves office evidence and manual location edits survive reload',()=>{
 const env=environment();
 const submit=(change)=>{
  env.run('form("account","greater-victoria")');
  const values=env.run('(()=>{const a=d.accounts[0],v={...a,officeAddress:a.office.address,officeCity:a.office.city,officeProvince:a.office.province,officePostalCode:a.office.postalCode};return Object.fromEntries(u.form.fields.filter(f=>f.type!=="section").map(f=>[f.key,f.type==="checkbox"?(v[f.key]?"on":""):String(v[f.key]??f.value??"")]))})()');
  Object.assign(values,change);env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind:'account'},values}});return JSON.parse(env.storage.get(model.KEY)).accounts[0];
 };
 const a=submit({notes:'My visit notes'});assert.equal(a.officeOrigin,'directory');assert.equal(a.notes,'My visit notes');assert.equal(a.locationEdited,undefined);
 const b=submit({lat:String(a.lat+.01)});assert.equal(b.locationEdited,true);const reloaded=environment(env.storage);assert.equal(reloaded.run('d.accounts[0].lat'),b.lat);
 const c=submit({officeAddress:'My corrected central-office address'});assert.equal(c.officeOrigin,'user');assert.equal(c.office.address,'My corrected central-office address');environment(env.storage);assert.equal(JSON.parse(env.storage.get(model.KEY)).accounts[0].office.address,c.office.address);
});

test('district people can be edited in place without affecting another district',()=>{
 const env=environment(),account='greater-victoria';
 const submit=values=>env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind:'stakeholder'},values}});
 env.run(`form('stakeholder','','${account}')`);submit({name:'Test Contact',role:'Learning lead',email:'contact@example.com',phone:'555-0100',notes:'Met at a workshop.'});
 const first=JSON.parse(env.storage.get(model.KEY)).accounts[0].stakeholders[0];
 env.run(`form('stakeholder',${JSON.stringify(first.id)},'${account}')`);submit({name:'Test Contact',role:'Curriculum director',email:'new@example.com',phone:'555-0101',notes:'Introduced by another district.'});
 const saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.accounts[0].stakeholders.length,1);assert.equal(saved.accounts[0].stakeholders[0].id,first.id);assert.equal(saved.accounts[0].stakeholders[0].role,'Curriculum director');assert.equal(saved.accounts[1].stakeholders.length,0);
 const reloaded=environment(env.storage);assert.equal(reloaded.run('d.accounts[0].stakeholders[0].email'),'new@example.com');reloaded.run(`u.brief='${account}';renderBrief()`);assert.match(reloaded.nodes['#brief'].innerHTML,/People &amp; contacts|People & contacts/);assert.match(reloaded.nodes['#brief'].innerHTML,/mailto:new%40example.com/);
});
test('a district lead saves a linked follow-up, survives reload and can be removed without losing the task',()=>{
 const env=environment(),account='surrey';
 const submit=(kind,values)=>env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind},values}});
 const click=(action,id)=>env.handlers.click[0]({target:{closest:()=>({dataset:{do:action,id}})}});
 env.run(`form('lead','','${account}')`);submit('lead',{title:'Accessibility discussion',status:'New',contactName:'Test Contact',source:'Introduction from a peer district',notes:'Explore an assistive technology workshop.'});
 let saved=JSON.parse(env.storage.get(model.KEY)),lead=saved.leads[0];assert.equal(lead.accountId,account);assert.equal(lead.isDemo,false);
 click('lead-followup',lead.id);assert.equal(env.run('u.form.context'),account);assert.equal(env.run('u.form.leadId'),lead.id);
 submit('action',{accountId:account,title:'Arrange a discovery call',due:'2026-12-08',channel:'Call',priority:'Normal',owner:'Darren',notes:'Discuss district priorities.'});
 saved=JSON.parse(env.storage.get(model.KEY));const task=saved.actions.find(a=>a.leadId===lead.id);assert.equal(task.accountId,account);assert.equal(task.due,'2026-12-08');
 click('lead-followup',lead.id);assert.equal(env.run('u.form.id'),task.id);
 const reloaded=environment(env.storage);reloaded.run(`u.brief='${account}';renderBrief()`);assert.match(reloaded.nodes['#brief'].innerHTML,/Accessibility discussion/);assert.match(reloaded.nodes['#brief'].innerHTML,/Arrange a discovery call/);assert.equal(reloaded.run('d.accounts.find(a=>a.id==="greater-victoria").stakeholders.length'),0);
 click('delete-lead',lead.id);submit('confirm',{});saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.leads.length,0);assert.ok(saved.actions.find(a=>a.id===task.id));assert.equal(saved.actions.find(a=>a.id===task.id).leadId,undefined);assert.doesNotThrow(()=>model.validate(saved));
});
test('district relationship notes are escaped in the brief',()=>{
 const env=environment();env.run('d.accounts[0].stakeholders.push({id:"p",name:"<img src=x onerror=alert(1)>",role:"IT",email:"",phone:"",notes:"<script>bad</script>"});d.leads.push({id:"l",accountId:d.accounts[0].id,title:"<svg onload=alert(1)>",status:"New",source:"<b>referral</b>",contactName:"",notes:"<script>bad</script>"});u.brief=d.accounts[0].id;renderBrief()');const html=env.nodes['#brief'].innerHTML;assert.ok(html.includes('&lt;script&gt;bad'));assert.ok(!html.includes('<script>bad'));assert.ok(!html.includes('<img src=x'));assert.ok(!html.includes('<svg onload'));
});

test('product-specific licence dates and evergreening details save without replacing district notes',()=>{
 const env=environment(),account='greater-victoria';const submit=(kind,values)=>env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind},values}});
 env.run('d.accounts[0].notes="Keep my relationship notes";d.accounts[0].renewal="2027-06-30"');
 for(const [vendor,product,expiryDate] of [['Google','Education Plus','2027-08-31'],['Microsoft','Microsoft A3','2027-04-30']]){env.run(`form('licence','','${account}')`);submit('licence',{vendor,product,expiryDate,noticeDate:'2027-03-01',reseller:'Example reseller',notes:'Confirm seats.'});}
 env.run(`form('refresh','','${account}')`);submit('refresh',{studentRefreshCycle:'5 years, rolling by school',teacherRefreshCycle:'6 years',nextStudentRefresh:'2027-07',nextTeacherRefresh:'2028-08',refreshNotes:'Teacher desktop refresh in phases.'});
 const reloaded=environment(env.storage),saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.licences.length,2);assert.equal(saved.licences[0].expiryDate,'2027-08-31');assert.equal(saved.licences[1].expiryDate,'2027-04-30');assert.equal(saved.accounts[0].notes,'Keep my relationship notes');assert.equal(saved.accounts[0].renewal,'2027-06-30');assert.equal(saved.accounts[0].studentRefreshCycle,'5 years, rolling by school');assert.equal(saved.accounts[0].nextTeacherRefresh,'2028-08');reloaded.run(`u.brief='${account}';renderBrief()`);assert.match(reloaded.nodes['#brief'].innerHTML,/Microsoft A3/);assert.match(reloaded.nodes['#brief'].innerHTML,/Education Plus/);assert.match(reloaded.nodes['#brief'].innerHTML,/August 2028/);
});
test('a month-only conference has its own record and follow-ups across regions without becoming a district',()=>{
 const env=environment();const submit=(kind,values)=>env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind},values}});const click=(action,id)=>env.handlers.click[0]({target:{closest:()=>({dataset:{do:action,id}})}});
 env.run('form("conference")');submit('conference',{name:'Test Ontario event',month:'2027-04',region:'ON',city:'Location to confirm',status:'Considering',sponsorshipStatus:'To explore',sponsorDeadline:'2027-02-15',cost:'2500',currency:'CAD',contactName:'Event organiser',contactEmail:'organiser@example.com',notes:'Explore sponsorship package.'});
 let saved=JSON.parse(env.storage.get(model.KEY));const c=saved.conferences[0];assert.equal(saved.accounts.length,185);assert.equal(c.month,'2027-04');assert.equal(c.startDate,'');assert.equal(env.run('u.conferenceBrief'),c.id);
 click('conference-followup',c.id);submit('action',{accountId:'event:'+c.id,title:'Request sponsorship details',due:'2027-01-15',channel:'Email',priority:'Normal',owner:'Darren',notes:'Ask about audience and packages.'});saved=JSON.parse(env.storage.get(model.KEY));const task=saved.actions.find(a=>a.conferenceId===c.id);assert.equal(task.accountId,undefined);assert.equal(task.title,'Request sponsorship details');
 const reloaded=environment(env.storage);reloaded.run('u.view="visits";u.province="all";render()');assert.match(reloaded.nodes['#app'].innerHTML,/Test Ontario event/);assert.match(reloaded.nodes['#app'].innerHTML,/Request sponsorship details/);assert.ok(!reloaded.nodes['#app'].innerHTML.includes('undefined'));reloaded.run('u.view="conferences";u.query="";render()');assert.match(reloaded.nodes['#app'].innerHTML,/April 2027 · dates to confirm/);assert.match(reloaded.nodes['#app'].innerHTML,/Sponsorship: To explore/);
 click('delete-conference',c.id);submit('confirm',{});saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.conferences.length,0);assert.ok(!saved.actions.some(a=>a.conferenceId===c.id));assert.equal(saved.accounts.length,185);assert.equal(saved.actions.length,10);
});

test('a colleague can configure an eastern territory without deleting the western directory or notes',()=>{
 const env=environment();env.run('d.accounts[0].notes="Existing private note";form("profile")');
 env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind:'profile'},values:{name:'Casey Example',territory:'Eastern Canada',homePreset:'toronto',timeZone:'America/Toronto',region_ON:'on'}}});
 let saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.profile.name,'Casey Example');assert.deepEqual(saved.profile.regions,['ON']);assert.equal(saved.profile.home.label,'Toronto, Ontario');assert.equal(saved.accounts.length,185);assert.equal(saved.accounts[0].notes,'Existing private note');assert.equal(env.run('filtered().length'),0);assert.ok(env.nodes['#app'].innerHTML.includes('Eastern Canada'));assert.ok(!env.nodes['#app'].innerHTML.includes('undefined'));
 env.run('form("account")');env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind:'account'},values:{name:'Example Ontario district',province:'ON',type:'Public',city:'Toronto',cadence:'60',lat:'43.6532',lng:'-79.3832',notes:'A new account'}}});
 assert.equal(env.run('filtered().length'),1);saved=JSON.parse(env.storage.get(model.KEY));const reloaded=environment(env.storage);assert.equal(reloaded.run('d.profile.name'),'Casey Example');assert.equal(reloaded.run('filtered()[0].name'),'Example Ontario district');assert.equal(saved.accounts.length,186);assert.ok(new URL(model.routeURL(saved.trips[0],saved)).searchParams.get('origin').includes('Toronto'));
});
test('buying roles and optional licence figures retain unknowns, explicit zeros and checked dates',()=>{
 const env=environment(),account='greater-victoria';const submit=(kind,values)=>env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind},values}});
 env.run(`form('buying','','${account}')`);submit('buying',{champion:'Curriculum contact',decisionMaker:'Superintendent',budgetOwner:'Finance director',purchasingPartner:'Example reseller',budgetDecisionDate:'2027-02-15',procurementNotes:'Annual budget review.'});
 env.run(`form('licence','','${account}')`);submit('licence',{vendor:'Google',product:'Test product',expiryDate:'2027-08-31',purchasedSeats:'100',activeUsers:'0',annualCost:'0',currency:'CAD',checkedDate:'2026-11-29',notes:'Reported this week.'});
 const reloaded=environment(env.storage);reloaded.run(`u.brief='${account}';renderBrief()`);const html=reloaded.nodes['#brief'].innerHTML;assert.match(html,/Superintendent/);assert.match(html,/Finance director/);assert.match(html,/Seats purchased/);assert.match(html,/\$0\.00 CAD/);assert.equal(reloaded.run('d.licences[0].activeUsers'),'0');assert.equal(reloaded.run('d.accounts[0].budgetDecisionDate'),'2027-02-15');
});
test('visit confirmation, time, travel buffer and calendar link save with the existing action',()=>{
 const env=environment();env.run('form("action","a2")');env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind:'action'},values:{accountId:'prairie-spirit',title:'Curriculum meeting',due:'2026-12-10',channel:'Visit',priority:'Normal',owner:'Darren',meetingStatus:'Confirmed',meetingTime:'10:00',meetingEnd:'11:00',meetingZone:'America/Regina',travelBuffer:'30',calendarUrl:'https://calendar.google.com/calendar/event?eid=test',notes:'Meet the curriculum team.'}}});
 const reloaded=environment(env.storage);reloaded.run('u.view="visits";render()');assert.match(reloaded.nodes['#app'].innerHTML,/Confirmed/);assert.match(reloaded.nodes['#app'].innerHTML,/10:00/);assert.match(reloaded.nodes['#app'].innerHTML,/30 min travel buffer/);assert.equal(reloaded.run('d.actions.find(a=>a.id==="a2").meetingZone'),'America/Regina');
});
test('event results and district leads stay linked and survive removing the event',()=>{
 const env=environment();const submit=(kind,values)=>env.handlers.submit[0]({preventDefault(){},target:{id:'entry-form',dataset:{kind},values}});
 env.run('form("conference")');submit('conference',{name:'Example conference',month:'2027-01',region:'BC',status:'Attending',sponsorshipStatus:'To explore',currency:'CAD'});const id=env.run('d.conferences[0].id');
 env.run(`form('results',${JSON.stringify(id)})`);submit('results',{peopleMet:'A curriculum contact and an IT lead',leadsGenerated:'3',results:'Two useful follow-up meetings.'});env.run(`form('eventLead','',${JSON.stringify(id)})`);submit('eventLead',{accountId:'surrey',title:'Accessibility workshop',status:'New',contactName:'Example contact',source:'Example conference',notes:'Arrange discovery.'});
 let saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.conferences[0].leadsGenerated,'3');assert.equal(saved.leads[0].sourceConferenceId,id);const reloaded=environment(env.storage);reloaded.run(`u.conferenceBrief=${JSON.stringify(id)};renderConference()`);assert.match(reloaded.nodes['#brief'].innerHTML,/Accessibility workshop/);assert.match(reloaded.nodes['#brief'].innerHTML,/Two useful follow-up meetings/);
 env.handlers.click[0]({target:{closest:()=>({dataset:{do:'delete-conference',id}})}});submit('confirm',{});saved=JSON.parse(env.storage.get(model.KEY));assert.equal(saved.leads.length,1);assert.equal(saved.leads[0].sourceConferenceId,undefined);assert.equal(saved.leads[0].source,'Example conference');assert.doesNotThrow(()=>model.validate(saved));
});

test('building a live account book preserves the directory and search still finds districts outside the book',()=>{
 const old=model.clearDemo(initial('2026-11-29')),env=environment(new Map([[model.KEY,JSON.stringify(old)]]));
 env.handlers.click[0]({target:{closest:()=>({dataset:{do:'book',id:'surrey'}})}});
 const saved=JSON.parse(env.storage.get(model.KEY));
 assert.equal(saved.accounts.find(a=>a.id==='surrey').assigned,true);
 assert.equal(saved.accounts.length,185);
 const reloaded=environment(env.storage);
 reloaded.run("u.view='accounts'");
 assert.equal(reloaded.run('u.scope'),'assigned');
 assert.deepEqual(Array.from(reloaded.run('filtered().map(a=>a.id)')),['surrey']);
 reloaded.run("u.query='Greater Victoria'");
 assert.equal(reloaded.run('filtered()[0].id'),'greater-victoria');
});
