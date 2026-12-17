// Unofficial Tizen 5.0 port, 2026-12-17. Only loaded in the legacy widget.
// The core-js prelude is imported before libraries that read globalThis.
import "core-js/actual/global-this.js";
import "core-js/actual/queue-microtask.js";
import "core-js/actual/array/flat.js";
import "core-js/actual/array/flat-map.js";
import "core-js/actual/array/at.js";
import "core-js/actual/string/trim-end.js";
import "core-js/actual/string/trim-start.js";
import "core-js/actual/string/match-all.js";
import "core-js/actual/string/replace-all.js";
import "core-js/actual/object/from-entries.js";
import "core-js/actual/object/has-own.js";
import "core-js/actual/promise/finally.js";
import "core-js/actual/promise/all-settled.js";
import "abortcontroller-polyfill/dist/polyfill-patch-fetch.js";
import "wicg-inert/dist/inert.esm.js";
import Resize from "resize-observer-polyfill";
import "@formatjs/intl-locale/polyfill.js";
import { languageNames, pluralFunctions, relations } from "generated-legacy-data";
if (!window.ResizeObserver) window.ResizeObserver = Resize;
if (!Element.prototype.toggleAttribute) {
    Element.prototype.toggleAttribute = function (name, force) {
        const next = arguments.length > 1 ? !!force : !this.hasAttribute(name);
        if (next) { if (!this.hasAttribute(name)) this.setAttribute(name, ""); }
        else this.removeAttribute(name);
        return next;
    };
}
for (const proto of [Element.prototype, DocumentFragment.prototype, Document.prototype]) {
    if (!proto.replaceChildren) Object.defineProperty(proto, "replaceChildren", {configurable:true,writable:true,value:function (...nodes) {
        const f = document.createDocumentFragment();
        f.append(...nodes);
        while (this.firstChild) this.removeChild(this.firstChild);
        this.appendChild(f);
    }});
}
// Auger uses cardinal plurals only. Keep the CLDR selectors for all shipped languages.
function primary(tag) { return String(Array.isArray(tag) ? tag[0] : tag).split("-")[0].toLowerCase(); }
if (!Intl.PluralRules) Intl.PluralRules = class {
    constructor(tag) { const code = primary(tag); this.rule = Object.hasOwn(pluralFunctions,code) ? pluralFunctions[code] : pluralFunctions.en; }
    select(n) { return this.rule(Math.abs(n),false); }
};
if (!Intl.DisplayNames) Intl.DisplayNames = class {
    constructor(tags) { this.table = languageNames[primary(tags)] || languageNames.en; }
    of(code) { const key = primary(code); return Object.hasOwn(this.table,key) ? this.table[key] : String(code); }
};
// Map the handful of CSS relational selectors in this version to attributes.
// Batch DOM changes, rechecking only a component containing a relevant mutation.
const bySubject = new Map();
for (const [name,subject,targets] of relations) {
    if (!bySubject.has(subject)) bySubject.set(subject, []);
    bySubject.get(subject).push([name, targets]);
}
const subjectSelector = [...bySubject.keys()].join(",");
function update(el) {
    for (const [subject,checks] of bySubject) {
        if (!el.matches(subject)) continue;
        for (const [name, targets] of checks) {
            const active = targets.some(([kind,s]) => {
                if (kind === "+") return !!el.nextElementSibling && el.nextElementSibling.matches(s);
                if (kind === ">") return Array.prototype.some.call(el.children, child => child.matches(s));
                return !!el.querySelector(s);
            });
            if (el.hasAttribute(name) !== active) el.toggleAttribute(name,active);
        }
    }
}
function parents(el, set) {
    while (el && el.nodeType === 1) {
        if (el.matches(subjectSelector)) set.add(el);
        el = el.parentElement;
    }
}
function tree(el,set) {
    if (el.nodeType !== 1) return;
    if (el.matches(subjectSelector)) set.add(el);
    for (const child of el.querySelectorAll(subjectSelector)) set.add(child);
}
if (relations.length) {
    const root = document.getElementById('screen');
    const observer = new MutationObserver(records => {
        const pending = new Set();
        for (const r of records) {
            if (!r.target.isConnected) continue;
            parents(r.target,pending);
            if (r.type === "childList") {
                for (const n of r.addedNodes) if (n.isConnected) tree(n,pending);
                if (r.previousSibling && r.previousSibling.nodeType === 1) pending.add(r.previousSibling);
            } else if (r.target.previousElementSibling) pending.add(r.target.previousElementSibling);
        }
        pending.forEach(update);
    });
    observer.observe(root, {subtree:true,childList:true,attributes:true,attributeFilter:["class","data-focus"]});
    const focus = event => {
        const pending = new Set();
        parents(event.target,pending);
        pending.forEach(update);
    };
    root.addEventListener("focusin",focus);
    root.addEventListener("focusout",focus);
}
