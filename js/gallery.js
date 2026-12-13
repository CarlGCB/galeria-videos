// Galería estilo Netflix: portada, filas horizontales, búsqueda, carpetas, ficha de vídeo y edición.
let q = "";
const KIND = { pelicula:"Películas", serie:"Series", fav:"Mi lista" };

function grad(s){
  let n = 0;
  for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 360;
  return "linear-gradient(135deg,hsl(" + n + " 55% 32%),hsl(" + ((n + 40) % 360) + " 60% 13%))";
}
function pathName(f){
  const p = [];
  for (let x = f; x; x = byId(x.parent_id)) p.unshift(x.name);
  return p.join(" / ");
}
const count = f => folders.filter(x => x.parent_id === f.id).length + videos.filter(x => x.folder_id === f.id).length;
const byName = (a, b) => a.name.localeCompare(b.name);

function card(title, sub, open, img, isFolder, i, dl, edit, del, v){
  const art = h("button", { class:"art", "aria-label":title, title:title, on:{ click:open } },
    isFolder && !img ? h("span", { class:"ini" }, title) : "",
    h("span", { class:"cap" }, isFolder ? (img ? title : sub) : title, isFolder && img ? h("small", {}, sub) : ""));
  art.style.background = (img ? 'url("' + img + '") center/cover, ' : "") + grad(title);
  const c = h("div", { class:"card" + (isFolder ? " folder" : "") }, art,
    del ? h("button", { class:"x", title:"Borrar", "aria-label":"Borrar", on:{ click:del } }, "✕") : "",
    edit ? h("button", { class:"x ed", title:"Editar o mover", "aria-label":"Editar o mover", on:{ click:edit } }, "✎") : "",
    dl ? h("a", { class:"dl", href:dl, "data-dl":"", title:"Descargar", "aria-label":"Descargar " + title }, "↓") : "",
    v ? h("button", { class:"fav" + (favs.has(v.id) ? " on" : ""), "data-id":String(v.id), title:"Mi lista", "aria-label":"Añadir a mi lista",
      on:{ click:() => toggleFav(v) } }, "♥") : "");
  c.style.setProperty("--i", Math.min(i, 14));
  return c;
}
const fCard = (f, i) => card(f.name, count(f) === 1 ? "1 elemento" : count(f) + " elementos", () => go(f.id), f.cover || "", true, i, "",
  me.is_admin && (() => openDlg("folder", f)), me.is_admin && (() => delFolder(f)));
const vCard = (v, i) => card(v.title, "", () => play(v), coverOf(v), false, i, dlUrl(v.url),
  me.is_admin && (() => openDlg("video", v)), me.is_admin && (() => delVideo(v)), v);

function go(id){ cur = id; q = ""; kindFilter = null; $("#q").value = ""; render(); }

function rowSection(title, cards, onTitle){
  const row = h("div", { class:"row" }, ...cards);
  const arrow = (cls, dir, sym) => h("button", { class:"arrow " + cls, "aria-label":dir < 0 ? "Anterior" : "Siguiente",
    on:{ click:() => row.scrollBy({ left:dir * row.clientWidth * .85, behavior:"smooth" }) } }, sym);
  return h("section", { class:"rowwrap" },
    h("h3", { class:"rt" }, onTitle ? h("button", { class:"rtb", on:{ click:onTitle } }, title + "  ›") : title),
    h("div", { class:"rowbox" }, arrow("l", -1, "‹"), row, arrow("r", 1, "›")));
}

// Portada rotativa con los últimos vídeos añadidos
const HERO_MS = 8000;                // segundos que dura cada portada antes de pasar a la siguiente
let heroI = 0, heroList = [], heroTimer = null;
function paintHero(i){
  heroI = i;
  const v = heroList[i], hero = $("#hero"), next = () => { paintHero((i + 1) % heroList.length); startHero(); };
  hero.style.setProperty("--img", 'url("' + bannerOf(v) + '")');
  hero.style.setProperty("--dur", HERO_MS + "ms");
  hero.replaceChildren(
    h("div", { class:"hbg" }),
    h("div", { class:"hin" },
      h("span", { class:"tag" }, h("i", {}, "M"), "VÍDEO"),
      h("h2", {}, v.title),
      h("p", { class:"desc" }, v.description || (v.folder_id ? pathName(byId(v.folder_id)) : "Añadido recientemente")),
      h("div", { class:"hbtns" },
        h("button", { class:"btn play", on:{ click:() => play(v) } }, "▶ Reproducir"),
        // barra de progreso: se llena y, al completarse, pasa a la siguiente película
        heroList.length > 1 ? h("div", { class:"prog", title:"Pasar a la siguiente", on:{ click:next } },
          h("div", { class:"track" }, h("i", {})),
          h("span", {}, (i + 1) + " / " + heroList.length)) : "",
        h("button", { class:"btn more", on:{ click:() => openInfo(v) } }, "Más información"))));
}
function startHero(){
  clearInterval(heroTimer);
  if (heroList.length > 1) heroTimer = setInterval(() => paintHero((heroI + 1) % heroList.length), HERO_MS);
}

