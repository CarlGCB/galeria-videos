// Interpreta enlaces de YouTube/Drive y reproduce el vídeo elegido.
function parse(u){
  let m;
  if (/youtu/.test(u) && (m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)))
    return "https://www.youtube.com/embed/" + m[1] + "?rel=0&playsinline=1";
  if (/drive\.google/.test(u) && (m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/)))
    return "https://drive.google.com/file/d/" + m[1] + "/preview";
  return null;
}
function play(v){
  const src = parse(v.url), st = $("#stage");
  if (!src) return alert("El enlace de este vídeo no es válido.");
  st.replaceChildren(h("iframe", { src, allow:"autoplay; fullscreen; picture-in-picture", allowFullscreen:true }));
  st.hidden = false;
  $("#vtitle").textContent = v.title; $("#vtitle").hidden = false;
  const o = $("#vopen");
  o.href = v.url; o.textContent = /youtu/.test(v.url) ? "Abrir en YouTube" : "Abrir en Drive"; o.hidden = false;
  st.scrollIntoView({ behavior:"smooth", block:"start" });
}
