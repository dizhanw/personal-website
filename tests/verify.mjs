import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source = fs.readFileSync('app.js', 'utf8');
const dictionary = fs.readFileSync('translations.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const dictContext = {window:{}};
vm.runInNewContext(dictionary, dictContext);
const dictionaries = dictContext.window.portfolioTranslations;
const keys = Object.keys(dictionaries.kk).sort();
for (const locale of ['kk','ru','en']) {
  assert.deepEqual(Object.keys(dictionaries[locale]).sort(), keys);
  for (const value of Object.values(dictionaries[locale])) {
    assert.equal(typeof value, 'string');
    assert.ok(value.trim());
    assert.ok(!/lorem|placeholder|\[|\]/i.test(value));
  }
}
const textKeys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m=>m[1]);
const labelKeys = [...html.matchAll(/data-i18n-label="([^"]+)"/g)].map(m=>m[1]);
for (const key of [...textKeys,...labelKeys]) assert.ok(keys.includes(key), key);
function setup(saved, blocked=false) {
  const texts=textKeys.map(key=>({dataset:{i18n:key},textContent:''}));
  const labels=labelKeys.map(key=>({dataset:{i18nLabel:key},setAttribute(name,value){this[name]=value;}}));
  const buttons=['kk','ru','en'].map(locale=>({dataset:{language:locale},setAttribute(name,value){this[name]=value;},addEventListener(name,handler){this.click=handler;}}));
  const status={textContent:''};
  const root={classList:{add(){},remove(){}},offsetHeight:100};
  const meta={};
  const store=new Map(saved === undefined ? [] : [['portfolio.language',saved]]);
  const window={portfolioTranslations:dictionaries,scrollX:0,scrollY:240,scrollTo(position){assert.equal(position.top,240);assert.equal(position.behavior,'instant');}};
  const document={documentElement:root,querySelectorAll(selector){return selector==='[data-language]'?buttons:selector==='[data-i18n]'?texts:labels;},querySelector(){return meta;},getElementById(){return status;}};
  const localStorage={getItem(key){if(blocked)throw Error('blocked');return store.get(key)??null;},setItem(key,value){if(blocked)throw Error('blocked');store.set(key,value);}};
  vm.runInNewContext(source,{window,document,localStorage});
  return {root,document,buttons,texts,labels,status,store};
}
for (const [saved,expected] of [[undefined,'kk'],['invalid','kk'],['__proto__','kk'],['ru','ru'],['en','en']]) {
  const state=setup(saved);
  assert.equal(state.root.lang,expected);
  for (const button of state.buttons) {
    button.click();
    const lang=button.dataset.language;
    assert.equal(state.root.lang,lang);
    assert.equal(state.document.title,dictionaries[lang].title);
    assert.equal(state.store.get('portfolio.language'),lang);
    for(const element of state.texts) assert.equal(element.textContent,dictionaries[lang][element.dataset.i18n]);
    for(const element of state.labels) assert.equal(element['aria-label'],dictionaries[lang][element.dataset.i18nLabel]);
    assert.equal(button['aria-pressed'],'true');
  }
}
const blocked=setup(undefined,true);
assert.equal(blocked.root.lang,'kk');
blocked.buttons[2].click();
assert.equal(blocked.root.lang,'en');
assert.equal(blocked.status.textContent,dictionaries.en.changed);
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length);
for (const [,href] of html.matchAll(/href="([^"]+)"/g)) {
  if(href.startsWith('#')) assert.ok(ids.includes(href.slice(1)),href);
  else if(!href.startsWith('data:')) assert.ok(fs.existsSync(href),href);
}
for(const [,src] of html.matchAll(/src="([^"]+)"/g)) assert.ok(fs.existsSync(src));
assert.equal((html.match(/<h1\b/g)||[]).length,1);
assert.ok(!/innerHTML|eval\(|document\.cookie/.test(source));
const files=['index.html','styles.css','app.js','translations.js'];
const bytes=files.reduce((sum,file)=>sum+fs.statSync(file).size,0);
assert.ok(bytes<500000);
console.log(`PASS: three-locale key/content parity; missing/invalid/saved/blocked storage; language/title/ARIA updates; locale-only persistence; viewport restoration calls; anchors/assets; one h1. Runtime size: ${bytes} bytes.`);
function luminance(hex){return hex.match(/\w\w/g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);}
for(const ink of ['172b24','526259','205e45']) {
 const contrast=(luminance('fafbf9')+.05)/(luminance(ink)+.05);
 assert.ok(contrast>=4.5);
 console.log(`Contrast #${ink} on #fafbf9: ${contrast.toFixed(2)}:1`);
}
