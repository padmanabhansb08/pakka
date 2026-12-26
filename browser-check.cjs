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
  let failed=0, passed=0;
  try {
    for(const [name,url] of [['web app','http://127.0.0.1:'+server.address().port],['standalone file',pathToFileURL(resolve('artifacts/Bareeki.html')).href]]) {
      const page=await browser.newPage();
      const check=async(title,run)=>{try{await page.goto(url);await page.locator('.result').first().waitFor();await page.click('#calculator summary');await run();passed++;console.log('PASS',name+':',title);}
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
        await page.click('#copy');await page.waitForFunction(()=>/^Copied/.test(document.getElementById('writingNote').textContent),null,{timeout:5000});
        await page.fill('#message','अ'.repeat(1200));assert.ok(!await page.isVisible('#whatsapp'));assert.match(await page.textContent('#writingNote'),/too long/);
        await page.fill('#pitch','EMI is ₹8,885.');assert.ok(!await page.isVisible('#writing'));
        await page.click('#check');assert.deepEqual(await page.locator('.result .tag').allTextContents(),['Supported']);assert.ok(!await page.isVisible('#writing'));
      });
      await page.close();
    }
    // Nothing may stick out of the page column, on any phone width, in any interface language.
    // The stand-in service turns Sarvam mode on, so the live-only buttons are measured too.
    const live=makeServer('k',{});
    live.listen(0,'127.0.0.1');await once(live,'listening');
    for(const width of [320,360,390,412,768,1366]) {
      const page=await browser.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
      for(const lang of ['en','hi','ta']) {
        const title=width+' px '+lang+': nothing sticks out sideways';
        try {
          await page.goto('http://127.0.0.1:'+live.address().port);await page.locator('.result').first().waitFor();
          if(!await page.locator('#mode').evaluate(e=>e.classList.contains('live'))) {
            await page.click('#mode');await page.click('#dialog button.black');await page.selectOption('#example','loan');
          }
          await page.selectOption('#lang',lang);await page.waitForTimeout(300);
          // The answer is on the first screen of a phone: the rupee card and the first red promise.
          if(width<500) {
            const low=await page.evaluate(()=>{scrollTo(0,0);return Math.max(...['#loanCost','.result.contradicted .claim'].map(s=>document.querySelector(s).getBoundingClientRect().bottom));});
            assert.ok(low<=844,'the first red promise ends at '+low+' px');
          }
          // An open card has two buttons at most, and the model notes stay closed.
          assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.result')].map(card=>{const was=card.open;card.open=true;
            const bad=[...card.querySelectorAll('button')].filter(b=>b.getClientRects().length).length>2||!!card.querySelector('details[open]')||card.querySelectorAll('.how').length!==1;card.open=was;return bad;})),[false,false,false]);
          await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
          const found=await page.evaluate(width=>{
            const column=document.querySelector('.workspace').getBoundingClientRect();
            return {page:document.documentElement.scrollWidth,left:column.left,right:width-column.right,
              out:[...document.querySelectorAll('main *')].filter(e=>e.getClientRects().length&&!e.closest('svg')&&getComputedStyle(e).position!=='absolute'&&e.getBoundingClientRect().right>column.right+1)
                .slice(0,5).map(e=>e.tagName+(e.id?'#'+e.id:'.'+e.className))};
          },width);
          assert.ok(found.page<=width,'page is '+found.page+' px wide');
          assert.ok(Math.abs(found.left-found.right)<=1,'margins '+found.left+' and '+found.right);
          assert.deepEqual(found.out,[]);
          passed++;
        } catch(e){failed++;console.log('FAIL',title,'\n',e.message.slice(0,300));}
      }
      await page.close();
    }
    const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    try {
      await phone.goto('http://127.0.0.1:'+live.address().port);await phone.locator('.result').first().waitFor();
      const order=()=>phone.evaluate(()=>[...document.querySelector('.workspace').children].map(e=>e.className).join());
      assert.equal(await order(),'right,left');
      // Typing clears the report, which moves below. The box being typed in does not jump.
      // Scrolled so the box is near the top, as it is with a phone keyboard open.
      await phone.evaluate(()=>document.getElementById('pitch').scrollIntoView());await phone.focus('#pitch');
      const top=()=>phone.evaluate(()=>document.getElementById('pitch').getBoundingClientRect().top);
      const before=await top();
      await phone.keyboard.press('End');await phone.keyboard.type(' No fee.');
      assert.equal(await order(),'left,right');
      assert.ok(Math.abs(await top()-before)<=2,'the pitch box moved by '+(await top()-before));
      assert.equal(await phone.evaluate(()=>document.activeElement.id),'pitch');
      await phone.click('#check');await phone.locator('.result').first().waitFor();
      assert.equal(await order(),'right,left');
      passed++;console.log('PASS phone: the report moves above the inputs and typing stays put');
    } catch(e) {failed++;console.log('FAIL phone: report order\n',e.message.slice(0,300));}
    await phone.close();
    live.close();
  } finally {await browser.close();server.close();}
  console.log(passed+' passed, '+failed+' failed');
  process.exitCode=failed?1:0;
})();
