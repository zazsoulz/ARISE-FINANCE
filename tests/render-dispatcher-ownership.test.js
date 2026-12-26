const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

const read=name=>fs.readFileSync(name,'utf8');
const shell=read('app-shell.html');
const loader=read('index.html');
const bootstrap=read('financial-bootstrap.js');
const navigation=read('navigation-compat.js');
const arise=read('arise-v3.js');
const analytics=read('analytics-ui.js');
const settings=read('settings-ui.js');
const product=read('product-ui.js');
const expensesUi=read('expenses-ui.js');
const auth=read('auth-ui.js');

const indexOfSource=source=>loader.indexOf(`./${source}`);

test('compatibility dispatcher remains explicit while screen renderers have external owners',()=>{
  assert.match(shell,/function\s+render\s*\(/,'shell dispatcher is an intentional remaining compatibility boundary');
  for(const name of ['renderTopbar','renderNav','renderHome','renderIncome','renderGoals','renderHistory','renderAnalytics','renderSettings']){
    assert.doesNotMatch(shell,new RegExp(`function\\s+${name}\\s*\\(`),`${name} body must remain outside app-shell.html`);
  }

  for(const page of ['home','income','expenses','goals','history','analytics','settings']){
    assert.match(shell,new RegExp(`\\b${page}:\\s*render[A-Za-z]+\\b`),`dispatcher page mapping missing: ${page}`);
  }
  assert.match(shell,/\$\{renderTopbar\(\)\}/,'dispatcher template must retain topbar contract');
  assert.match(shell,/\$\{renderNav\(\)\}/,'dispatcher template must retain navigation contract');
  assert.match(shell,/bindNav\(\)/,'dispatcher must bind the canonical navigation helper');
});

test('Expenses renderer has one canonical external owner while dispatcher mapping remains compatible',()=>{
  assert.doesNotMatch(shell,/function\s+renderExpenses\s*\(/,'app-shell.html must not own renderExpenses');
  assert.match(shell,/expenses:\s*renderExpenses\b/,'dispatcher must retain the Expenses compatibility mapping');
  assert.match(expensesUi,/function\s+renderExpenses\s*\(/,'expenses-ui.js must own renderExpenses');
  assert.match(expensesUi,/root\.renderExpenses\s*=\s*renderExpenses/,'expenses-ui.js must publish renderExpenses');
  assert.doesNotMatch(arise,/root\.renderExpenses\s*=/,'arise-v3.js must not claim renderExpenses');
  assert.doesNotMatch(product,/root\.renderExpenses\s*=|wrap\(renderExpenses/,'product-ui.js must not replace renderExpenses');
});

test('each extracted canonical screen renderer has an explicit module provider',()=>{
  for(const name of ['renderTopbar','renderNav','renderHome','renderIncome','renderGoals','renderHistory']){
    assert.match(arise,new RegExp(`root\\.${name}\\s*=\\s*function\\s*\\(`),`arise-v3.js must provide ${name}`);
  }
  assert.match(analytics,/root\.renderAnalytics\s*=\s*function\s*\(/,'analytics-ui.js must provide renderAnalytics');
  assert.match(settings,/root\.renderSettings\s*=\s*renderSettings/,'settings-ui.js must provide renderSettings');

  for(const name of ['renderHome','renderHistory','renderIncome','renderGoals','renderAnalytics','renderSettings','renderTopbar','renderNav']){
    assert.match(product,new RegExp(`(?:wrap\\(${JSON.stringify(name)}\\s*,|root\\.${name}\\s*=\\s*function)`),`product-ui.js must retain its documented enhancement/wrapper for ${name}`);
  }
});

test('all renderer providers and enhancers load before financial bootstrap',()=>{
  const ordered=['navigation-compat.js','arise-v3.js','analytics-ui.js','settings-ui.js','product-ui.js','financial-bootstrap.js'];
  const positions=ordered.map(indexOfSource);
  for(let i=0;i<ordered.length;i++){
    assert.ok(positions[i]>=0,`${ordered[i]} missing from production loader`);
    if(i>0)assert.ok(positions[i]>positions[i-1],`${ordered[i]} must load after ${ordered[i-1]}`);
  }
});

test('bootstrap, navigation, auth and settings continue to call the dispatcher contract',()=>{
  assert.match(bootstrap,/if\s*\(\s*state\.account\.registered\s*\)\s*render\(\)/,'authenticated bootstrap must render the active screen');
  assert.match(navigation,/activePage\s*=\s*button\.dataset\.page;\s*render\(\)/,'navigation must redraw the selected page');
  assert.match(auth,/render\(\)/,'auth transitions must retain their render handoff');
  assert.match(settings,/render\(\)/,'settings mutations must retain their render handoff');
  assert.match(arise,/render\(\)/,'canonical navigation actions must retain their render handoff');
});

test('Expenses renderer is externally owned and loaded before bootstrap',()=>{
  assert.doesNotMatch(shell,/function\s+renderExpenses\s*\(/,'app-shell.html must not own the Expenses renderer');
  assert.doesNotMatch(shell,/function\s+expenseRow\s*\(/,'app-shell.html must not own the Expenses row renderer');
  assert.match(expensesUi,/function\s+renderExpenses\s*\(/,'expenses-ui.js must provide the page renderer');
  assert.match(expensesUi,/function\s+expenseRow\s*\(/,'expenses-ui.js must provide the row renderer');
  assert.match(expensesUi,/root\.renderExpenses\s*=\s*renderExpenses/,'external renderer must publish the compatibility provider');
  assert.match(shell,/expenses:\s*renderExpenses\b/,'dispatcher mapping must remain unchanged');
  assert.ok(indexOfSource('expenses-ui.js')<indexOfSource('financial-bootstrap.js'),'Expenses provider must load before bootstrap');
});

test('legacy render dispatcher preserves mount, route fallback and post-render binding order',()=>{
  const match=shell.match(/function\s+render\s*\(\s*\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(match,'global render dispatcher must remain available as the compatibility entry point');
  const body=match[1];
  const mount=body.indexOf('root.innerHTML');
  const nav=body.indexOf('bindNav()');
  const pageMap=body.indexOf('const pages');
  const selection=body.indexOf('pages[activePage]');
  const invoke=body.indexOf('renderer()');
  const deleteBinding=body.indexOf('bindTransactionDeletes()');
  for(const [name,index] of Object.entries({mount,nav,pageMap,selection,invoke,deleteBinding})){
    assert.ok(index>=0,'dispatcher is missing required step: '+name);
  }
  assert.ok(mount<nav,'root shell must be mounted before navigation binding');
  assert.ok(nav<pageMap,'navigation must be bound before resolving the page renderer');
  assert.ok(pageMap<selection,'page map must exist before active-page lookup');
  assert.ok(selection<invoke,'resolved renderer must be invoked');
  assert.ok(invoke<deleteBinding,'transaction delete handlers must bind after page content is rendered');
  const pageMapSource=body.slice(pageMap,body.indexOf('};',pageMap)+2);
  for(const page of ['home','income','expenses','goals','history','analytics','settings']){
    assert.ok(new RegExp('\\b'+page+':\\s*render[A-Za-z]+\\b').test(pageMapSource),'page map must preserve route: '+page);
  }
  assert.match(body,/pages\[activePage\]\s*\|\|\s*renderHome/,'unknown routes must fall back to Home');
});


test('dynamic shell loader preserves the canonical financial and initialization boundaries',()=>{
  const financialMarker='/* =========================================================\\n   FINANCIAL ENGINE\\n========================================================= */';
  const uiMarker='/* =========================================================\\n   UI\\n========================================================= */';
  const initMarker='/* =========================================================\\n   INITIALIZATION\\n========================================================= */';
  const financialBoundary=loader.indexOf(financialMarker);
  const uiBoundary=loader.indexOf(uiMarker);
  const initBoundary=loader.indexOf(initMarker);
  assert.ok(financialBoundary>=0,'loader must locate the legacy financial-engine boundary');
  assert.ok(uiBoundary>financialBoundary,'UI boundary must follow the financial-engine boundary');
  assert.ok(initBoundary>uiBoundary,'initialization boundary must follow UI providers');
  assert.match(loader,/__ARISE_LEGACY_FINANCIAL_STRIPPED__=true/,'loader must mark the legacy financial engine as stripped');
  assert.match(loader,/Initialization is deferred until the financial runtime is loaded/,'shell initialization must be removed before runtime injection');
});

test('dynamic loader injects classic runtime scripts in dependency order before bootstrap',()=>{
  const runtimeStart=loader.indexOf('const runtime=');
  const runtimeEnd=loader.indexOf(';',loader.indexOf('financial-bootstrap.js',runtimeStart));
  assert.ok(runtimeStart>=0,'dynamic runtime manifest must exist');
  assert.ok(runtimeEnd>runtimeStart,'runtime manifest must terminate after financial bootstrap');
  const manifest=loader.slice(runtimeStart,runtimeEnd);
  const ordered=[
    'currency-engine.js',
    'financial-core.js',
    'financial-runtime.js',
    'navigation-compat.js',
    'arise-v3.js',
    'analytics-ui.js',
    'settings-ui.js',
    'product-ui.js',
    'expenses-ui.js',
    'financial-bootstrap.js'
  ];
  const positions=ordered.map(source=>manifest.indexOf(source));
  for(let i=0;i<ordered.length;i++){
    assert.ok(positions[i]>=0,manifest+' must include '+ordered[i]);
    if(i>0)assert.ok(positions[i]>positions[i-1],ordered[i]+' must follow its runtime dependencies');
  }
  assert.match(manifest,/scriptOpen\+" src=/,'runtime manifest must inject ordinary script elements');
  assert.doesNotMatch(manifest,/type=\\?["']module/,'runtime scripts must retain classic-script semantics');
  assert.match(loader,/document\.open\(\);document\.write\(html\);document\.close\(\)/,'the transformed document must be committed through the existing document-write path');
});

test('dynamic loader keeps financial bootstrap last and does not execute shell initialization twice',()=>{
  const runtimeStart=loader.indexOf('const runtime=');
  const runtimeEnd=loader.indexOf(';',loader.indexOf('financial-bootstrap.js',runtimeStart));
  const manifest=loader.slice(runtimeStart,runtimeEnd);
  assert.ok(manifest.lastIndexOf('financial-bootstrap.js')>manifest.lastIndexOf('expenses-ui.js'),'bootstrap must load after every UI provider');
  assert.match(loader,/html\.slice\(0,initStart\)[\s\S]*html\.slice\(scriptEnd\)/,'original inline initialization block must be removed from the transformed shell');
  assert.match(loader,/Initialization is deferred until the financial runtime is loaded/,'initialization must be owned by the external bootstrap');
});



test('root dispatcher is removed from the transformed shell and provided by app runtime',()=>{
  const runtime=read('app-runtime.js');
  const startMarker='/* =========================================================\\n   PAGE RENDER\\n========================================================= */';
  const endMarker='/* =========================================================\\n   KEYBOARD / ESC\\n========================================================= */';
  assert.match(loader,/dispatcherStartMarker/,'loader must identify the dispatcher boundary');
  assert.match(loader,/dispatcherEndMarker/,'loader must identify the end of the dispatcher boundary');
  assert.match(loader,/html\\.slice\\(0,dispatcherStart\\)[\\s\\S]*html\\.slice\\(dispatcherEnd\\)/,'loader must omit the legacy dispatcher from the transformed shell');
  assert.match(loader,/app-runtime\\.js/,'loader must inject the extracted runtime');
  assert.match(runtime,/root\\.render\\s*=\\s*render/,'extracted runtime must preserve the global render compatibility entry point');
  assert.match(runtime,/const pages\\s*=\\s*\\{/,'extracted runtime must own the route map');
  assert.match(runtime,/pages\\[activePage\\]\\s*\\|\\|\\s*renderHome/,'unknown routes must retain the Home fallback');
  assert.match(runtime,/renderer\\(\\);\\s*bindTransactionDeletes\\(\\);/,'delete handlers must bind after the selected page renderer');
  assert.match(shell,/function\\s+render\\s*\\(/,'legacy shell source must retain the extraction source until the runtime transformation removes it');
  const providers=['expenses-ui.js','app-runtime.js','financial-bootstrap.js'].map(indexOfSource);
  assert.ok(providers.every(position=>position>=0),'Expenses provider, app runtime and bootstrap must all be loaded');
  assert.ok(providers[0]<providers[1]&&providers[1]<providers[2],'app runtime must load after the last screen provider and before bootstrap');
  assert.ok(startMarker.length>0&&endMarker.length>0,'dispatcher boundary markers must remain explicit');
});
