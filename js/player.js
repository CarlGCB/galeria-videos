// Interpreta enlaces de YouTube/Drive, calcula miniaturas y reproduce el vídeo elegido.
function ids(u){
  let m;
  if (/youtu/.test(u) && (m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)))
    return { kind:"yt", id:m[1] };
  if (/drive\.google/.test(u) && (m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/)))
    return { kind:"drive", id:m[1] };
  return null;
}
function parse(u){
  const p = ids(u);
  if (!p) return null;
  return p.kind === "yt"
    ? "https://www.youtube.com/embed/" + p.id + "?rel=0&playsinline=1&autoplay=1"
    : "https://drive.google.com/file/d/" + p.id + "/preview";
}
function thumb(u, big){
  const p = ids(u);
  if (!p) return "";
  return p.kind === "yt"
    ? "https://img.youtube.com/vi/" + p.id + "/" + (big ? "maxresdefault" : "mqdefault") + ".jpg"
    : "https://drive.google.com/thumbnail?id=" + p.id + "&sz=w" + (big ? 1280 : 480);
}
// Enlace de descarga: solo existe para archivos de Drive (YouTube no permite descargar)
function dlUrl(u){
  const p = ids(u);
  return p && p.kind === "drive" ? "https://drive.usercontent.google.com/download?id=" + p.id + "&export=download&authuser=0&confirm=t" : "";
}
function play(v){
  const src = parse(v.url), st = $("#stage");
  if (!src) return alert("El enlace de este vídeo no es válido.");
  st.replaceChildren(h("iframe", { src, allow:"autoplay; fullscreen; picture-in-picture", allowFullscreen:true }));
  st.hidden = false; $("#hero").hidden = true; $("#pinfo").hidden = false;
  playing = v; paintPlayFav();
  clearInterval(heroTimer);
  const g = $("#glow"); g.style.setProperty("--g", 'url("' + coverOf(v) + '")'); g.hidden = false;
  $("#vtitle").textContent = v.title;
  const o = $("#vopen");
  o.href = v.url; o.textContent = /youtu/.test(v.url) ? "Abrir en YouTube" : "Abrir en Drive";
  const d = $("#vdl"), du = dlUrl(v.url);
  d.hidden = !du; if (du) d.href = du;
  st.scrollIntoView({ behavior:"smooth", block:"start" });
}
function closePlayer(){
  $("#stage").replaceChildren();
  $("#stage").hidden = true; $("#pinfo").hidden = true; $("#glow").hidden = true;
  render();
}
$("#bClose").onclick = closePlayer;

// Portada propia si existe; si no, miniatura de YouTube/Drive
const coverOf = (v, big) => v.cover || thumb(v.url, big);
// Imagen grande de la portada: la propia si existe; si no, la carátula o la miniatura
const bannerOf = v => v.banner || coverOf(v, true);

// ── Botón Descargar ──
let toastTimer = null;
function toast(msg, ms = 6000){
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
function startDownload(url){
  // Drive no permite saltarse su aviso de virus en archivos grandes: se abre su página y se pulsa "Descargar de todos modos"
  window.open(url, "_blank", "noopener");
  toast("Se ha abierto Drive en otra pestaña. Si sale un aviso de virus, pulsa «Descargar de todos modos».", 9000);
}
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-dl]");
  if (!a) return;
  e.preventDefault();
  startDownload(a.href);
});

// ── Favorito del vídeo que se está viendo ──
let playing = null;
function paintPlayFav(){
  if (!playing) return;
  const on = favs.has(playing.id), b = $("#bFav");
  b.textContent = on ? "♥ En mi lista" : "♡ Añadir a mi lista";
  b.classList.toggle("pri", on);
}
$("#bFav").onclick = () => { if (playing) toggleFav(playing); };