function buildRows(){
  const latest = [...videos].sort((a, b) => b.id - a.id);
  const roots = folders.filter(f => f.parent_id === null).sort(byName), rows = [];
  if (latest.length) rows.push(rowSection("Añadido recientemente", latest.slice(0, 12).map(vCard)));
  if (roots.length) rows.push(rowSection("Carpetas", roots.map(fCard)));
  roots.forEach(f => {
    const items = [...folders.filter(x => x.parent_id === f.id).sort(byName).map(fCard),
                   ...videos.filter(v => v.folder_id === f.id).map(vCard)];
    if (items.length) rows.push(rowSection(f.name, items, () => go(f.id)));
  });
  const loose = videos.filter(v => v.folder_id === null);
  if (loose.length) rows.push(rowSection("Sin carpeta", loose.map(vCard)));
  $("#rows").replaceChildren(...rows);
}

async function toggleFav(v){
  const on = favs.has(v.id);
  const { error } = on ? await sb.from("favorites").delete().eq("video_id", v.id).eq("user_id", me.id)
                       : await sb.from("favorites").insert({ video_id:v.id });
  if (error) return fail(/favorites|relation/.test(error.message || "") ? "Falta ejecutar setup6.sql en Supabase." : error);
  if (on) favs.delete(v.id); else favs.add(v.id);
  document.querySelectorAll('.fav[data-id="' + v.id + '"]').forEach(b => b.classList.toggle("on", !on));
  paintPlayFav();
  if (kindFilter === "fav") render();                // en "Mi lista", al quitar un vídeo desaparece al momento
}

function render(){
  const term = q.trim().toLowerCase(), home = !term && !kindFilter && cur === null;
  $("#bHome").classList.toggle("on", home);
  $("#bMovies").classList.toggle("on", kindFilter === "pelicula");
  $("#bSeries").classList.toggle("on", kindFilter === "serie");
  $("#bList").classList.toggle("on", kindFilter === "fav");

  const cr = $("#crumbs"); cr.replaceChildren();
  if (term){
    cr.append("Resultados para «" + q.trim() + "» · ",
      h("button", { class:"link", on:{ click:() => { q = ""; $("#q").value = ""; render(); } } }, "Borrar búsqueda"));
  } else if (kindFilter){
    cr.append(KIND[kindFilter] + " · ", h("button", { class:"link", on:{ click:() => go(null) } }, "Quitar filtro"));
  } else if (!home){
    cr.append(h("button", { class:"link", on:{ click:() => go(null) } }, "Inicio"));
    const path = [];
    for (let f = byId(cur); f; f = byId(f.parent_id)) path.unshift(f);
    path.forEach(f => cr.append(" / ", h("button", { class:"link", on:{ click:() => go(f.id) } }, f.name)));
  }

  const acts = $("#acts"); acts.replaceChildren();
  if (me.is_admin && !term && !kindFilter){
    acts.append(h("button", { class:"btn", on:{ click:() => openDlg("folder") } }, "+ Nueva carpeta"),
                h("button", { class:"btn", on:{ click:() => openDlg("video") } }, "+ Añadir vídeo"));
  }

  const latest = [...videos].sort((a, b) => b.id - a.id);
  heroList = home && $("#stage").hidden ? latest.slice(0, 4) : [];
  $("#hero").hidden = !heroList.length;
  clearInterval(heroTimer);
  if (heroList.length){ paintHero(0); startHero(); }

  // Inicio: filas horizontales. Dentro de una carpeta o en una búsqueda: cuadrícula.
  $("#rows").hidden = !home;
  $("#rows").classList.remove("still");
  if (home) buildRows();
  const fs = home || kindFilter ? [] : term ? folders.filter(f => f.name.toLowerCase().includes(term)) : folders.filter(f => f.parent_id === cur);
  const vs = home ? [] : kindFilter ? videos.filter(v => kindFilter === "fav" ? favs.has(v.id) : v.kind === kindFilter).sort((a, b) => a.title.localeCompare(b.title)) : term ? videos.filter(v => v.title.toLowerCase().includes(term)) : videos.filter(v => v.folder_id === cur);
  $("#tFolders").hidden = !fs.length; $("#tVids").hidden = !vs.length;
  $("#folders").replaceChildren(...fs.map(fCard));
  $("#vids").replaceChildren(...vs.map(vCard));
  $("#empty").textContent = term ? "No hay resultados." : kindFilter === "fav" ? "Todavía no has añadido nada a tu lista. Pulsa el ♥ de cualquier película o serie." : kindFilter ? "Todavía no hay " + KIND[kindFilter].toLowerCase() + "." : home ? "Todavía no hay contenido." : "Esta carpeta está vacía.";
  $("#empty").hidden = home ? videos.length + folders.length > 0 : fs.length + vs.length > 0;
}

