import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initial,directoryAccounts,DIRECTORY_VERSION} from '../seed.js';
import {mergeDirectory,officeAddress,officeMapURL,routeURL,validate} from '../model.js';

const referenceWorkspace=()=>{
 const s=initial('2026-11-28');s.directoryVersion='2026-11-26-directory-v1';
 for(const a of s.accounts){Object.assign(a,a.referenceLocation);for(const key of ['office','officeOrigin','locationOrigin','directoryLocation','locationEdited'])delete a[key];a.locationBasis='Approximate geographic reference';}
 return s;
};
test('all 185 office addresses have sources, provinces and explicit location quality',()=>{
 const s=initial(),data=JSON.parse(fs.readFileSync(new URL('../data/offices.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(data.offices).length,185);
 for(const a of s.accounts){assert.ok(a.office.address);assert.ok(a.office.city);assert.match(a.office.sourceUrl,/^https:\/\//);assert.ok(a.office.coordinateStatus);assert.ok(a.locationBasis);assert.ok(!/^(?:P\.?O\.?\s*)?Box\s/i.test(a.office.address));if(a.office.coordinateStatus==='unresolved'){assert.equal(a.lat,a.referenceLocation.lat);assert.equal(a.lng,a.referenceLocation.lng);}else{assert.equal(a.lat,a.office.lat);assert.equal(a.lng,a.office.lng);assert.match(a.office.coordinateSourceUrl,/^https:\/\//);}}
 assert.equal(s.accounts.find(a=>a.catalogueId==='SK-112').office.addressStatus,'historical-confirmation-needed');validate(s);
});
test('office upgrade moves original reference points and preserves customer work',()=>{
 const old=referenceWorkspace(),before=structuredClone(old),ref=directoryAccounts();old.accounts[0].notes='Keep my customer notes';
 const result=mergeDirectory(old,ref,DIRECTORY_VERSION);
 for(const a of result.state.accounts){const source=ref.find(x=>x.id===a.id);assert.equal(a.lat,source.lat);assert.equal(a.lng,source.lng);assert.equal(a.office.address,source.office.address);}
 assert.equal(result.state.accounts[0].notes,'Keep my customer notes');for(const k of ['contacts','actions','opportunities','trips','resources'])assert.deepEqual(result.state[k],before[k]);
 assert.equal(old.accounts[0].office,undefined);validate(result.state);
});
test('coordinates edited before this release are preserved without requiring a new flag',()=>{
 const old=referenceWorkspace();old.accounts[0].lat+=.01;old.accounts[0].lng-=.01;old.accounts[0].city='My custom meeting location';const point={lat:old.accounts[0].lat,lng:old.accounts[0].lng};
 const result=mergeDirectory(old,directoryAccounts(),DIRECTORY_VERSION).state.accounts[0];assert.equal(result.lat,point.lat);assert.equal(result.lng,point.lng);assert.equal(result.city,'My custom meeting location');assert.ok(result.office.address);
});
test('a custom city label survives repeated office upgrades even when its pin is directory-managed',()=>{
 const s=initial();s.accounts[0].city='My district meeting label';const first=mergeDirectory(s,directoryAccounts(),DIRECTORY_VERSION);const second=mergeDirectory(first.state,directoryAccounts(),DIRECTORY_VERSION);assert.equal(first.state.accounts[0].city,'My district meeting label');assert.equal(second.state.accounts[0].city,'My district meeting label');
});
test('user-entered office addresses and coordinates survive future directory refreshes',()=>{
 const old=initial(),a=old.accounts[0];a.office.address='My corrected office address';a.officeOrigin='user';a.locationEdited=true;a.locationOrigin='user';a.lat+=.02;const before=structuredClone(a);
 const result=mergeDirectory(old,directoryAccounts(),DIRECTORY_VERSION+'-future').state.accounts[0];assert.deepEqual(result,before);
});
test('repeat office upgrades do not rewrite state or trigger another save',()=>{
 const first=mergeDirectory(referenceWorkspace(),directoryAccounts(),DIRECTORY_VERSION);const next=mergeDirectory(first.state,directoryAccounts(),DIRECTORY_VERSION);assert.equal(next.changed,false);assert.deepEqual(next.state,first.state);
});
test('clearing an office address deliberately does not restore it on reload',()=>{
 const s=initial();delete s.accounts[0].office;s.accounts[0].officeOrigin='user';s.accounts[0].locationOrigin='user';
 assert.equal(mergeDirectory(s,directoryAccounts(),DIRECTORY_VERSION).state.accounts[0].office,undefined);
});
test('editing a workspace office does not mutate the bundled directory or another workspace',()=>{
 const s=initial(),address=s.accounts[0].office.address;s.accounts[0].office.address='My edited office';assert.equal(initial().accounts[0].office.address,address);assert.equal(directoryAccounts()[0].office.address,address);
});
test('Google Maps routes use sourced office addresses in chosen stop order',()=>{
 const s=initial(),t={accountIds:['greater-victoria','edmonton-public']};const q=new URL(routeURL(t,s)).searchParams;
 assert.ok(q.get('waypoints').includes(officeAddress(s.accounts.find(a=>a.id==='greater-victoria'))));assert.ok(q.get('destination').includes(officeAddress(s.accounts.find(a=>a.id==='edmonton-public'))));
 const a=s.accounts.find(a=>a.id==='edmonton-public');a.locationEdited=true;a.lat=53.5;a.lng=-113.5;assert.equal(new URL(routeURL(t,s)).searchParams.get('destination'),'53.5,-113.5');
 assert.match(officeMapURL(a),/^https:\/\/www.google.com\/maps\/search\//);
});
test('bad office references fail validation before replacing saved data',()=>{
 const s=initial();s.accounts[0].office.province='XX';assert.throws(()=>validate(s),/central-office/);s.accounts[0].office.province='BC';s.accounts[0].office.sourceUrl='javascript:alert(1)';assert.throws(()=>validate(s),/central-office/);
});
