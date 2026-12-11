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
function play(v){
  const src = parse(v.url), st = $("#stage");
  if (!src) return alert("El enlace de este vídeo no es válido.");
  st.replaceChildren(h("iframe", { src, allow:"autoplay; fullscreen; picture-in-picture", allowFullscreen:true }));
  st.hidden = false; $("#hero").hidden = true; $("#pinfo").hidden = false;
  clearInterval(heroTimer);
  const g = $("#glow"); g.style.setProperty("--g", 'url("' + thumb(v.url) + '")'); g.hidden = false;
  $("#vtitle").textContent = v.title;
  const o = $("#vopen");
  o.href = v.url; o.textContent = /youtu/.test(v.url) ? "Abrir en YouTube" : "Abrir en Drive";
  st.scrollIntoView({ behavior:"smooth", block:"start" });
}
function closePlayer(){
  $("#stage").replaceChildren();
  $("#stage").hidden = true; $("#pinfo").hidden = true; $("#glow").hidden = true;
  render();
}
$("#bClose").onclick = closePlayer;
