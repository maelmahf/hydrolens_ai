#!/usr/bin/env node
/** Reproducible real-browser academy checks. All writes are confined to the academy API. */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const root=resolve(import.meta.dirname,'../../..');
const require=createRequire(resolve(root,'frontend/package.json'));
const {chromium}=require('@playwright/test');
if(process.argv.includes('--help')) {
 console.log('Usage: node docs/academy/scripts/browser_lab.mjs [--with-model]\nRequires academy_lab.py prepare/api/web on8011/3011. Default: read-only navigation, chart/filter, simulator and harmless invalid-input checks. --with-model: uploads only synthetic fixture and makes sequential existing-model requests. Never downloads models or stops services.');process.exit(0);
}
const withModel=process.argv.includes('--with-model');
const manifest=JSON.parse(await readFile(resolve(root,'.hydrolens/academy/runtime.json'),'utf8'));
if(!manifest.database.startsWith('hydrolens_academy_') || manifest.api_url!=='http://127.0.0.1:8011' || manifest.web_url!=='http://127.0.0.1:3011')throw new Error('Unexpected laboratory target; refusing production routing.');
const screenshots=resolve(root,'docs/academy/screenshots');const results=resolve(root,'docs/academy/results');
await mkdir(screenshots,{recursive:true});await mkdir(results,{recursive:true});
const report={created_at:new Date().toISOString(),targets:{api:manifest.api_url,web:manifest.web_url,database:manifest.database},data_kind:'synthetic fixtures and labeled NASA estimates',model_requests_enabled:withModel,checks:[],console_errors:[],page_errors:[],failed_requests:[],api_responses:[],responses:{},screenshots:[]};
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'en-US'});
const page=await context.newPage();
page.on('pageerror',e=>report.page_errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')report.console_errors.push(m.text().slice(0,600));});
page.on('requestfailed',r=>report.failed_requests.push({url:r.url(),error:r.failure()?.errorText,category:r.url().includes('tile.openstreetmap.org')?'optional_external_basemap':'application_or_other'}));
page.on('response',r=>{if(r.url().includes('/api/'))report.api_responses.push({url:r.url(),status:r.status(),method:r.request().method()});});
async function check(id,fn){try{const detail=await fn();report.checks.push({id,status:'passed',detail});}catch(error){report.checks.push({id,status:'failed',error:error.message});}}
async function shot(name,fullPage=true){await page.screenshot({path:resolve(screenshots,name+'.png'),fullPage});report.screenshots.push({file:name+'.png',captured:true,url:page.url(),viewport:page.viewportSize()});}
async function get(path){const response=await context.request.get(manifest.api_url+path);if(!response.ok())throw new Error('HTTP'+response.status()+' '+path);return response.json();}
try {
 await check('PW-READY',async()=>{const value=await get('/ready');if(value.database!=='postgresql+asyncpg')throw new Error('Expected actual PostgreSQL lab');return value;});
 const env=await get('/api/environment');report.responses.environment={record_count:env.records.length,provenance:env.provenance};
 for(const route of ['/','/observatory','/library','/assistant','/simulator','/infrastructure']) {
  await check('PW-NAV-'+(route==='/'?'overview':route.slice(1)),async()=>{const response=await page.goto(manifest.web_url+route);if(response.status()!==200)throw new Error('Page status'+response.status());await page.locator('main').waitFor();return {url:page.url(),status:response.status()};});
 }
 await check('PW-ENV-RECORDS',async()=>{
  await page.goto(manifest.web_url+'/observatory');await page.locator('tbody tr').last().waitFor();
  const count=await page.locator('tbody tr').count();if(count!==env.records.length)throw new Error(`UI${count} != API${env.records.length}`);
  await page.locator('.hl-map').waitFor();await page.waitForTimeout(1200);
  await shot('observatory-desktop');
  const canvas=await page.locator('.hl-map canvas').count();return {ui_records:count,api_records:env.records.length,map_canvas_count:canvas,source_kind:env.provenance.data_kind};
 });
 await check('PW-ENV-FILTER',async()=>{await page.getByLabel('From',{exact:true}).fill('2025-01-08');await page.getByLabel('Through',{exact:true}).fill('2025-01-15');const count=await page.locator('tbody tr').count();if(count!==8)throw new Error('Expected8 inclusive daily records, got'+count);await page.getByRole('button',{name:'Reset filters',exact:true}).click();return {filtered_records:count};});
 await check('PW-ENV-EXPORT',async()=>{const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Export CSV',exact:true}).click();const download=await pending;const stream=await download.createReadStream();let text='';for await(const chunk of stream)text+=chunk.toString();if(text.trim().split('\n').length!==env.records.length+1)throw new Error('CSV line count mismatch');if(!text.includes('estimated'))throw new Error('Missing estimated data label');return {filename:download.suggestedFilename(),rows:env.records.length};});
 await check('PW-EMPTY-DATES',async()=>{await page.getByLabel('From',{exact:true}).fill('2099-01-01');await page.locator('p.hl-state').filter({hasText:'No records match this selection.'}).waitFor();await page.getByRole('button',{name:'Reset filters',exact:true}).click();return {empty_state_observed:true};});
 await check('PW-LIBRARY-INVALID',async()=>{for(const name of ['corrupted.pdf','empty.txt','unsupported.exe']){const response=await context.request.post(manifest.api_url+'/api/documents',{multipart:{file:{name,mimeType:'application/octet-stream',buffer:await readFile(resolve(root,'docs/academy/fixtures/'+name))}}});if(response.status()!==422)throw new Error(name+' returned'+response.status());}return {cases:3,status_each:422,no_model_expected:true};});
 let doc;
 if(withModel){
  await check('PW-PDF-ACTUAL-INDEX',async()=>{
   await page.goto(manifest.web_url+'/library');await page.locator('input[name=file]').setInputFiles(resolve(root,'docs/academy/fixtures/test-aquifer.pdf'));
   await page.locator('input[name=title]').fill('Fictional Test Aquifer - Synthetic Academy Fixture');await page.locator('input[name=license]').fill('CC0-1.0');await page.locator('input[name=permission]').check();
   const pending=page.waitForResponse(r=>r.url().includes('/api/documents')&&r.request().method()==='POST',{timeout:300000});await page.locator('form button[type=submit]').click();const response=await pending;doc=await response.json();if(response.status()!==201||doc.status!=='indexed'||doc.pages!==3)throw new Error('Upload/index failed: '+JSON.stringify(doc));
   await page.locator('.hl-document').filter({hasText:doc.title}).waitFor();report.responses.document=doc;await shot('library-indexed-desktop');return {id:doc.id,pages:doc.pages,chunks:doc.chunk_count,real_models:true};
  });
  if(doc){
   await check('PW-PDF-IDEMPOTENT',async()=>{const response=await context.request.post(manifest.api_url+'/api/documents',{multipart:{file:{name:'test-aquifer.pdf',mimeType:'application/pdf',buffer:await readFile(resolve(root,'docs/academy/fixtures/test-aquifer.pdf'))},title:'Fictional Test Aquifer - Synthetic Academy Fixture',license:'CC0-1.0'}});const duplicate=await response.json();if(response.status()!==201||duplicate.id!==doc.id)throw new Error('Duplicate changed identity');return {same_id:true};});
   await page.goto(manifest.web_url+'/assistant');await page.getByRole('combobox',{name:'Document scope',exact:true}).selectOption(doc.id);
   const chunks=await get('/api/documents/'+doc.id+'/chunks');report.responses.chunks=chunks;
   const questions=[
    {id:'recharge',question:'What is the annual recharge of the fictional Test Aquifer?',expected_page:1,expected_text:'60 mm'},
    {id:'pumping',question:'What is the annual pumping rate of the fictional Test Aquifer?',expected_page:1,expected_text:'75 mm'},
    {id:'stations',question:'Which fictional monitoring stations are listed?',expected_page:3,expected_text:'TEST-03'},
    {id:'paraphrase',question:'How much water replenishes the fictional underground aquifer annually?',expected_page:1,expected_text:'60 mm'},
    {id:'french',question:"Quelle est la recharge annuelle de l'aquifère fictif Test Aquifer ?",expected_page:1,expected_text:'60 mm'},
    {id:'arabic',question:'ما معدل التغذية السنوية للخزان الجوفي الخيالي Test Aquifer؟',expected_page:1,expected_text:'60 mm'},
    {id:'crosspage-balance',question:'What is the annual groundwater storage balance of the fictional Test Aquifer?',expected_abstention:true,requires_deterministic_tool:true},
    {id:'temperature',question:'What is the water temperature of the fictional Test Aquifer?',expected_abstention:true},
    {id:'population',question:'What is the population of the surrounding region?',expected_abstention:true},
   ];
   report.responses.questions=[];
   for(const item of questions){await check('PW-RAG-'+item.id,async()=>{
    await page.locator('textarea').fill(item.question);const pending=page.waitForResponse(r=>r.url().includes('/api/chat/stream')&&r.request().method()==='POST',{timeout:300000});await page.locator('form button[type=submit]').click();const response=await pending;const text=await response.text();if(!response.ok())throw new Error('Chat HTTP'+response.status()+': '+text);
    const match=text.match(/event: metadata\ndata: (.*)\n/);if(!match)throw new Error('Missing metadata event');const answer=JSON.parse(match[1]);const fragments=[...text.matchAll(/event: text\ndata: (.*)\n/g)].map(m=>JSON.parse(m[1]).text).join('');answer.answer=fragments;report.responses.questions.push({...item,response:answer});
    for(const citation of answer.citations){const chunk=chunks.find(c=>c.id===citation.id);if(!chunk||chunk.page!==citation.page||!chunk.text.includes(citation.excerpt))throw new Error('Citation integrity failure');}
    if(item.expected_abstention&&!answer.abstained)throw new Error('Expected abstention; actual response quoted source without supplying the requested missing fact.');
    if(item.expected_text&&(answer.abstained||!answer.citations.some(c=>c.page===item.expected_page&&c.excerpt.includes(item.expected_text))))throw new Error('Expected fact/page not present in answer');
    if(item.id==='recharge'){await page.locator('.hl-citation').first().waitFor();await shot('assistant-supported-desktop');await page.locator('.hl-citation button').first().click();await page.getByRole('dialog').waitFor();await page.locator('.hl-passage[aria-current=true]').waitFor();await shot('citation-passage-desktop',false);await page.getByRole('button',{name:'Close passages',exact:true}).click();}
    return {abstained:answer.abstained,citations:answer.citations.length,reason:answer.reason,actual_local_generation:answer.generation_performed};
   });}
   await shot('assistant-question-matrix-desktop');
  }
 } else report.checks.push({id:'PW-PDF-RAG-MODEL',status:'skipped',reason:'--with-model not supplied; no inference or document indexing performed'});
 await check('PW-SIM-DETERMINISTIC',async()=>{await page.goto(manifest.web_url+'/simulator');const inputs={precipitation_mm:60,recharge_coefficient:1,area_km2:1,pumping_m3:75000,inflow_m3:10000,other_discharge_m3:15000,outflow_m3:0,years:1};for(const[name,value]of Object.entries(inputs))await page.locator(`input[name=${name}]`).fill(String(value));const pending=page.waitForResponse(r=>r.url().endsWith('/api/simulate')&&r.request().method()==='POST');await page.locator('form button[type=submit]').click();const response=await pending;const actual=await response.json();report.responses.simulation=actual;if(actual.recharge_m3!==60000||actual.annual_balance_m3!==-20000)throw new Error('Independent arithmetic mismatch');await page.locator('.hl-stats').first().waitFor().catch(()=>{});await shot('simulator-desktop');return {recharge_m3:actual.recharge_m3,annual_balance_m3:actual.annual_balance_m3,data_kind:actual.data_kind};});
 await check('PW-RESPONSIVE',async()=>{await page.setViewportSize({width:390,height:844});await page.goto(manifest.web_url+'/observatory');await page.locator('tbody tr').last().waitFor();if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))throw new Error('Page overflows mobile viewport');await shot('observatory-mobile');return {viewport:page.viewportSize(),page_overflow:false};});
 await check('PW-CONSOLE',async()=>{if(report.page_errors.length)throw new Error(report.page_errors.join(';'));const appFailures=report.failed_requests.filter(x=>x.category==='application_or_other'&&!x.error?.includes('ERR_ABORTED'));if(appFailures.length)throw new Error(JSON.stringify(appFailures));return {uncaught_page_errors:0,console_errors:report.console_errors.length,optional_basemap_failures:report.failed_requests.filter(x=>x.category==='optional_external_basemap').length};});
} catch(error){report.checks.push({id:'PW-FATAL',status:'failed',error:error.stack});}
finally {await browser.close();report.summary={passed:report.checks.filter(x=>x.status==='passed').length,failed:report.checks.filter(x=>x.status==='failed').length,skipped:report.checks.filter(x=>x.status==='skipped').length};await writeFile(resolve(results,withModel?'browser-lab.json':'browser-navigation.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report.summary));}
process.exitCode=report.summary.failed?1:0;
