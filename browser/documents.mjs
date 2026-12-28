import assert from 'node:assert/strict';
import {once} from 'node:events';
import {after, before, test} from 'node:test';
import {chromium} from 'playwright';
import {makeServer} from '../server.mjs';

const server = makeServer('', {});
const offline = new URL('../artifacts/Bareeki.html',import.meta.url).href;
let browser, site;

before(async () => {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  site = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  server.close();
  await browser?.close();
});

async function visit(t,{file=false,phone=false,document}={}) {
  const page = await browser.newPage({
    locale:'en-IN', reducedMotion:'reduce',
    ...(phone ? {viewport:{width:320,height:844},isMobile:true,hasTouch:true} : {})
  });
  const errors = [];
  page.setDefaultTimeout(7000);
  page.on('pageerror',error=>errors.push(error.message));
  t.after(async ()=>{
    await page.close();
    assert.deepEqual(errors,[]);
  });
  if (document) {
    await page.route('**/api/status',r=>r.fulfill({json:{configured:true,startLive:true}}));
    await page.route('**/api/document',r=>r.fulfill({json:document}));
  }
  await page.goto(file ? offline : site);
  await page.waitForSelector(document ? '#mode.live' : '.result');
  return page;
}

const selectedText = field=>field.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd));
const first = 'Loan amount ₹50,000';
const fee = 'Processing fee 2%, capped at ₹1,500';
const terms = ['[Page 1]',first,fee,'[Page 2]','EMI ₹4,500','Tenure 12 months'].join('\n');

for (const file of [false,true]) {
  const mode = file ? 'offline' : 'web';
  test(mode+' · page selection, literal search, keyboard navigation and exact-line edits',async t=>{
    const page = await visit(t,{file,phone:true});
    const exact = 'Fee [a+b]? (₹2.50)';
    const long = 'clause '.repeat(30)+'end';
    const input = [terms,exact,long,'[Page 3]','',exact.toUpperCase()].join('\n');
    await page.fill('#terms',input);
    await page.click('#scanOnly');
    await page.click('#viewTerms');
    await page.selectOption('#readerPage','1');
    assert.match(await page.textContent('#documentLines'),/EMI ₹4,500/);
    assert.doesNotMatch(await page.textContent('#documentLines'),/Loan amount/);
    const search = page.locator('#findLine');
    await search.fill(exact);
    assert.equal(await page.textContent('#position'),'1 / 2');
    assert.equal(await page.textContent('#documentLines mark'),exact);
    await search.press('Enter');
    assert.equal(await page.inputValue('#readerPage'),'2');
    assert.equal(await page.textContent('#documentLines mark'),exact.toUpperCase());
    await search.press('Shift+Enter');
    assert.equal(await page.inputValue('#readerPage'),'1');
    await search.fill(long);
    assert.equal(await page.textContent('#documentLines mark'),long);
    await search.fill(long.repeat(10));
    assert.equal(await page.textContent('#position'),'No matches');
    assert.ok(await page.isDisabled('#nextMatch'));
    await search.fill('');
    assert.ok(await page.isEnabled('#nextMatch'));
    assert.equal(await page.locator('#documentLines mark').count(),0);
    assert.ok(await page.locator('#reader').evaluate(el=>el.scrollWidth<=el.clientWidth));
    await search.fill('₹4,500');
    await page.click('#editLine');
    assert.equal(await selectedText(page.locator('#terms')),'EMI ₹4,500');
    assert.equal(await page.inputValue('#terms'),input);
  });

  test(mode+' · a discarded import restores its own source, figures and confirmation',async t=>{
    const page = await visit(t,{file});
    const main = await page.inputValue('#terms');
    await page.click('#compare');
    const offer = page.locator('.offer').nth(1);
    const editor = offer.locator('textarea');
    const confirm = offer.locator('input[type=checkbox]');
    const action = name=>offer.getByRole('button',{name,exact:true}).click();
    const source = terms.replace('50,000','1,00,000').replace('4,500','8,800');
    await offer.locator('summary').click();
    await editor.fill(source);
    await action('Use these terms');
    assert.equal(await page.locator('#comparisonTable table').count(),0);
    await confirm.check();
    assert.equal(await page.locator('#comparisonTable .winner').count(),2);
    await action('View evidence');
    await page.fill('#findLine','₹8,800');
    await page.click('#editLine');
    assert.equal(await selectedText(editor),'EMI ₹8,800');
    await editor.fill(source+'\nEMI ₹8,900');
    await action('Use these terms');
    assert.equal(await page.locator('#comparisonTable table').count(),0);
    assert.equal(await offer.locator('.issueLine').count(),2);
    await offer.locator('.issueLine').last().click();
    assert.match(await page.textContent('.readerLine[aria-current]'),/₹8,900/);
    await page.click('#exitReader');
    await offer.locator('summary').click();
    await action('Discard import');
    assert.equal(await editor.inputValue(),source);
    assert.equal(await offer.locator('input[type=number]').nth(1).inputValue(),'1500');
    assert.ok(await confirm.isChecked());
    assert.ok(await page.isVisible('#comparisonTable table'));
    await action('View evidence');
    await page.selectOption('#readerPage','1');
    assert.doesNotMatch(await page.textContent('#documentLines'),/₹8,900/);
    await page.click('#exitReader');
    await page.click('#clearOffers');
    assert.equal(await page.locator('#comparison .offer textarea').first().inputValue(),'');
    assert.equal(await page.locator('#comparisonTable table').count(),0);
    await page.click('#exitCompare');
    assert.equal(await page.inputValue('#terms'),main);
    await page.click('#viewTerms');
    assert.match(await page.textContent('#documentLines'),/₹8,885/);
  });
}

