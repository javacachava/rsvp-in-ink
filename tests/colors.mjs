import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const origin=process.env.RSVP_ORIGIN||'http://127.0.0.1:4324';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined),args:['--no-sandbox']});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await c.newPage();await p.goto(origin+'/');await p.waitForSelector('#eventtitle');
 for(const theme of ['linen','garden','rose','graduation','anniversary','corporate','private'])for(const [accent,label] of [['umber','Tierra'],['sage','Salvia'],['berry','Ciruela']]){
  await p.locator('#theme').selectOption(theme);await p.getByRole('radio',{name:label,exact:true}).check();await p.getByRole('button',{name:'Actualizar vista previa'}).click();
  assert.equal(await p.locator('#card').evaluate((el,[theme,accent])=>el.classList.contains(theme)&&el.classList.contains('ink-'+accent),[theme,accent]),true);
  const result=await new AxeBuilder({page:p}).include('#card').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();assert.deepEqual(result.violations.map(v=>v.id),[],`${theme}/${accent}`);
 }
 await p.reload();await p.waitForSelector('#eventtitle');assert.equal(await p.locator('#theme').inputValue(),'private');assert.equal(await p.getByRole('radio',{name:'Ciruela'}).isChecked(),true);await c.close();console.log('Twenty-one template and ink combinations render, pass automated checks and persist');
}finally{await browser.close()}
