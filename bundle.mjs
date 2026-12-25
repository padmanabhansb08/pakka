// Build a single offline demo without an API key, server code or dependencies.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const load = f => readFile(new URL('./public/'+f,import.meta.url),'utf8');
const [html, css, core, app] = await Promise.all(['index.html','style.css','core.mjs','app.mjs'].map(load));
const script = core.replace(/^export /gm,'') + '\n' + app.replace(/^import .*?;\r?\n/m,'');
const output = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>'+css+'</style>')
  .replace('<script type="module" src="app.mjs"></script>', () => '<script type="module">const offlineOnly = true;\n'+script+'</script>');
if (output.includes('src="app.mjs"') || output.includes('href="style.css"')) throw Error('Missing bundle hook');
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/Bareeki.html', output);
