// Galería: portada, migas de pan, carpetas, vídeos y crear/borrar contenido.
const canDel = x => me.is_admin || x.created_by === me.id;

// Color de fondo estable para cada carpeta, según su nombre
function grad(s){
  let n = 0;
  for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 360;
  return "linear-gradient(135deg,hsl(" + n + " 55% 30%),hsl(" + ((n + 40) % 360) + " 60% 13%))";
}

function card(title, sub, open, del, img, isFolder){
  const art = h("button", { class:"art", "aria-label":title, on:{ click:open } },
    isFolder ? h("span", { class:"ini" }, title) : "",
    isFolder ? "" : h("span", { class:"go" }, "▶"));
  art.style.background = (img ? 'url("' + img + '") center/cover, ' : "") + grad(title);
  if (!isFolder && !img) art.append(h("span", { class:"ini" }, title));
  return h("div", { class:"card" }, art,
    h("div", { class:"meta" }, h("b", {}, title), h("span", {}, sub)),
    del ? h("button", { class:"x", title:"Borrar", "aria-label":"Borrar", on:{ click:del } }, "✕") : "");
}
function go(id){ cur = id; render(); }

function render(){
  const cr = $("#crumbs");
  cr.replaceChildren(h("button", { class:"link", on:{ click:() => go(null) } }, "Inicio"));
  const path = [];
  for (let f = byId(cur); f; f = byId(f.parent_id)) path.unshift(f);
  path.forEach(f => cr.append(" / ", h("button", { class:"link", on:{ click:() => go(f.id) } }, f.name)));

  const acts = $("#acts"); acts.replaceChildren();
  if (me.is_admin || me.can_folders) acts.append(h("button", { class:"btn", on:{ click:newFolder } }, "+ Nueva carpeta"));
  if (me.is_admin || me.can_videos) acts.append(h("button", { class:"btn", on:{ click:addVideo } }, "+ Añadir vídeo"));

  // Portada: el último vídeo añadido, solo en Inicio y sin nada reproduciéndose
  const hero = $("#hero");
  const feat = cur === null && $("#stage").hidden ? [...videos].sort((a, b) => b.id - a.id)[0] : null;
  hero.hidden = !feat;
  if (feat){
    hero.style.backgroundImage = 'url("' + thumb(feat.url, true) + '")';
    hero.replaceChildren(h("div", { class:"hin" },
      h("span", { class:"badge" }, "Añadido recientemente"),
      h("h2", {}, feat.title),
      h("button", { class:"btn play", on:{ click:() => play(feat) } }, "▶ Reproducir")));
  }

  const fs = folders.filter(f => f.parent_id === cur), vs = videos.filter(v => v.folder_id === cur);
  $("#tFolders").hidden = !fs.length; $("#tVids").hidden = !vs.length;
  $("#folders").replaceChildren(...fs.map(f => {
    const n = folders.filter(x => x.parent_id === f.id).length + videos.filter(x => x.folder_id === f.id).length;
    return card(f.name, n === 1 ? "1 elemento" : n + " elementos", () => go(f.id), canDel(f) && (() => delFolder(f)), "", true);
  }));
  $("#vids").replaceChildren(...vs.map(v =>
    card(v.title, "Vídeo", () => play(v), canDel(v) && (() => delVideo(v)), thumb(v.url), false)));
  $("#empty").hidden = fs.length + vs.length > 0;
}

async function newFolder(){
  const name = (prompt("Nombre de la carpeta") || "").trim(); if (!name) return;
  const { data, error } = await sb.from("folders").insert({ name, parent_id:cur }).select().single();
  if (error) return fail(error);
  folders.push(data); render();
}
async function addVideo(){
  const title = (prompt("Título del vídeo") || "").trim(); if (!title) return;
  const url = (prompt("Enlace de YouTube o Google Drive") || "").trim();
  if (!parse(url)) return alert("Ese enlace no es de YouTube ni de Google Drive.");
  const { data, error } = await sb.from("videos").insert({ title, url, folder_id:cur }).select().single();
  if (error) return fail(error);
  videos.push(data); render();
}
async function delFolder(f){
  if (!confirm("¿Borrar «" + f.name + "» y todo lo que contiene?")) return;
  const { error } = await sb.from("folders").delete().eq("id", f.id);
  if (error) return fail(error);
  await loadData(); render();
}
async function delVideo(v){
  if (!confirm("¿Borrar «" + v.title + "»?")) return;
  const { error } = await sb.from("videos").delete().eq("id", v.id);
  if (error) return fail(error);
  videos = videos.filter(x => x.id !== v.id); render();
}
