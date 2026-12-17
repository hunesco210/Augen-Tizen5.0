// Unofficial build for Tizen 5.0, 2026-12-17.
import { build, transform } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import rewrite from 'regexpu-core';
import { styles } from './styles.mjs';
import { packagedLanguages } from '../catalog-files.ts';
const read = path => readFileSync(path,'utf8');
export const regexPlugin = {
    name:'tizen5-regex',
    setup(b) {
        b.onLoad({filter:/[\\/](trackLabels|audiobookDetail|subtitleAppearance)\.ts$/},({path})=>{
            const contents=read(path).replace(/\/([^\/\n]*?\\p\{[^\/\n]*?)\/(gu|u)/g,(_full,re,flags)=>{
                const compatible=rewrite(re,flags,{unicodePropertyEscapes:'transform'});
                return '/'+compatible+'/'+flags;
            });
            if (contents.includes('\\p{')) throw Error('Unconverted regular expression: '+path);
            return {contents,loader:'ts'};
        });
    }
};
async function data(relations) {
    const tags=['en',...packagedLanguages()];
    const langs=[...new Set(tags.map(t=>t.split('-')[0]))];
    const mediaCodes=[...new Set([...langs,...'af am az be bg bn bs ca cy el et eu fa ga gl gu he hi hu hy id is ka kk km kn ku lt lv mk ml mn mr ms mt my ne no pa ro si sk sl sq sr sw ta te th tl ur uz vi yue'.split(' ')])];
    const languageNames={}, fns=[];
    for (const code of langs) {
        const dn=new Intl.DisplayNames([code==='pt'?'pt-BR':code],{type:'language'});
        languageNames[code]=Object.fromEntries(mediaCodes.map(t=>[t,dn.of(t)]));
        // Only load FormatJS locale data. The current full library requires BigInt.
        await import('@formatjs/intl-pluralrules/locale-data/'+code+'.js');
        const item=globalThis.__FORMATJS_PLURALRULES_DATA__.find(d=>d.locale===code);
        fns.push(JSON.stringify(code)+':'+item.data.fn.toString());
    }
    return 'export const languageNames='+JSON.stringify(languageNames)+',pluralFunctions={'+fns.join(',')+'},relations='+JSON.stringify(relations)+';';
}
export async function finish(root,out) {
    const update=(name,fn)=>writeFileSync(join(out,name),fn(read(join(out,name))));
    update('config.xml',s=>s.replace('io.github.artic0din.auger','io.github.artic0din.auger.legacy5').replaceAll('AugerTv001','AugerTv050').replace('required_version="8.0"','required_version="5.0"').replace('<name>Auger</name>','<name>Auger 5</name>'));
    update('index.html',s=>s.replace('<title>Auger</title>','<title>Auger 5</title>').replace('<link rel="stylesheet"', '<link id="inert-style" rel="stylesheet"').replace('<script src="js/main.js">','<script src="js/compat.js"></script>\n    <script src="js/main.js">'));
    const {css,relations}=styles(read(join(out,'js/main.css')));
    writeFileSync(join(out,'js/main.css'),css);
    const generated=await data(relations);
    const result=await build({
        entryPoints:[join(root,'scripts/tizen5/runtime.js')], format:'iife',bundle:true, target:'chrome63',
        outfile:join(out,'js/compat.js'),metafile:true,logLevel:'info',
        plugins:[{name:'legacy-data',setup(b){
            b.onResolve({filter:/^generated-legacy-data$/},()=>({path:'legacy',namespace:'virtual'}));
            b.onLoad({filter:/.*/,namespace:'virtual'},()=>({contents:generated,loader:'js'}));
        }}]
    });
    for (const file of readdirSync(join(out,'catalog'))) {
        const path=join(out,'catalog',file);
        const {code}=await transform(read(path),{target:'chrome63',charset:'utf8'});
        writeFileSync(path,code.replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029'));
    }
    const libs=new Set(['@formatjs/intl-pluralrules']);
    for (const p of Object.keys(result.metafile.inputs)) {
        const name=p.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1];
        if(name) libs.add(name);
    }
    let notices='Auger 5 - unofficial compatibility build for Tizen 5.0 (2026-12-17).\nSource base: threadalus/Auger-Tizen 87f6bb1143ae88b653b5f38bfea16733c0794eb6.\nModified code and original license supplied in the matching source archive.\n';
    for(const name of [...libs].sort()){
        const dir=join(root,'node_modules',name),file=readdirSync(dir).find(f=>/^LICENSE(\.md|\.txt)?$/i.test(f));
        if(!file) throw Error('No license '+name);
        notices+='\n'+name+' '+JSON.parse(read(join(dir,'package.json'))).version+'\n'+read(join(dir,file))+'\n';
    }
    writeFileSync(join(out,'TIZEN5-NOTICES.txt'),notices);
    for (const name of ['LICENSE','PLATFORM-EXCEPTION.md']) copyFileSync(join(root,name),join(out,name));
    console.log('Converted',relations.length,'relational selectors and',packagedLanguages().length,'translation scripts.');
}
