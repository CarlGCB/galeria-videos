// Galería: portada rotativa, migas de pan, carpetas, vídeos y crear/borrar contenido.
const canDel = x => me.is_admin || x.created_by === me.id;

// Color de fondo estable para cada carpeta, según su nombre
function grad(s){
  let n = 0;
  for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 360;
  return "linear-gradient(135deg,hsl(" + n + " 55% 32%),hsl(" + ((n + 40) % 360) + " 60% 13%))";
}

function card(title, sub, open, del, img, isFolder, i){
  const art = h("button", { class:"art", "aria-label":title, on:{ click:open } },
    isFolder ? h("span", { class:"ini" }, title) : h("span", { class:"go" }));
  art.style.background = (img ? 'url("' + img + '") center/cover, ' : "") + grad(title);
  if (!isFolder && !img) art.append(h("span", { class:"ini" }, title));
  const c = h("div", { class:"card" + (isFolder ? " folder" : "") }, art,
    h("div", { class:"meta" }, h("b", {}, title), h("span", {}, sub)),
    del ? h("button", { class:"x", title:"Borrar", "aria-label":"Borrar", on:{ click:del } }, "✕") : "");
  c.style.setProperty("--i", Math.min(i, 14));
  return c;
}
function go(id){ cur = id; render(); }

// Portada rotativa con los últimos vídeos añadidos
let heroI = 0, heroList = [], heroTimer = null;
function paintHero(i){
  heroI = i;
  const v = heroList[i], hero = $("#hero");
  hero.style.setProperty("--img", 'url("' + thumb(v.url, true) + '")');
  hero.replaceChildren(
    h("div", { class:"hbg" }),
    h("div", { class:"hin" },
      h("div", { class:"chips" },
        h("span", { class:"chip hot" }, "Añadido recientemente"),
        h("span", { class:"chip" }, /youtu/.test(v.url) ? "YouTube" : "Google Drive")),
      h("h2", {}, v.title),
      h("button", { class:"btn play", on:{ click:() => play(v) } }, "▶ Reproducir")),
    heroList.length > 1 ? h("div", { class:"dots" }, ...heroList.map((_, j) =>
      h("button", { class:"dot" + (j === i ? " on" : ""), "aria-label":"Destacado " + (j + 1),
        on:{ click:() => { paintHero(j); startHero(); } } }))) : "");
}
function startHero(){
  clearInterval(heroTimer);
  if (heroList.length > 1) heroTimer = setInterval(() => paintHero((heroI + 1) % heroList.length), 8000);
}

function render(){
  const cr = $("#crumbs");
  cr.replaceChildren(h("button", { class:"link", on:{ click:() => go(null) } }, "Inicio"));
  const path = [];
  for (let f = byId(cur); f; f = byId(f.parent_id)) path.unshift(f);
  path.forEach(f => cr.append(" / ", h("button", { class:"link", on:{ click:() => go(f.id) } }, f.name)));

  const acts = $("#acts"); acts.replaceChildren();
  if (me.is_admin || me.can_folders) acts.append(h("button", { class:"btn", on:{ click:newFolder } }, "+ Nueva carpeta"));
  if (me.is_admin || me.can_videos) acts.append(h("button", { class:"btn", on:{ click:addVideo } }, "+ Añadir vídeo"));

  heroList = cur === null && $("#stage").hidden ? [...videos].sort((a, b) => b.id - a.id).slice(0, 4) : [];
  $("#hero").hidden = !heroList.length;
  clearInterval(heroTimer);
  if (heroList.length){ paintHero(0); startHero(); }

  const fs = folders.filter(f => f.parent_id === cur), vs = videos.filter(v => v.folder_id === cur);
  $("#tFolders").hidden = !fs.length; $("#tVids").hidden = !vs.length;
  $("#folders").replaceChildren(...fs.map((f, i) => {
    const n = folders.filter(x => x.parent_id === f.id).length + videos.filter(x => x.folder_id === f.id).length;
    return card(f.name, n === 1 ? "1 elemento" : n + " elementos", () => go(f.id), canDel(f) && (() => delFolder(f)), "", true, i);
  }));
  $("#vids").replaceChildren(...vs.map((v, i) =>
    card(v.title, "Vídeo", () => play(v), canDel(v) && (() => delVideo(v)), thumb(v.url), false, i)));
  $("#empty").hidden = fs.length + vs.length > 0;
}

addEventListener("scroll", () => $("header").classList.toggle("solid", scrollY > 40), { passive:true });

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
