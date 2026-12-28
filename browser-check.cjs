// Checks the calculator warning, line breaks and written request in the web app and in the standalone file.
// Run with npm run test:browser. All network responses are local or mocked.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const terms='Loan amount ₹48,000. Upfront fee ₹12. EMI ₹4,100 for 12 months.';
(async()=>{
  const {makeServer}=await import(pathToFileURL(resolve('server.mjs')));
  const server=makeServer('',{});
  const live=makeServer('k',{});
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true});
  let failed=0, passed=0;
  try {
    server.listen(0,'127.0.0.1');await once(server,'listening');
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
    live.listen(0,'127.0.0.1');await once(live,'listening');
    for(const width of [320,360,390,412,768,1366]) {
      const page=await browser.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
      for(const lang of ['en','hi','ta']) {
        const title=width+' px '+lang+': nothing sticks out sideways';
        try {
          await page.goto('http://127.0.0.1:'+live.address().port);await page.locator('.result').first().waitFor();
          if(!await page.locator('#mode').evaluate(e=>e.classList.contains('live'))) {
            await page.click('#mode');await page.click('#dialog button.black');await page.selectOption('#example','loan');
          }
          await page.selectOption('#lang',lang);
          await page.evaluate(()=>document.fonts.ready);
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

    // A first-time visitor on a phone can start their own check from the top, and finds the
    // message to the agent before the extra question box.
    const first=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await first.route('**/api/status',r=>r.fulfill({json:{configured:true,startLive:true}}));
    await first.goto('http://127.0.0.1:'+live.address().port);await first.waitForSelector('#mode.live');
    assert.ok((await first.locator('#own').boundingBox()).y<844);
    assert.ok((await first.locator('#writing').boundingBox()).y<(await first.locator('#askBox').boundingBox()).y);
    assert.ok(await first.evaluate(()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect();
      return box('copy').bottom<=box('message').top && box('whatsapp').bottom<=box('message').top;
    }),'sharing actions precede the compact editor');
    assert.match(await first.textContent('#loanCost small'),/from lines 1, 2, 3\./);
    await first.click('#own');
    assert.equal(await first.inputValue('#pitch'),'');
    assert.ok((await first.locator('#pitch').boundingBox()).y<600);
    assert.ok(!await first.isVisible('#own'));
    passed++;console.log('PASS phone: a first-time visitor can start their own check');
    await first.close();

    // What a visitor meets when something goes wrong. Each says what to do next, in one
    // sentence, and what was typed stays.
    const typed=['There is no processing fee at all.','A processing fee of ₹2,000 is deducted upfront.'];
    const failing=async(title,run,setup)=>{
      const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      await context.route('**/api/status',r=>r.fulfill({json:{configured:true,startLive:true}}));
      if(setup) await context.addInitScript(setup);
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      try {
        await page.goto('http://127.0.0.1:'+live.address().port);await page.waitForSelector('#mode.live');
        await page.fill('#pitch',typed[0]);await page.fill('#terms',typed[1]);
        await run(page,context);
        assert.deepEqual([await page.inputValue('#pitch'),await page.inputValue('#terms')],typed,'the typed text is kept');
        assert.deepEqual(errors,[]);
        passed++;console.log('PASS failure:',title);
      } catch(e) {failed++;console.log('FAIL failure:',title,'\n',e.message.slice(0,300));}
      await context.close();
    };
    const says=(page,words)=>page.waitForFunction(words=>new RegExp(words).test(document.getElementById('notice').textContent),words,{timeout:8000})
      .catch(async()=>{throw Error('the notice says: '+await page.textContent('#notice'));});
    const check=page=>page.click('#check');
    await failing('no network',async(page,context)=>{
      await context.setOffline(true);await check(page);
      await says(page,'^Could not reach the server, so check your connection');
    });
    await failing('a stalled check times out and unlocks the form',async page=>{
      await page.route('**/api/check',async route=>{
        await new Promise(resolve=>setTimeout(resolve,400));
        await route.fulfill({json:[]});
      });
      await check(page);
      await says(page,'Request timed out');
      assert.ok(await page.isEnabled('#check'));
      assert.ok(!await page.isVisible('#progress'));
    },()=>{
      const timeout=AbortSignal.timeout.bind(AbortSignal);
      AbortSignal.timeout=ms=>timeout(ms===120000?100:ms);
    });
    await failing('too many requests',async page=>{
      await page.route('**/api/check',r=>r.fulfill({status:429,json:{error:'Too many requests from you, so wait a few minutes and try again.'}}));
      await check(page);await says(page,'wait a few minutes');
    });
    await failing('a host error page while restarting',async page=>{
      await page.route('**/api/check',r=>r.fulfill({status:502,contentType:'text/html',body:'<h1>Bad gateway</h1>'}));
      await check(page);await says(page,'restarting, so wait half a minute');
    });
    await failing('a sleeping server is woken, and the check is sent once',async page=>{
      let asked=0,sent=0;
      await page.route('**/api/status',r=>++asked<3?r.abort():r.fulfill({json:{configured:true,startLive:true}}));
      await page.route('**/api/check',r=>{sent++;return r.fulfill({json:[{claim:typed[0].slice(0,-1),verdict:'contradicted',line:1,quote:typed[1]}]});});
      await check(page);
      await page.locator('#waking').waitFor({state:'visible',timeout:5000});
      assert.equal(await page.textContent('#waking'),'Starting up, about 30 seconds');
      assert.equal(sent,0);
      await page.locator('.result.contradicted').waitFor({timeout:15000});
      assert.equal(sent,1);assert.ok(!await page.isVisible('#waking'));
    });
    await failing('a failed check keeps the report on screen',async page=>{
      await page.selectOption('#example','loan');await page.click('#dialog button.black');await page.locator('#loanCost').waitFor();
      await page.route('**/api/check',r=>r.fulfill({status:502,json:{error:'Sarvam returned 503 on completions, so try again in a minute; nothing you typed was lost.'}}));
      await check(page);await says(page,'try again in a minute');
      assert.ok(await page.isVisible('#loanCost'));assert.equal(await page.locator('.result').count(),3);
      await page.fill('#pitch',typed[0]);await page.fill('#terms',typed[1]);
    });
    await failing('a microphone that is refused',async page=>{
      await page.click('#record');await page.click('#dialog button.black');
      await says(page,'^Allow the microphone in your browser settings');
    },()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('no','NotAllowedError'));});
    await failing('an empty recording is not sent',async page=>{
      let sent=0;
      await page.route('**/api/transcribe',r=>{sent++;return r.fulfill({json:{text:''}});});
      await page.click('#record');await page.click('#dialog button.black');
      await page.locator('#record.recording').waitFor();await page.click('#record');
      await says(page,'^Nothing was recorded, so record again');
      assert.equal(sent,0);
    },()=>{
      navigator.mediaDevices.getUserMedia=async()=>new MediaStream();
      window.MediaRecorder=class {static isTypeSupported(){return true;} start(){this.state='recording';} stop(){this.state='inactive';this.onstop();}};
    });
    await failing('an unreadable photo',async page=>{
      await page.route('**/api/document',r=>r.fulfill({status:422,json:{error:'Some pages were unreadable, so take a sharper photo or paste the complete text.'}}));
      await page.click('#upload');
      await page.setInputFiles('#dialog input[type=file]',{name:'photo.png',mimeType:'image/png',buffer:Buffer.from('not a picture')});
      await page.click('#dialog button.black');
      await says(page,'sharper photo or paste');
      assert.equal(await page.textContent('#retryButton'),'Try the file again');
    });
    await failing('a practice call that is not set up stays hidden',async page=>{
      await page.selectOption('#example','loan');await page.click('#dialog button.black');await page.locator('#writing').waitFor();
      assert.ok(!await page.isVisible('#practise'));
      await page.fill('#pitch',typed[0]);await page.fill('#terms',typed[1]);
    });
    const review=await browser.newPage({viewport:{width:900,height:900},reducedMotion:'reduce'});
    const site='http://127.0.0.1:'+server.address().port;
    await review.route('**/api/status',async route=>{
      await new Promise(resolve=>setTimeout(resolve,2100));
      await route.fulfill({json:{configured:true,startLive:true}});
    });
    await review.goto(site);
    await review.fill('#pitch','My early input');
    await review.waitForResponse('**/api/status');
    await review.waitForLoadState('networkidle');
    assert.equal(await review.inputValue('#pitch'),'My early input');
    await review.unroute('**/api/status');
    await review.reload();
    await review.locator('a.lineTitle').first().click();
    assert.match(await review.locator('#terms').evaluate(field=>
      field.value.slice(field.selectionStart,field.selectionEnd)),/₹2,000/);
    await review.click('#returnToClaim');
    assert.ok(await review.locator('a.lineTitle').first().evaluate(link=>link===document.activeElement));
    await review.click('#expandDraft');
    assert.equal(await review.getAttribute('#expandDraft','aria-expanded'),'true');
    await review.fill('#message','Keep my draft');
    await review.click('#check');
    assert.equal(await review.inputValue('#message'),'Keep my draft');
    await review.fill('#pitch','There’s no processing fee.');
    await review.click('#check');
    assert.ok(await review.isVisible('#draftWarning'));
    await review.click('#regenerate');
    assert.match(await review.inputValue('#message'),/processing fee/);
    await review.reload();
    await review.locator('.result summary').nth(1).click();
    await review.selectOption('#lang','hi');
    assert.equal(await review.locator('.result[open]').count(),2);
    await review.click('#filters .missing');
    await review.setViewportSize({width:390,height:844});
    await review.click('#filters .all');
    assert.equal(await review.locator('.result').count(),3);
    await review.click('#check');
    assert.ok(await review.evaluate(()=>{
      const heading=document.activeElement;
      return heading.id==='reportTitle' && heading.offsetHeight>10 &&
        document.querySelector('.reportHead').getBoundingClientRect().top>=0;
    }));
    await review.click('#own');
    await review.click('#check');
    assert.equal(await review.getAttribute('#pitch','aria-invalid'),'true');
    assert.ok(await review.isVisible('#termsError'));
    assert.equal(await review.evaluate(()=>document.activeElement.id),'pitch');
    await review.keyboard.press('Tab');
    assert.equal(await review.evaluate(()=>document.activeElement.id),'upload');
    await review.close();
    passed++;console.log('PASS startup, drafts, filters and mobile focus');

    const upload=await browser.newPage();
    await upload.route('**/api/status',r=>r.fulfill({json:{configured:true,startLive:true}}));
    await upload.route('**/api/document',r=>r.fulfill({json:{text:typed[1]}}));
    await upload.goto(site);
    await upload.waitForSelector('#mode.live');
    const png=await upload.screenshot({clip:{x:0,y:0,width:8,height:8}});
    await upload.click('#upload');
    await upload.setInputFiles('#dialog input[type=file]',{name:'terms.png',mimeType:'image/png',buffer:png});
    await upload.click('#dialog button.black');
    await upload.waitForSelector('#attachment');
    await upload.focus('#terms');
    await upload.keyboard.press('Control+End');
    await upload.keyboard.type(' Added.');
    const requests=[];
    await upload.route('**/api/check',async route=>{
      requests.push(route.request().postDataJSON());
      if(requests.length===2) await new Promise(resolve=>setTimeout(resolve,350));
      await route.fulfill({json:[{claim:'No processing fee',verdict:'contradicted',line:1,quote:typed[1]}]});
    });
    await upload.click('#check');
    await upload.waitForSelector('.result.contradicted');
    assert.match(requests[0].photo,/^data:image/);
    await upload.fill('#terms','A different document.');
    const [replacement]=await Promise.all([upload.waitForRequest('**/api/check'),upload.click('#check')]);
    assert.ok(!replacement.postDataJSON().photo);
    await upload.fill('#terms','Replacement while waiting.');
    await upload.waitForTimeout(500);
    assert.equal(await upload.locator('.result').count(),0);
    assert.ok(await upload.isEnabled('#check'));
    await upload.close();
    passed++;console.log('PASS photo retention, replacement and stale check');
  } finally {
    live.close();
    server.close();
    await browser.close();
  }
  console.log(passed+' passed, '+failed+' failed');
  process.exitCode=failed?1:0;
})();
