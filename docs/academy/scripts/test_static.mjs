#!/usr/bin/env node
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
const root=resolve(import.meta.dirname,'../../..');
const require=createRequire(resolve(root,'frontend/package.json'));const{chromium}=require('@playwright/test');
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});
const report={checks:[],console_errors:[],failed_requests:[]};page.on('pageerror',e=>report.console_errors.push(e.message));page.on('requestfailed',r=>report.failed_requests.push({url:r.url(),error:r.failure()?.errorText}));
const check=(id,passed,detail='')=>report.checks.push({id,passed,detail});
try{
 await page.goto('http://127.0.0.1:4173/docs/academy/interactive/');
 await page.waitForSelector('#content h1');check('home',await page.locator('#content h1').innerText()==='Understand it. Trace it. Test it.');
 const data=await page.evaluate(()=>({chapters:window.ACADEMY_DATA.chapters.map(c=>({id:c.id,content:c.content})),diagramCount:Object.keys(window.ACADEMY_DATA.diagrams).length}));
 for(const c of data.chapters){await page.evaluate(id=>location.hash='chapter/'+id,c.id);await page.waitForTimeout(30);const found=await page.locator('.lesson h1').count();const expected=(c.content.match(/```mermaid\s*\n/g)||[]).length;const actual=await page.locator('.lesson .diagram svg').count();check('chapter-'+c.id,found===1&&actual===expected,`expected diagrams${expected}, rendered${actual}`);}
 for(const name of ['architecture','vectors','chunks','rag','tokens','attention','memory','database','spatial','balance','network','slurm']){await page.evaluate(id=>location.hash='demo/'+id,name);await page.waitForTimeout(40);check('demo-'+name,(await page.locator('#demo').innerText()).length>100);}
 await page.evaluate(()=>location.hash='demo/vectors');await page.waitForTimeout(40);const cosine=await page.locator('#output .metric').innerText();check('cosine-manual-example',cosine.includes('0.707107'));
 await page.evaluate(()=>location.hash='demo/balance');await page.waitForTimeout(40);check('water-balance-independent',await page.locator('#output').innerText().then(t=>t.includes('-20.00')&&t.includes('-20000')&&t.includes('-60000')));
 await page.locator('#pump').fill('-1');check('invalid-demo-input',await page.locator('#output .error').count()===1);
 await page.evaluate(()=>location.hash='quiz');await page.waitForTimeout(40);check('quiz-answers-not-revealed',await page.locator('#quiz-result').innerText()==='');
 for(const[i,answer]of[1,1,1,0,1,1,1,1].entries())await page.locator(`input[name=q${i}][value="${answer}"]`).check();
 await page.getByRole('button',{name:'Submit for feedback'}).click();check('quiz-engine-score',await page.locator('#quiz-result').innerText().then(t=>t.includes('10.0/10')),'Automated harness inputs, not a learner-understanding score');
 await page.evaluate(()=>location.hash='chapter/lab-00-startup-guide');await page.waitForTimeout(40);await page.locator('#complete').click();check('progress-persists',await page.locator('#progress-text').innerText().then(t=>t.startsWith('1/')));
 await page.reload();check('progress-after-reload',await page.locator('#progress-text').innerText().then(t=>t.startsWith('1/')));
 for(const path of ['/.env','/.hydrolens/academy/runtime.json','/.git/config']){const response=await page.request.get('http://127.0.0.1:4173'+path);check('private-denied-'+path,response.status()===403);}
 await page.evaluate(()=>location.hash='home');await page.screenshot({path:resolve(root,'docs/academy/screenshots/academy-desktop.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>location.hash='demo/vectors');await page.waitForTimeout(40);check('mobile-no-page-overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:resolve(root,'docs/academy/screenshots/academy-mobile.png'),fullPage:true});
 check('uncaught-errors',report.console_errors.length===0);check('failed-network-requests',report.failed_requests.length===0);
 // No live model/API calls are made by the educational page. Offline file opening uses local data/scripts.
 const offline=await browser.newPage();await offline.goto('file://'+resolve(root,'docs/academy/interactive/index.html'));check('file-open-without-server',await offline.locator('#content h1').innerText()==='Understand it. Trace it. Test it.');await offline.close();
}catch(e){check('harness-exception',false,e.stack)}finally{await browser.close();}
report.summary={passed:report.checks.filter(c=>c.passed).length,failed:report.checks.filter(c=>!c.passed).length};
await writeFile(resolve(root,'docs/academy/results/static-site.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report.summary));if(report.summary.failed)process.exitCode=1;
