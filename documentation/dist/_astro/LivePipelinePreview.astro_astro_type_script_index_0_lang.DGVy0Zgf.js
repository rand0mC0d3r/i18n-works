var e={en:{greeting:`Hello Ada`,save:`Save`,tooltip:`Save the current document`,filesOne:`1 file`,filesOther:e=>`${e} files`,pluralExpr:'count === 1 ? "1 file" : `${count} files`',catalogueFiles:`{count, plural, one {# file} other {# files}}`},de:{greeting:`Hallo Ada`,save:`Speichern`,tooltip:`Dokument speichern`,filesOne:`1 Datei`,filesOther:e=>`${e} Dateien`,pluralExpr:'count === 1 ? "1 Datei" : `${count} Dateien`',catalogueFiles:`{count, plural, one {# Datei} other {# Dateien}}`},fr:{greeting:`Bonjour Ada`,save:`Enregistrer`,tooltip:`Enregistrer le document actuel`,filesOne:`1 fichier`,filesOther:e=>`${e} fichiers`,pluralExpr:"count <= 1 ? `${count} fichier` : `${count} fichiers`",catalogueFiles:`{count, plural, one {# fichier} other {# fichiers}}`},es:{greeting:`Hola Ada`,save:`Guardar`,tooltip:`Guardar el documento actual`,filesOne:`1 archivo`,filesOther:e=>`${e} archivos`,pluralExpr:'count === 1 ? "1 archivo" : `${count} archivos`',catalogueFiles:`{count, plural, one {# archivo} other {# archivos}}`},ja:{greeting:`こんにちは、Ada`,save:`保存`,tooltip:`現在のドキュメントを保存`,filesOne:`1 件のファイル`,filesOther:e=>`${e} 件のファイル`,pluralExpr:"`${count} 件のファイル`",catalogueFiles:`{count, plural, other {# 件のファイル}}`}};function t(t,n){let r=e[t];return t===`fr`?n<=1?`${n} fichier`:`${n} fichiers`:t===`ja`?r.filesOther(n):n===1?r.filesOne:r.filesOther(n)}function n(t,n){let r=e[t];return n===`build`?{badge:`Build output`,file:`dist/${t}/Toolbar.js`,code:`// dist/${t}/Toolbar.js — delivery: "build" (zero runtime catalogue)
import { t, tt } from "virtual:i18n-works";

export function Toolbar({ count }: { count: number }) {
  return (
    <header>
      <span>{${JSON.stringify(r.greeting)}}</span>
      <span>{${r.pluralExpr}}</span>
      <button title={${JSON.stringify(r.tooltip)}}>
        {${JSON.stringify(r.save)}}
      </button>
    </header>
  );
}`,summaryHtml:`Compiled for <code>${t}</code> · 0 B catalogue shipped`}:{badge:`Runtime output`,file:`dist/Toolbar.js + locales/*.json`,code:`import { lookup as __i18nWorksT } from "virtual:i18n-works";
import { t, tt } from "virtual:i18n-works";

export function Toolbar({ count }: { count: number }) {
  return (
    <header>
      <span>{__i18nWorksT("msg_a1", "Hello {name}", { name: "Ada" })}</span>
      <span>{__i18nWorksT("msg_a2", "{count} files", { count })}</span>
      <button title={__i18nWorksT("msg_a3", "Save the current document")}>
        {__i18nWorksT("msg_a4", "Save")}
      </button>
    </header>
  );
}

${t===`en`?`// Source locale ("en") uses the embedded fallbacks directly`:`// .i18n-works/locales/${t}.json (loaded on demand)
// {
//   "msg_a1": ${JSON.stringify(r.greeting.replace(`Ada`,`{name}`))},
//   "msg_a2": ${JSON.stringify(r.catalogueFiles)},
//   "msg_a3": ${JSON.stringify(r.tooltip)},
//   "msg_a4": ${JSON.stringify(r.save)}
// }`}`,summaryHtml:t===`en`?`Single bundle · source <code>en</code> fallback embedded`:`Single bundle · loads <code>${t}.json</code> on demand`}}var r=class extends HTMLElement{locale=`de`;delivery=`build`;count=3;connectedCallback(){this.addEventListener(`click`,e=>{if(!(e.target instanceof Element))return;let t=e.target.closest(`button`);if(!t)return;let n=t.dataset.role,r=t.dataset.value;n===`locale`&&r?(this.locale=r,this.render()):n===`delivery`&&r?(this.delivery=r,this.render()):n===`count-dec`?(this.count=Math.max(0,this.count-1),this.render()):n===`count-inc`&&(this.count=Math.min(99,this.count+1),this.render())}),this.render()}render(){this.querySelectorAll(`button[data-role="locale"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.value===this.locale))}),this.querySelectorAll(`button[data-role="delivery"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.value===this.delivery))});let r=n(this.locale,this.delivery),i=e[this.locale],a=this.querySelector(`[data-role="output-badge"]`);a&&(a.textContent=r.badge);let o=this.querySelector(`[data-role="output-file"]`);o&&(o.textContent=r.file);let s=this.querySelector(`[data-role="output-code"]`);s&&(s.textContent=r.code);let c=this.querySelector(`[data-role="mode-summary"]`);c&&(c.innerHTML=r.summaryHtml);let l=this.querySelector(`[data-role="mock-toolbar"]`);l&&(l.lang=this.locale);let u=this.querySelector(`[data-role="mock-greeting"]`);u&&(u.textContent=i.greeting);let d=this.querySelector(`[data-role="mock-files"]`);d&&(d.textContent=t(this.locale,this.count));let f=this.querySelector(`[data-role="mock-save"]`);f&&(f.textContent=i.save,f.title=i.tooltip);let p=this.querySelector(`[data-role="count-value"]`);p&&(p.textContent=String(this.count))}};customElements.get(`i18n-live-pipeline`)||customElements.define(`i18n-live-pipeline`,r);