// ── Barra lateral y búsqueda ──
$("#bSearch").onclick = () => {
  const b = $("#sbar");
  b.hidden = !b.hidden;
  if (!b.hidden) $("#q").focus();
  else { q = ""; $("#q").value = ""; render(); }
};
$("#q").oninput = () => { q = $("#q").value; if (q.trim()) kindFilter = null; if (!$("#app").hidden) render(); };
$("#q").onkeydown = e => { if (e.key === "Escape") $("#bSearch").click(); };
$("#bHome").onclick = () => {
  show("app");
  if (!$("#stage").hidden) closePlayer();
  go(null);
  scrollTo({ top:0 });
};
for (const [id, k] of [["#bMovies", "pelicula"], ["#bSeries", "serie"], ["#bList", "fav"]]){
  $(id).onclick = () => {
    show("app");
    if (!$("#stage").hidden) closePlayer();
    cur = null; q = ""; $("#q").value = ""; kindFilter = k;
    render(); scrollTo({ top:0 });
  };
}

// ── Ficha "Más información" ──
function openInfo(v){
  const du = dlUrl(v.url);
  $("#iCover").style.background = 'url("' + bannerOf(v) + '") center/cover, ' + grad(v.title);
  $("#iTitle").textContent = v.title;
  $("#iDesc").textContent = v.description || "Sin descripción.";
  $("#iWhere").textContent = "Ubicación: " + (v.folder_id ? pathName(byId(v.folder_id)) : "Inicio");
  const d = $("#iDl"); d.hidden = !du; if (du) d.href = du;
  $("#iPlay").onclick = () => { $("#info").close(); play(v); };
  $("#info").showModal();
}
$("#iClose").onclick = () => $("#info").close();

// ── Crear / editar / mover (administrador) ──
let dState = null;
function openDlg(kind, item){
  dState = { kind, item };
  const isV = kind === "video";
  $("#dtitle").textContent = (item ? "Editar " : "Nueva ") + (isV ? "vídeo" : "carpeta");
  $("#dName").value = item ? (isV ? item.title : item.name) : "";
  $("#dUrl").value = item && isV ? item.url : "";
  $("#dDesc").value = item && isV ? (item.description || "") : "";
  $("#dKind").value = item && isV ? (item.kind || "") : ""; $("#dKindL").hidden = !isV;
  $("#dUrlL").hidden = !isV; $("#dDescL").hidden = !isV; $("#dCovL").hidden = false; $("#dCov").value = "";
  $("#dBanL").hidden = !isV; $("#dBan").value = "";
  const bad = new Set();                       // una carpeta no puede ir dentro de sí misma ni de sus hijas
  if (!isV && item){
    const st = [item.id];
    while (st.length){ const id = st.pop(); bad.add(id); folders.filter(f => f.parent_id === id).forEach(f => st.push(f.id)); }
  }
  $("#dFolder").replaceChildren(h("option", { value:"" }, "Inicio"),
    ...folders.filter(f => !bad.has(f.id)).sort((a, b) => pathName(a).localeCompare(pathName(b)))
      .map(f => h("option", { value:String(f.id) }, pathName(f))));
  const here = item ? (isV ? item.folder_id : item.parent_id) : cur;
  $("#dFolder").value = here == null ? "" : String(here);
  $("#dlg").showModal();
}
$("#dCancel").onclick = () => $("#dlg").close();

async function uploadCover(file, max = 640){     // reduce la imagen para que pese poco
  const img = await createImageBitmap(file), w = Math.min(max, img.width);
  const c = document.createElement("canvas");
  c.width = w; c.height = Math.round(img.height * w / img.width);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .82));
  const path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
  const { error } = await sb.storage.from("covers").upload(path, blob, { contentType:"image/jpeg" });
  if (error) throw error;
  return sb.storage.from("covers").getPublicUrl(path).data.publicUrl;
}

$("#dform").onsubmit = async e => {
  e.preventDefault();
  const { kind, item } = dState, isV = kind === "video";
  const name = $("#dName").value.trim(); if (!name) return;
  const parent = $("#dFolder").value === "" ? null : Number($("#dFolder").value);
  try {
    let res;
    if (isV){
      const url = $("#dUrl").value.trim();
      if (!parse(url)) return alert("Ese enlace no es de YouTube ni de Google Drive.");
      const row = { title:name, url, folder_id:parent };
      const desc = $("#dDesc").value.trim();
      if (desc || (item && item.description)) row.description = desc || null;   // solo si hay algo que guardar
      const kd = $("#dKind").value;
      if (kd || (item && item.kind)) row.kind = kd || null;
      const f = $("#dCov").files[0];
      if (f) row.cover = await uploadCover(f);
      const b = $("#dBan").files[0];
      if (b) row.banner = await uploadCover(b, 1600);
      res = item ? await sb.from("videos").update(row).eq("id", item.id).select().single()
                 : await sb.from("videos").insert(row).select().single();
    } else {
      const row = { name, parent_id:parent };
      const f = $("#dCov").files[0];
      if (f) row.cover = await uploadCover(f);
      res = item ? await sb.from("folders").update(row).eq("id", item.id).select().single()
                 : await sb.from("folders").insert(row).select().single();
    }
    if (res.error) throw res.error;
    await loadData(); $("#dlg").close(); render();
  } catch (err){ fail(err); }
};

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
