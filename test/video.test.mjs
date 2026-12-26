import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makeServer } from '../server.mjs';

test('the demo video plays from the app, whole or in parts', async () => {
  const file = await readFile(new URL('../docs/demo.mp4', import.meta.url));
  const server = makeServer('', {});
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const get = async range => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + '/demo.mp4', { headers:range ? { range } : {} });
    return { status:r.status, type:r.headers.get('content-type'), range:r.headers.get('content-range'), body:Buffer.from(await r.arrayBuffer()) };
  };
  const all = await get();
  assert.equal(all.status, 200);
  assert.equal(all.type, 'video/mp4');
  assert.ok(all.body.equals(file));
  for (const [asked, from, to] of [['bytes=0-1', 0, 1], ['bytes=100-', 100, file.length - 1], ['bytes=-10', file.length - 10, file.length - 1]]) {
    const part = await get(asked);
    assert.equal(part.status, 206, asked);
    assert.equal(part.range, 'bytes ' + from + '-' + to + '/' + file.length, asked);
    assert.ok(part.body.equals(file.subarray(from, to + 1)), asked);
  }
  assert.equal((await get('bytes=' + file.length + '-')).status, 416);
  server.close();
});
