export const KEY='westward.workspace.v1';
export const PROVINCES={BC:'British Columbia',AB:'Alberta',SK:'Saskatchewan',MB:'Manitoba',ON:'Ontario',QC:'Quebec',NB:'New Brunswick',NS:'Nova Scotia',PE:'Prince Edward Island',NL:'Newfoundland and Labrador',YT:'Yukon',NT:'Northwest Territories',NU:'Nunavut'};
export const DEFAULT_PROFILE={name:'Darren Maltais',territory:'Western Canada',regions:['BC','AB','SK','MB'],home:{label:'Sherwood Park, Alberta',lat:53.541,lng:-113.295},timeZone:'America/Edmonton'};
export const MEETING_STATUSES=['Requested','Tentative','Confirmed'];
export const CHANNELS=['Call','Online meeting','Visit','Email'];
export const LEAD_STATUSES=['New','Following up','Qualified','On hold','Closed'];
export const EVENT_REGIONS={...PROVINCES,ON:'Ontario',Canada:'Elsewhere in Canada',US:'United States',International:'International',Online:'Online'};
export const EVENT_STATUSES=['Considering','Attending','Presenting','Sponsoring','Completed','Not attending'];
export const SPONSOR_STATUSES=['Not planned','To explore','Enquiry sent','Proposal received','Approved','Not proceeding'];
export function conferenceIsPast(c,now=today()){return !!(c.endDate||c.startDate||c.month)&&((c.endDate||c.startDate)?(c.endDate||c.startDate)<now:c.month<now.slice(0,7));}
export function accountProvinces(account){return account?[...new Set([account.province,...(Array.isArray(account.provinces)?account.provinces:[])])].filter(p=>PROVINCES[p]):[];}
export function inProvince(account,province){return !!account&&(province==='all'||accountProvinces(account).includes(province));}
export function provinceLabel(account){return accountProvinces(account).join(' / ');}
export function officeAddress(account){const o=account?.office;return o?.address?[o.address,o.city,o.province,o.postalCode].filter(Boolean).join(', '):'';}
export function officeMapURL(account){const address=officeAddress(account);return address?'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:(account.office?.name||account.name)+', '+address+', Canada'}):'';}
function samePoint(a,b){return !!a&&!!b&&Number.isFinite(a.lat)&&Number.isFinite(a.lng)&&Math.abs(a.lat-b.lat)<1e-7&&Math.abs(a.lng-b.lng)<1e-7;}
export function mergeDirectory(workspace,catalogue,version){
 const state=structuredClone(workspace),excluded=new Set(Array.isArray(state.directoryExclusions)?state.directoryExclusions:[]);
 let added=0,linked=0,changed=false;
 const ids=value=>String(value??'').split(',').map(x=>x.trim()).filter(Boolean);
 const exact=value=>String(value??'').normalize('NFKC').trim().toLocaleLowerCase('en-CA');
 for(const entry of catalogue){
  if(excluded.has(entry.catalogueId))continue;
  const boundaryIds=new Set(ids(entry.boundaryIds));
  let account=state.accounts.find(a=>a.catalogueId===entry.catalogueId)||state.accounts.find(a=>a.id===entry.id)||state.accounts.find(a=>ids(a.boundaryIds).some(id=>boundaryIds.has(id)));
  if(!account){const matches=state.accounts.filter(a=>a.type===entry.type&&accountProvinces(a).some(p=>accountProvinces(entry).includes(p))&&[entry.name,entry.officialName].filter(Boolean).some(name=>exact(name)===exact(a.name)));if(matches.length===1)account=matches[0];}
  if(account){
   let enriched=false;
   for(const key of ['catalogueId','boundaryIds','officialName','hasBoundary'])if((account[key]===undefined||account[key]===null||account[key]==='')&&entry[key]!==undefined&&!Object.is(account[key],entry[key])){account[key]=entry[key];enriched=true;}
   const provinces=[...new Set([...accountProvinces(account),...accountProvinces(entry)])];
   if(JSON.stringify(account.provinces)!==JSON.stringify(provinces)){account.provinces=provinces;enriched=true;}
   if(entry.office){
    // Enrich office references independently of private notes and technology evidence.
    // An edited address or map point stays under the user's control.
    if((!account.office&&account.officeOrigin!=='user')||account.officeOrigin==='directory'){
     if(JSON.stringify(account.office)!==JSON.stringify(entry.office)){account.office=structuredClone(entry.office);enriched=true;}
     if(account.officeOrigin!=='directory'){account.officeOrigin='directory';enriched=true;}
    }
    const managed=account.locationOrigin==='directory'&&samePoint(account,account.directoryLocation);
    const untouched=!account.locationEdited&&samePoint(account,entry.referenceLocation);
    if(account.officeOrigin==='directory'&&!account.locationEdited&&(managed||untouched)){
     for(const key of ['lat','lng','locationBasis'])if(account[key]!==entry[key]){account[key]=entry[key];enriched=true;}
     if(account.city===entry.referenceLocation?.city||account.city===account.directoryCity){if(account.city!==entry.city){account.city=entry.city;enriched=true;}}
     if(account.directoryCity!==entry.city){account.directoryCity=entry.city;enriched=true;}
     const point={lat:entry.lat,lng:entry.lng};
     if(account.locationOrigin!=='directory'||!samePoint(account.directoryLocation,point)){account.locationOrigin='directory';account.directoryLocation=point;enriched=true;}
    }
   }
   if(enriched){linked++;changed=true;}
  }else{
   const record=structuredClone(entry);state.accounts.push(record);added++;changed=true;
  }
 }
 if(state.directoryVersion!==version){state.directoryVersion=version;changed=true;}
 if(!Array.isArray(state.directoryExclusions)){state.directoryExclusions=[];changed=true;}
 return {state,added,linked,changed};
}
export function today(d=new Date(),timeZone='America/Edmonton'){const p=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');}
export function addDays(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function days(a,b){return Math.round((new Date(b+'T12:00:00Z')-new Date(a+'T12:00:00Z'))/86400000);}
export function lastContact(s,id,visit=false){return s.contacts.filter(c=>c.accountId===id&&(!visit||c.channel==='Visit')).sort((a,b)=>b.date.localeCompare(a.date))[0];}
export function actions(s){return s.actions.filter(a=>!a.done).sort((a,b)=>a.due.localeCompare(b.due)||(a.priority==='High'?-1:1)-(b.priority==='High'?-1:1));}
export function status(s,id,now=today(new Date(),s.profile?.timeZone)){const pending=actions(s).filter(x=>x.accountId===id),last=lastContact(s,id),a=s.accounts.find(x=>x.id===id);if(pending.some(x=>x.due<=now))return 'due';if(pending.some(x=>x.channel==='Visit'))return 'planned';if(last)return days(last.date,now)>(a?.cadence??60)?'due':'current';return pending.length?'planned':'unknown';}
export function km(a,b){const r=x=>x*Math.PI/180,dlat=r(b.lat-a.lat),dlon=r(b.lng-a.lng),v=Math.sin(dlat/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dlon/2)**2;return 12742*Math.atan2(Math.sqrt(v),Math.sqrt(1-v));}
export const HOME={lat:53.541,lng:-113.295};
export function tripPoints(t,s){return [s.profile?.home??HOME,...t.accountIds.map(id=>s.accounts.find(a=>a.id===id)).filter(Boolean)];}
export function routeKm(t,s){const p=tripPoints(t,s);return Math.round(p.slice(1).reduce((n,a,i)=>n+km(p[i],a),0));}
export function routeURL(t,s){const p=tripPoints(t,s).slice(1);if(!p.length)return '';const destination=a=>!a.locationEdited&&officeAddress(a)?(a.office?.name||a.name)+', '+officeAddress(a)+', Canada':`${a.lat},${a.lng}`;const q=new URLSearchParams({api:'1',origin:s.profile?.home?.label||'Sherwood Park, Alberta',destination:destination(p.at(-1)),travelmode:'driving'});if(p.length>1)q.set('waypoints',p.slice(0,-1).map(destination).join('|'));return 'https://www.google.com/maps/dir/?'+q;}
export function safeURL(v){try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
export function planningItems(s,now=today(new Date(),s.profile?.timeZone),horizon=90){
 const end=addDays(now,horizon),items=[];
 const add=(when,item,precision='date')=>{if(!when||(precision==='month'?when>end.slice(0,7):when>end))return;items.push({...item,when,precision,overdue:precision==='month'?when<now.slice(0,7):when<now});};
 for(const a of actions(s))add(a.due,{id:'action-'+a.id,type:'actions',title:a.title,accountId:a.accountId,conferenceId:a.conferenceId,action:'action',recordId:a.id});
 for(const l of s.licences??[]){add(l.noticeDate,{id:'notice-'+l.id,type:'licences',title:l.vendor+' '+l.product+' · renewal decision',accountId:l.accountId,action:'licence',recordId:l.id});add(l.expiryDate,{id:'expiry-'+l.id,type:'licences',title:l.vendor+' '+l.product+' · licence expiry',accountId:l.accountId,action:'licence',recordId:l.id});}
 for(const a of s.accounts){add(a.nextStudentRefresh,{id:'student-'+a.id,type:'refreshes',title:'Student device refresh',accountId:a.id,action:'refresh'},'month');add(a.nextTeacherRefresh,{id:'teacher-'+a.id,type:'refreshes',title:'Teacher device refresh',accountId:a.id,action:'refresh'},'month');add(a.budgetDecisionDate,{id:'decision-'+a.id,type:'decisions',title:'Budget / purchasing decision',accountId:a.id,action:'buying'});if(a.renewal)add(a.renewal,{id:'renewal-'+a.id,type:'licences',title:'General renewal · product to confirm',accountId:a.id,action:'account',recordId:a.id});}
 for(const c of s.conferences??[]){if(['Completed','Not attending'].includes(c.status)||conferenceIsPast(c,now))continue;add(c.startDate||c.month,{id:'event-'+c.id,type:'events',title:c.name,conferenceId:c.id,action:'conference-brief',recordId:c.id},c.startDate?'date':'month');if(c.sponsorshipStatus!=='Not planned'&&c.sponsorshipStatus!=='Not proceeding')add(c.sponsorDeadline,{id:'sponsor-'+c.id,type:'events',title:c.name+' · sponsorship deadline',conferenceId:c.id,action:'conference-brief',recordId:c.id});}
 for(const o of s.opportunities){if(o.stage!=='Proven value')add(o.reviewDate,{id:'review-'+o.id,type:'reviews',title:o.title+' · review',accountId:o.accountId,action:'opportunity',recordId:o.id});}
 return items.sort((a,b)=>(a.when+(a.precision==='month'?'-01':'')).localeCompare(b.when+(b.precision==='month'?'-01':''))||a.title.localeCompare(b.title));
}
export function clearDemo(s){const n=structuredClone(s);n.mode='live';for(const k of ['contacts','actions','trips','opportunities','leads','licences','conferences'])n[k]=(n[k]??[]).filter(x=>!x.isDemo);n.accounts=n.accounts.map(a=>({...a,assigned:a.demoAssigned?false:a.assigned,demoAssigned:false}));return n;}
export function validate(s){
 if(!s||s.schema!==1)throw Error('Not a supported Westward backup.');
 s={...s,profile:s.profile===undefined?structuredClone(DEFAULT_PROFILE):s.profile,leads:s.leads===undefined?[]:s.leads,licences:s.licences===undefined?[]:s.licences,conferences:s.conferences===undefined?[]:s.conferences};
 const str=(v,max=20000)=>typeof v==='string'&&v.length<=max;
 const date=v=>str(v,10)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
 const month=v=>str(v,7)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
 for(const k of ['accounts','contacts','actions','trips','opportunities','resources','leads','licences','conferences']){if(!Array.isArray(s[k])||s[k].length>20000||!s[k].every(x=>x&&str(x.id,100)&&x.id)||new Set(s[k].map(x=>x.id)).size!==s[k].length)throw Error('Invalid or duplicate '+k+' records.');}
 const ids=new Set(s.accounts.map(a=>a.id));
 const zone=v=>{try{return str(v,100)&&!!new Intl.DateTimeFormat('en-CA',{timeZone:v});}catch{return false;}};
 const number=(v,integer=false)=>v===undefined||v===''||(str(v,40)&&(integer?/^\d+$/:/^\d+(\.\d{1,2})?$/).test(v)&&Number(v)<=1e12);
 const optionalDate=v=>v===undefined||v===''||date(v),time=v=>v===undefined||v===''||(str(v,5)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v));
 const p=s.profile;if(!p||!str(p.name,200)||!p.name.trim()||!str(p.territory,200)||!p.territory.trim()||!Array.isArray(p.regions)||!p.regions.length||new Set(p.regions).size!==p.regions.length||!p.regions.every(r=>PROVINCES[r])||!p.home||!str(p.home.label,300)||!p.home.label.trim()||!Number.isFinite(p.home.lat)||Math.abs(p.home.lat)>90||!Number.isFinite(p.home.lng)||Math.abs(p.home.lng)>180||!zone(p.timeZone))throw Error('Check your name, territory, home base, regions and time zone.');
 if(s.directoryExclusions!==undefined&&(!Array.isArray(s.directoryExclusions)||!s.directoryExclusions.every(id=>str(id,100))))throw Error('Invalid directory exclusions.');
 if(!s.accounts.every(a=>(a.provinces===undefined||(Array.isArray(a.provinces)&&a.provinces.length>0&&a.provinces.every(p=>PROVINCES[p])))&&(a.catalogueId===undefined||str(a.catalogueId,100))&&(a.boundaryIds===undefined||str(a.boundaryIds,2000))))throw Error('Invalid directory identity or province details.');
 if(!s.accounts.every(a=>{
  const o=a.office;if(o===undefined)return true;
  return !!o&&str(o.address,500)&&str(o.city,200)&&!!PROVINCES[o.province]&&str(o.postalCode??'',20)&&(!o.sourceUrl||!!safeURL(o.sourceUrl))&&(!o.website||!!safeURL(o.website))&&((o.lat===undefined&&o.lng===undefined)||(Number.isFinite(o.lat)&&Math.abs(o.lat)<=90&&Number.isFinite(o.lng)&&Math.abs(o.lng)<=180));
 }))throw Error('Invalid central-office reference.');
 if(!s.accounts.every(a=>str(a.name,200)&&a.name.trim()&&PROVINCES[a.province]&&str(a.city,200)&&Number.isFinite(a.lat)&&Math.abs(a.lat)<=90&&Number.isFinite(a.lng)&&Math.abs(a.lng)<=180&&Number.isFinite(a.cadence)&&a.cadence>0&&Array.isArray(a.stakeholders)&&a.stakeholders.every(x=>str(x.id,100)&&str(x.name,200)&&str(x.role,300)&&(!x.email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email)))))throw Error('Invalid district or stakeholder details.');
 if(!s.accounts.every(a=>new Set(a.stakeholders.map(x=>x.id)).size===a.stakeholders.length&&a.stakeholders.every(x=>str(x.phone??'',100)&&str(x.notes??''))))throw Error('Invalid contact-person details.');
 if(!s.leads.every(l=>ids.has(l.accountId)&&str(l.title,500)&&l.title.trim()&&LEAD_STATUSES.includes(l.status)&&str(l.contactName??'',200)&&str(l.source??'',500)&&str(l.notes??'')))throw Error('Invalid district lead.');
 if(!s.accounts.every(a=>['decisionMaker','budgetOwner','champion','purchasingPartner'].every(k=>str(a[k]??'',300))&&str(a.procurementNotes??'')&&optionalDate(a.budgetDecisionDate)))throw Error('Invalid buying-process details.');
 if(!s.licences.every(l=>number(l.purchasedSeats,true)&&number(l.activeUsers,true)&&number(l.annualCost)&&(!l.currency||['CAD','USD'].includes(l.currency))&&optionalDate(l.checkedDate)))throw Error('Check licence quantities, annual cost, currency and date checked.');
 if(!s.conferences.every(c=>str(c.peopleMet??'')&&str(c.results??'')&&number(c.leadsGenerated,true)&&optionalDate(c.resultsChecked)))throw Error('Invalid conference results.');
 if(!s.leads.every(l=>!l.sourceConferenceId||s.conferences.some(c=>c.id===l.sourceConferenceId)))throw Error('A conference lead must link to an existing event.');
 if(!s.accounts.every(a=>str(a.studentRefreshCycle??'',300)&&str(a.teacherRefreshCycle??'',300)&&str(a.refreshNotes??'')&&(!a.nextStudentRefresh||month(a.nextStudentRefresh))&&(!a.nextTeacherRefresh||month(a.nextTeacherRefresh))))throw Error('Invalid district evergreening plan.');
 if(!s.licences.every(l=>ids.has(l.accountId)&&['Google','Microsoft','Other'].includes(l.vendor)&&str(l.product,300)&&l.product.trim()&&(!l.expiryDate||date(l.expiryDate))&&(!l.noticeDate||date(l.noticeDate))&&str(l.reseller??'',300)&&str(l.notes??'')))throw Error('Invalid district licence.');
 if(!s.conferences.every(c=>str(c.name,300)&&c.name.trim()&&EVENT_REGIONS[c.region]&&EVENT_STATUSES.includes(c.status)&&SPONSOR_STATUSES.includes(c.sponsorshipStatus)&&(!c.month||month(c.month))&&(!c.startDate||date(c.startDate))&&(!c.endDate||date(c.endDate))&&(!c.endDate||!c.startDate||c.endDate>=c.startDate)&&(!c.startDate||!c.month||c.startDate.slice(0,7)===c.month)&&(!c.sponsorDeadline||date(c.sponsorDeadline))&&str(c.city??'',300)&&str(c.venue??'',500)&&str(c.organiser??'',300)&&str(c.contactName??'',200)&&str(c.contactPhone??'',100)&&str(c.goal??'')&&str(c.notes??'')&&(!c.website||safeURL(c.website))&&(!c.contactEmail||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.contactEmail))&&['CAD','USD'].includes(c.currency)&&(!c.cost||(/^\d+(\.\d{1,2})?$/.test(c.cost)&&Number(c.cost)<=1e9))))throw Error('Invalid conference or sponsorship details.');
 const eventIds=new Set(s.conferences.map(c=>c.id));
 if(!s.actions.every(a=>((!!a.accountId&&!a.conferenceId&&ids.has(a.accountId))||(!a.accountId&&!!a.conferenceId&&eventIds.has(a.conferenceId)))&&str(a.title,500)&&a.title.trim()&&date(a.due)&&CHANNELS.includes(a.channel)&&typeof a.done==='boolean'))throw Error('Invalid next-step details.');
 if(!s.actions.every(a=>(!a.meetingStatus||MEETING_STATUSES.includes(a.meetingStatus))&&time(a.meetingTime)&&time(a.meetingEnd)&&(!a.meetingEnd||!a.meetingTime||a.meetingEnd>=a.meetingTime)&&(!a.meetingZone||zone(a.meetingZone))&&number(a.travelBuffer,true)&&(!a.calendarUrl||safeURL(a.calendarUrl))))throw Error('Check visit status, meeting times, time zone, travel buffer and calendar link.');
 if(!s.actions.every(a=>a.leadId===undefined||s.leads.some(l=>l.id===a.leadId&&l.accountId===a.accountId)))throw Error('A lead follow-up must belong to its lead’s district.');
 if(!s.contacts.every(c=>ids.has(c.accountId)&&date(c.date)&&CHANNELS.includes(c.channel)&&str(c.notes??'')&&str(c.person??'',200)))throw Error('Invalid contact details.');
 if(!s.trips.every(t=>str(t.name,200)&&date(t.date)&&Array.isArray(t.accountIds)&&t.accountIds.length<=9&&new Set(t.accountIds).size===t.accountIds.length&&t.accountIds.every(id=>ids.has(id))))throw Error('Invalid itinerary.');
 if(!s.opportunities.every(o=>ids.has(o.accountId)&&str(o.title,500)&&['Discovery','In progress','Proven value'].includes(o.stage)&&(!o.reviewDate||date(o.reviewDate))))throw Error('Invalid opportunity.');
 if(!s.resources.every(r=>str(r.title,300)&&str(r.category,100)&&str(r.note??'')&&safeURL(r.url)))throw Error('Invalid resource link.');
 const out=structuredClone(s);out.mode=out.mode==='demo'?'demo':'live';return out;
}
export function calendar(t,s){const esc=v=>String(v).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Westward//Territory Planner//EN','BEGIN:VEVENT',`UID:${t.id}@westward`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART;VALUE=DATE:${t.date.replace(/-/g,'')}`,`DTEND;VALUE=DATE:${addDays(t.date,1).replace(/-/g,'')}`,`SUMMARY:${esc(t.name+' — proposed')}`,`DESCRIPTION:${esc('Not booked. Confirm appointments.\n'+t.accountIds.map(id=>s.accounts.find(a=>a.id===id)?.name).join('\n'))}`,'STATUS:TENTATIVE','END:VEVENT','END:VCALENDAR'];return lines.map(line=>{const enc=new TextEncoder();let out='',bytes=0;for(const ch of line){const size=enc.encode(ch).length;if(bytes+size>75){out+='\r\n ';bytes=1;}out+=ch;bytes+=size;}return out;}).join('\r\n')+'\r\n';}
