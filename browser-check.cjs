// Checks the calculator warning, line breaks and written request in the web app and in the standalone file.
// Usage: npm run demo, then node browser-check.cjs. Needs Playwright and Chrome, which this project does not install.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const terms='Loan amount ₹48,000. Upfront fee ₹12. EMI ₹4,100 for 12 months.';
(async()=>{
  const {makeServer}=await import(pathToFileURL(resolve('server.mjs')));
  const server=makeServer('',{});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  let failed=0;
  try {
    for(const [name,url] of [['web app','http://127.0.0.1:'+server.address().port],['standalone file',pathToFileURL(resolve('artifacts/Bareeki.html')).href]]) {
      const page=await browser.newPage();
      const check=async(title,run)=>{try{await page.goto(url);await page.locator('.result').first().waitFor();await page.click('#calculator summary');await run();console.log('PASS',name+':',title);}
        catch(e){failed++;console.log('FAIL',name+':',title,'\n',e.message.slice(0,300));}};
      const values=()=>page.locator('#fields input').evaluateAll(list=>list.map(e=>e.value));
      const warned=()=>page.isVisible('#costNote'), note=()=>page.textContent('#costNote span'), teaser=()=>page.textContent('#costTeaser');
      await check('T05 editing other fields keeps the warning about the retained fee',async()=>{
        await page.fill('#fee','1500');await page.fill('#terms',terms);
        assert.deepEqual(await values(),['','1500','','']);
        assert.ok(await warned());assert.match(await note(),/the upfront fee you entered/);
        await page.fill('#principal','48000');assert.ok(await warned());
        await page.fill('#payment','4100');await page.fill('#months','12');
        assert.ok(await warned());assert.equal(await teaser(),'Check the amounts');
        assert.deepEqual((await page.locator('#cost strong').allTextContents()).slice(0,3),['₹46,500','₹49,200','₹2,700']);
        await page.fill('#fee','12');
        assert.ok(!await warned());assert.equal(await teaser(),'₹1,212 cost of borrowing');
      });
      await check('T05 each retained amount is tracked separately',async()=>{
        await page.fill('#fee','1500');await page.fill('#payment','9000');await page.fill('#terms',terms);
        assert.match(await note(),/upfront fee and monthly EMI/);
        await page.fill('#fee','12');assert.ok(await warned());assert.match(await note(),/the monthly EMI you/);assert.doesNotMatch(await note(),/upfront/);
        await page.fill('#payment','4100');assert.ok(!await warned());
      });
      await check('T05 confirming keeps the amounts, and new terms ask again',async()=>{
        await page.fill('#fee','1500');await page.fill('#terms',terms);
        await page.click('#costChecked');
        assert.ok(!await warned());assert.equal((await values())[1],'1500');
        await page.fill('#terms',terms+' Revised.');assert.ok(await warned());assert.equal((await values())[1],'1500');
      });
      await check('T05 sample amounts are cleared and need no warning',async()=>{
        await page.fill('#terms',terms);assert.deepEqual(await values(),['','','','']);assert.ok(!await warned());
      });
      await check('T01 line breaks do not change the result',async()=>{
        for(const gap of [' ','\n']) for(const rest of ['Limited to the first month.','Exclusively for the first month.']) {
          await page.fill('#pitch','Your EMI is ₹8,885'+gap+rest);await page.click('#check');
          assert.deepEqual(await page.locator('.result .tag').allTextContents(),['Needs review']);
        }
      });
      await check('a written request can be edited, opened in WhatsApp and copied',async()=>{
        assert.match(await page.inputValue('#message'),/no processing fee[^]*2\.1 A processing fee of ₹2,000 is deducted upfront\.[^]*free insurance/);
        await page.fill('#message','नमस्ते & ₹2,000?');
        assert.equal(new URL(await page.getAttribute('#whatsapp','href')).searchParams.get('text'),'नमस्ते & ₹2,000?');
        assert.equal(await page.getAttribute('#whatsapp','rel'),'noopener noreferrer');
        await page.click('#copy');assert.match(await page.textContent('#writingNote'),/^Copied/);
        await page.fill('#message','अ'.repeat(1200));assert.ok(!await page.isVisible('#whatsapp'));assert.match(await page.textContent('#writingNote'),/too long/);
        await page.fill('#pitch','EMI is ₹8,885.');assert.ok(!await page.isVisible('#writing'));
        await page.click('#check');assert.deepEqual(await page.locator('.result .tag').allTextContents(),['Supported']);assert.ok(!await page.isVisible('#writing'));
      });
      await page.close();
    }
  } finally {await browser.close();server.close();}
  console.log(failed?failed+' failed':'12 passed, 0 failed');
  process.exitCode=failed?1:0;
})();