test('mobile · source disclosure expands for printing and cost exclusions remain visible',async t=>{
  const page = await visit(t,{phone:true});
  const explanation = page.locator('.calculation');
  assert.ok(!await explanation.evaluate(el=>el.open));
  await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
  assert.ok(await page.isVisible('#loanCost small'));
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.ok(!await explanation.evaluate(el=>el.open));
  await page.click('.calculation summary');
  await page.click('#loanCost .costLink');
  assert.ok(await page.isVisible('#reader'));
  await page.click('#exitReader');
  await page.fill('#terms',terms+'\nGST on processing fee: 18%');
  await page.click('#scanOnly');
  assert.ok(await page.isVisible('#loanCost p'));
  assert.match(await page.textContent('#loanCost p'),/GST/);
  assert.match(await page.textContent('.feeMath'),/2% × ₹50,000 = ₹1,000.*Fee cap ₹1,500.*Processing fee ₹1,000/);
});

test('PDF · page pixels, scan regions and zoom follow the selected source',async t=>{
  const page = await visit(t,{document:{
    text:terms, regions:[
      {page:1,start:2,end:3,box:[0.1,0.1,0.6,0.3]},
      {page:2,start:5,end:6,box:[0.2,0.2,0.8,0.7]}
    ]
  }});
  // Generate a real two-page PDF locally. Only the extraction response is mocked.
  const writer = await browser.newPage();
  const pdf = await (async()=>{
    try {
      await writer.setContent('<style>@page{margin:0}body{margin:0}div{height:100vh;break-before:page}</style>'+
        '<div style="background:red">Loan amount</div><div style="background:blue">EMI</div>');
      return await writer.pdf({printBackground:true});
    } finally { await writer.close(); }
  })();
  await page.click('#upload');
  await page.setInputFiles('#dialog input[type=file]',{name:'loan.pdf',mimeType:'application/pdf',buffer:pdf});
  await page.click('#dialog button.black');
  await page.waitForFunction(text=>document.getElementById('terms').value===text,terms);
  await page.click('#scanOnly');
  assert.ok(!await page.isVisible('#loanCost .rates'));
  await page.locator('.verifyRow').first().click();
  const canvas = page.locator('#original canvas');
  const pixel = ()=>canvas.evaluate(el=>Array.from(el.getContext('2d').getImageData(30,300,1,1).data));
  assert.deepEqual(await pixel(),[255,0,0,255]);
  const width = (await canvas.boundingBox()).width;
  await page.selectOption('#readerZoom','2');
  assert.ok(Math.abs((await canvas.boundingBox()).width/width-2)<0.05);
  await page.selectOption('#readerPage','1');
  assert.deepEqual(await pixel(),[0,0,255,255]);
  assert.equal(await page.getAttribute('#original .region.active','aria-label'),'EMI ₹4,500');
  await page.click('#exitReader');
  await page.click('#loanCost button.black');
  assert.equal(await page.textContent('#loanCost .figures strong'),'₹49,000');
  await page.click('#viewTerms');
  await page.fill('#findLine','4,500');
  await page.click('#editLine');
  assert.equal(await selectedText(page.locator('#terms')),'EMI ₹4,500');
  await page.keyboard.insertText('EMI ₹4,510');
  await page.click('#scanOnly');
  assert.ok(await page.isVisible('#loanCost .verifyFields'));
  assert.ok(!await page.isVisible('#loanCost .rates'));
  await page.locator('.verifyRow').first().click();
  assert.match(await page.textContent('#readerNote'),/Text edited/);
  await canvas.waitFor();
  assert.equal(await page.locator('#original .region').count(),0);
  await page.click('#exitReader');

  // Replacing the whole document must detach the old scan.
  await page.fill('#terms','Loan amount ₹30,000\nProcessing fee ₹250\nEMI ₹3,000\nTenure 12 months');
  await page.click('#scanOnly');
  await page.click('#viewTerms');
  assert.ok(!await page.isVisible('#original'));
  assert.ok(!await page.isVisible('#readerZoom'));
});
