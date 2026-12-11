// Galería: migas de pan, carpetas, vídeos y crear/borrar contenido.
const canDel = x => me.is_admin || x.created_by === me.id;
function row(title, kind, open, del){
  return h("div", { class:"item" },
    h("button", { class:"open", on:{ click:open } }, h("b", {}, title), h("span", {}, kind)),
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
  const fs = folders.filter(f => f.parent_id === cur), vs = videos.filter(v => v.folder_id === cur);
  $("#folders").replaceChildren(...fs.map(f => row(f.name, "Carpeta", () => go(f.id), canDel(f) && (() => delFolder(f)))));
  $("#vids").replaceChildren(...vs.map(v => row(v.title, "Vídeo", () => play(v), canDel(v) && (() => delVideo(v)))));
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
