// Build a single offline demo without an API key, server code or dependencies.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const load = f => readFile(new URL('./public/'+f,import.meta.url),'utf8');
const [html, css, core, app, amounts, loan, i18n, call] = await Promise.all(['index.html','style.css','core.mjs','app.mjs','../amounts.mjs','loan.mjs','i18n.mjs','call.mjs'].map(load));
const inline = text => text.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,'');
// These modules keep their own scope, so their private names cannot clash.
const scoped = (text, names) => 'const {' + names + '} = (() => {\n' + inline(text) + '\nreturn {' + names + '};\n})();';
const [insights,viewer,compare,dashboard] = await Promise.all(['insights','viewer','compare','dashboard'].map(name=>load(name+'.mjs')));
const script = [
  scoped(amounts,'read, plain'), inline(core), scoped(loan,'loanStory'), scoped(i18n,'startLanguage'),
  scoped(call,'startCall'), scoped(insights,'scanCharges, impactFor'), scoped(viewer,'createViewer'),
  scoped(compare,'createComparison'), scoped(dashboard,'createDashboard'), inline(app)
].join('\n');
const output = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>'+css+'</style>')
  .replace('<script type="module" src="app.mjs"></script>', () => '<script type="module">const offlineOnly = true;\n'+script+'</script>');
if (output.includes('src="app.mjs"') || output.includes('href="style.css"')) throw Error('Missing bundle hook');
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/Bareeki.html', output);
