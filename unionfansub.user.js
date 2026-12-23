// ==UserScript==
// @name     UnionFansub
// @version  1.0
// @match    https://foro.unionfansub.com/showthread.php*
// @run-at   document-end
// @grant    none
// ==/UserScript==

function my_hack_ajax() {

const get_text = (x) => {
  const n =  document.querySelector(x);
  if (n==null) return null;
  const text_nodes = [...n.childNodes].filter(n=>n.nodeType == Node.TEXT_NODE);
  if (text_nodes.length == 0) return null;
  const t = text_nodes[0].textContent.trim();
  if (t.length==0) return null;
  return t;
}
const get_year = (x) => {
  let n = get_text(x);
  if (n==null) return Number.NaN;
  if (/^(19|20)\d\d\-\d+/.test(n)) n = n.substr(0, 4);
  return Number(n);
}
const query_up_down = (start, parent, find) => {
  const s =  document.querySelector(start);
  if (s==null) return [];
  const p = s.closest(parent);
  if (p==null) return [];
  return Array.from(p.querySelectorAll(find));
}
const html_to_node = (html, events) => {
  const div = document.createElement('div');
  div.innerHTML = html.trim();
  const node = div.firstChild;
  for (const [key, value] of Object.entries(events||{})) node.addEventListener(key, value);
  return node;
}
const get_data = (x) => {
  const data = {};
  document.querySelectorAll(x).forEach(n => {
    n = n.textContent;
    let i = n.indexOf(":");
    if (i<1) return;
    let val = n.substr(i+1, n.length).trim();
    if (val.length==0) return;
    let key = n.substr(0, i).trim();
    data[key.toLowerCase()]=val;
  })
  return data;
}
const uniq = (arr) => [...new Set(arr)].sort();

const get_info = () => {
  const source = document.location.href;
  let name = get_text("div.ficha h2");
  let year = get_year("div.ficha div.datos span.produccion");
  let data = get_data("div.ficha div.datos > div");
  const urls = uniq(query_up_down(
    "div.ficha",
    "div.post_body",
    "details:has(summary)",
  ).flatMap(n => {
    const summary = n.querySelector("summary").textContent.trim().toLowerCase();
    if ((/(capturas?|informaci[oó]n)/).test(summary)) return []
    return Array.from(n.querySelectorAll("a[href]")).map(u=>{
        const url = u.href.trim();
        return url.length?url:[];
    });
  }));
  if (!isNaN(year)) name = `${year} - ${name}`;
  const d = {
    "name": name,
    "year": isNaN(year)?null:year,
    "source": source,
    "urls": urls.filter(u=>u.startsWith("http")),
    "ed2k": urls.filter(u=>u.startsWith("ed2k://")),
    "password": data["contraseña"]??null
  };
  console.log(d);
  return d;
}

const download = function(filename, text) {
  const e = document.createElement('a');
  e.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
  e.setAttribute('download', filename);

  e.style.display = 'none';
  document.body.appendChild(e);

  e.click();
  document.body.removeChild(e);
}

const dwn_ed2k = function () {
  const info = window._INFO_;
  if (info == null || info.ed2k.length==0) return;
  let ed2k=info.ed2k.join("\n");
  console.log(ed2k);
  download(info.name+".emulecollection", ed2k);
}

const dwn_crawl_job = function() {
  const info = window._INFO_;
  if (info == null || info.urls.length==0) return;
  let crawljob=`
    packageName=${info.name}
    text=${info.urls.join(" ")}
    enabled=true
    autoStart=FALSE
    forcedStart=FALSE
    autoConfirm=FALSE
    extractAfterDownload=TRUE
    extractPasswords=["${info.password}"]
    deepAnalyseEnabled=TRUE
    addOfflineLink=TRUE
    comment=${info.source} ${info.urls.join(" ")}
  `.trim().replace('extractPasswords=["null"]', "").replace(/^\s*/mg, "");
  console.log(crawljob);
  download(info.name+".crawljob", crawljob);
}

const set_jdw = function(div) {
  const info = window._INFO_;
  if (info==null || info.urls.length == 0) return;
  const _id_ = "crawljob";
  if (document.getElementById(_id_)) return;
  div.appendChild(
      html_to_node(`<button type="button" id="${_id_}">Crawl job</button>`,
      {"click": dwn_crawl_job}
  ));
  div.appendChild(html_to_node(`
    <form action="http://127.0.0.1:9666/flash/add" target="_blank" method="POST" style="display: inline;">
        <input type="hidden" name="passwords" value="${info.password}">
        <input type="hidden" name="name" value="${info.name}">
        <input type="hidden" name="packageName" value="${info.name}">
        <input type="hidden" name="urls" value="${info.urls.join(" ")}">
        <input type="hidden" name="source" value="${info.source}">
        <input type="submit" name="submit" value="JDownloader">
    </form>
    `.replace('<input type="hidden" name="passwords" value="null">', "").replace(/^\s*/mg, "")
  ));
}

const set_ed2k = function(div) {
  const info = window._INFO_;
  if (info == null || info.ed2k.length == 0) return;
  const _id_ = "ed2k";
  if (document.getElementById(_id_)) return;
  div.appendChild(
      html_to_node(`<button type="button" id="${_id_}">ed2k</button>`,
      {"click": dwn_ed2k}
  ));
}

const div = document.querySelector("div.ficha > div:last-child");
if (div == null) return;

window._INFO_ = get_info();
if (window._INFO_ == null) return;

set_jdw(div);
set_ed2k(div);

}
const script = document.createElement("script");
script.textContent = "(" + my_hack_ajax.toString() + ")();";
document.head.appendChild(script);