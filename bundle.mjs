// Build a single offline demo without an API key, server code or dependencies.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild-wasm';

const root = new URL('./',import.meta.url);
const [html, css, result] = await Promise.all([
  readFile(new URL('public/index.html',root),'utf8'),
  readFile(new URL('public/style.css',root),'utf8'),
  build({
    entryPoints:[fileURLToPath(new URL('public/app.mjs',root))],
    bundle:true, format:'esm', platform:'browser', write:false, charset:'utf8',
    define:{offlineOnly:'true'}, external:['./pdf.mjs']
  })
]);

function inline(html, hook, content) {
  if (!html.includes(hook)) throw Error('Missing demo template element: '+hook);
  return html.replace(hook,()=>content);
}

const styled = inline(html,'<link rel="stylesheet" href="style.css">','<style>'+css+'</style>');
const output = inline(styled,'<script type="module" src="app.mjs"></script>',
  '<script type="module">'+result.outputFiles[0].text+'</script>');
await mkdir(new URL('artifacts/',root),{recursive:true});
await writeFile(new URL('artifacts/Bareeki.html',root), output);
