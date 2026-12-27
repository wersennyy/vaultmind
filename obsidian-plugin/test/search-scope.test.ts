import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

async function fixture(rows: {path:string; tags?:unknown; missing?:boolean}[], excluded: string[] = []) {
  const output = await build({entryPoints:[fileURLToPath(new URL('../src/search-scope.ts',import.meta.url))],bundle:true,format:'cjs',platform:'node',write:false,
    plugins:[{name:'tags',setup(b){b.onResolve({filter:/^obsidian$/},()=>({path:'host',namespace:'fake'}));b.onLoad({filter:/.*/,namespace:'fake'},()=>({contents:'export const getAllTags = cache => cache.raw;'}));}}]});
  const module:any={exports:{}};vm.runInNewContext(output.outputFiles[0].text,{module,exports:module.exports});
  const reads:string[]=[];
  const app:any={vault:{getFileByPath:(path:string)=>rows.some(r=>r.path===path&&!r.missing)?{path}:null},metadataCache:{getFileCache:(f:{path:string})=>{
    reads.push(f.path);const row=rows.find(r=>r.path===f.path)!;return row.tags===undefined?null:{raw:row.tags};
  }}};
  const index:any={chunks:rows.map(r=>({path:r.path}))};
  const catalog=module.exports.searchCatalog(app,index,(path:string)=>!excluded.some(p=>path===p||path.startsWith(p+'/')));
  return {api:module.exports,catalog,reads};
}
const paths=(api:any,catalog:any,folder:any,tag:string|null=null)=>[...api.scopedPaths(catalog,{folder,tag})];

test('catalog never inspects excluded, invalid or missing files',async()=>{
  const {catalog,reads}=await fixture([{path:'A.md',tags:[]},{path:'Private/A.md',tags:['#secret']},{path:'.obsidian/A.md',tags:[]},{path:'../A.md',tags:[]},{path:'Gone.md',missing:true,tags:[]}],['Private']);
  assert.deepEqual(reads,['A.md']);assert.equal(catalog.files.length,1);assert.equal(catalog.tags.length,0);
});
test('folders use exact boundaries, preserve case and distinguish root',async()=>{
  const {api,catalog}=await fixture([{path:'Work/A.md',tags:[]},{path:'Work/Sub/B.md',tags:[]},{path:'Work-other/C.md',tags:[]},{path:'work/D.md',tags:[]},{path:'Root.md',tags:[]}]);
  assert.deepEqual(paths(api,catalog,{kind:'folder',path:'Work'}),['Work/A.md','Work/Sub/B.md']);
  assert.deepEqual(paths(api,catalog,{kind:'root'}),['Root.md']);
  assert.equal(paths(api,catalog,{kind:'folder',path:'../Work'}).length,0);
});
test('tags support case-insensitive hierarchy and combine with folder scope',async()=>{
  const {api,catalog}=await fixture([{path:'Учёба/A.md',tags:['#Project/Notes','#тест📝']},{path:'Work/B.md',tags:['#projected']},{path:'Work/C.md',tags:['#PROJECT']}]);
  assert.deepEqual(paths(api,catalog,{kind:'all'},'#project'),['Work/C.md','Учёба/A.md']);
  assert.deepEqual(paths(api,catalog,{kind:'folder',path:'Учёба'},'#PROJECT'),['Учёба/A.md']);
  assert.equal(paths(api,catalog,{kind:'all'},'#тест📝').length,1);
  assert.ok([...api.tagOptions(catalog.tags)].some(t=>String(t).toLowerCase()==='#project'));
});
test('unknown and malformed metadata cannot match a tag but ordinary search remains usable',async()=>{
  const rows=[undefined,null,[],['#ok'],[42],{},Array(1025).fill('#ok')].map((tags,i)=>({path:`${i}.md`,tags}));
  const {api,catalog}=await fixture(rows);
  assert.equal(catalog.unknown,4);assert.equal(paths(api,catalog,{kind:'all'}).length,7);
  assert.deepEqual(paths(api,catalog,{kind:'all'},'#ok'),['3.md']);
});
test('tag validation rejects controls and malformed values without treating them as regexes',async()=>{
  const {api}=await fixture([]);
  for(const x of [null,12,'#','##a','#a b','#a//b','#a\x1b','#a\x9b','#'+'a'.repeat(300)])assert.equal(api.validTag(x),false);
  assert.equal(api.validTag('#<img>'),true,'markup stays literal text, never an HTML instruction');
});
