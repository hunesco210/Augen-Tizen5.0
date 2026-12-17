// 2026-12-17, compatibility pass for the CSS features absent in M63.
import postcss from 'postcss';
import parseSelector from 'postcss-selector-parser';
function expand(selector, output) {
    let macro;
    selector.walkPseudos(p => {
        if (p.value === ':is' || p.value === ':where') { macro = p; return false; }
    });
    if (!macro) { output.add(selector.toString().trim()); return; }
    for (const option of macro.nodes) {
        const alternative = selector.clone();
        alternative.walkPseudos(p=>{
            if (p.value !== ':is' && p.value !== ':where') return;
            const nodes = option.nodes.map(n => n.clone());
            nodes[0].spaces.before = p.spaces.before;
            p.replaceWith(...nodes);
            return false;
        });
        expand(alternative,output);
    }
}
export function styles(css) {
    const doc = postcss.parse(css);
    const relations = [], names = new Map();
    doc.walkRules(rule => {
        if (!/:(?:where|is|has|not)\(/.test(rule.selector)) return;
        const original = rule.selector.replaceAll(':where(:not([dir=ltr] *))','');
        const parsed = parseSelector().astSync(original);
        parsed.walkPseudos(p=>{
            if (p.value === ':has') {
                let prefix=p.prev();
                while(prefix && prefix.type !== 'class' && prefix.type !== 'combinator') prefix = prefix.prev();
                if (prefix?.type !== 'class') throw new Error('Missing subject: '+original);
                const subject = '.'+prefix.value;
                const targets = p.nodes.map(n=>{
                    const selector = n.toString().trim();
                    return /^[+>]/.test(selector) ? [selector[0],selector.slice(1).trim()] : ['',selector];
                });
                const key = subject+p.toString();
                if (!names.has(key)) {
                    const name='data-aug5-h'+relations.length;
                    names.set(key,name);
                    relations.push([name,subject,targets]);
                }
                p.replaceWith(parseSelector.attribute({attribute:names.get(key)}));
            } else if (p.value === ':not' && p.nodes.length>1) {
                p.replaceWith(...p.nodes.map(n=>parseSelector.pseudo({value:':not',nodes:[n.clone()]})));
            }
        });
        const list = new Set();
        for (const s of parsed.nodes) expand(s,list);
        rule.selector=[...list].join(',\n');
    });
    const gapRules = [];
    doc.walkRules(rule=>{
        const props = Object.fromEntries(rule.nodes.map(n=>[n.prop,n.value]));
        const selector = rule.selector;
        const grid = (props.display||'').includes('grid') || (!props.display && /\.(?:profile-grid|browse-grid|catalog-grid|personal-grid|search-grid)\b/.test(selector));
        const column = props['flex-direction'] ? props['flex-direction'] === 'column' :
            /\.(?:accounts-pane|personal-empty|calendar-failure|watch-party-room-copy|rows-editor-failed|player-ai-menu|player-search-result-copy|details-audio-options)\b/.test(selector);
        for (const n of [...rule.nodes]) {
            if (!['gap','column-gap','row-gap'].includes(n.prop)) continue;
            n.cloneBefore({prop:'grid-'+n.prop});
            if (grid) continue;
            const [vertical,horizontal=vertical] = postcss.list.space(n.value);
            if (n.prop==='row-gap' && !column || n.prop==='column-gap' && column) continue;
            const side = column ? 'margin-top' : '-webkit-margin-start';
            const gap = column ? vertical : horizontal;
            const base = rule.selectors.filter(x=>!x.includes('::'));
            if (base.length) {
                const fallback = postcss.rule({selector:base.map(x=>x+' > :not([hidden]) + :not([hidden])').join(',\n')});
                fallback.append({prop:side,value:gap});
                gapRules.push([rule,fallback]);
            }
        }
    });
    for (const [r,fallback] of gapRules) r.after(fallback);
    doc.walkDecls(n=>{
        const prop=n.prop, val=n.value;
        const emit=(key,v)=>n.cloneBefore({prop:key,value:v});
        const [a,b=a,c=a,d=b] = postcss.list.space(val);
        if(prop==='inset'){
            emit('top',a);emit('right',b);emit('bottom',c);emit('left',d);n.remove();return;
        }
        const logical=/^(margin|padding|inset|border)-(inline|block)(?:-(start|end))?$/.exec(prop);
        if(logical) {
            const [,type,axis,edge]=logical;
            const side = first => {
                const pos = axis==='block' ? (first?'top':'bottom') : (first?'left':'right');
                if(type==='inset') return pos;
                if(axis==='block') return type+'-'+pos;
                return '-webkit-'+type+'-'+(first?'start':'end');
            };
            if(!edge) {emit(side(true),a);emit(side(false),b);n.remove();}
            else n.prop=side(edge==='start');
            return;
        }
        if (prop==='transition') n.value=val.replace(/\btranslate\b|\bscale\b/g,'transform').replaceAll('margin-inline-start','-webkit-margin-start');
        if (prop==='translate') {n.prop='transform';n.value='translateX('+val.replace(/ 0$/,'')+')';}
        if (prop==='scale') {n.prop='transform';n.value='scale('+val+')';}
        if (prop==='overflow' && val==='clip') n.value='hidden';
        if (prop==='overflow-wrap' && val==='anywhere') n.value='break-word';
        if (prop==='--search-row-shift') n.value='0px';
        if (val.includes('clamp(14px')) {n.value='24%';n.cloneAfter({prop:'max-width',value:'64px'});}
        if (prop==='transform' && val.includes('translateY(max(')) n.value='translateY(3px)';
        if (prop==='aspect-ratio') {n.prop='height';n.value='var(--card-art-height, 220px)';}
        if (prop==='font-weight' && n.parent.name==='font-face') n.value='400';
        if ((prop==='align-items'||prop==='justify-content'||prop==='align-content')&&val==='start') n.value='flex-start';
        if (prop==='container-type') n.remove();
    });
    const extra = '\n[inert]{pointer-events:none;cursor:default}[inert],[inert] *{-webkit-user-select:none;user-select:none}\n';
    return {css:doc.toString()+extra,relations};
}
