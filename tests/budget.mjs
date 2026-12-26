import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
const origin=process.env.RSVP_ORIGIN||'http://127.0.0.1:4324';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{for(const width of [390,1440]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();
 await page.goto(origin+'/dashboard/');await page.getByRole('button',{name:'Agenda y presupuesto'}).click();await page.locator('.budget-dashboard').waitFor();
 const result=await new AxeBuilder({page}).analyze();assert.deepEqual(result.violations.map(v=>v.id),[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await context.close();console.log(`Budget ${width}: responsive layout and axe`);
}}finally{await browser.close()}
