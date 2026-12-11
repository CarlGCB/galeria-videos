// Galería: portada rotativa, búsqueda, carpetas, vídeos y edición (administrador).
let q = "";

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

function card(title, sub, open, img, isFolder, i, dl, edit, del){
  const art = h("button", { class:"art", "aria-label":title, on:{ click:open } },
    isFolder ? h("span", { class:"ini" }, title) : h("span", { class:"go" }));
  art.style.background = (img ? 'url("' + img + '") center/cover, ' : "") + grad(title);
  if (!isFolder && !img) art.append(h("span", { class:"ini" }, title));
  const c = h("div", { class:"card" + (isFolder ? " folder" : "") }, art,
    h("div", { class:"meta" }, h("b", {}, title), h("span", {}, sub)),
    del ? h("button", { class:"x", title:"Borrar", "aria-label":"Borrar", on:{ click:del } }, "✕") : "",
    edit ? h("button", { class:"x ed", title:"Editar o mover", "aria-label":"Editar o mover", on:{ click:edit } }, "✎") : "",
    dl ? h("a", { class:"dl", href:dl, target:"_blank", rel:"noopener", title:"Descargar", "aria-label":"Descargar " + title }, "↓") : "");
  c.style.setProperty("--i", Math.min(i, 14));
  return c;
}
function go(id){ cur = id; q = ""; $("#q").value = ""; render(); }

let heroI = 0, heroList = [], heroTimer = null;
function paintHero(i){
  heroI = i;
  const v = heroList[i], hero = $("#hero");
  hero.style.setProperty("--img", 'url("' + coverOf(v, true) + '")');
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
  const term = q.trim().toLowerCase();
  const cr = $("#crumbs"); cr.replaceChildren();
  if (term){
    cr.append("Resultados para «" + q.trim() + "» · ",
      h("button", { class:"link", on:{ click:() => { q = ""; $("#q").value = ""; render(); } } }, "Borrar búsqueda"));
  } else {
    cr.append(h("button", { class:"link", on:{ click:() => go(null) } }, "Inicio"));
    const path = [];
    for (let f = byId(cur); f; f = byId(f.parent_id)) path.unshift(f);
    path.forEach(f => cr.append(" / ", h("button", { class:"link", on:{ click:() => go(f.id) } }, f.name)));
  }

  const acts = $("#acts"); acts.replaceChildren();
  if (me.is_admin && !term){
    acts.append(h("button", { class:"btn", on:{ click:() => openDlg("folder") } }, "+ Nueva carpeta"),
                h("button", { class:"btn", on:{ click:() => openDlg("video") } }, "+ Añadir vídeo"));
  }

  heroList = !term && cur === null && $("#stage").hidden ? [...videos].sort((a, b) => b.id - a.id).slice(0, 4) : [];
  $("#hero").hidden = !heroList.length;
  clearInterval(heroTimer);
  if (heroList.length){ paintHero(0); startHero(); }

  const fs = term ? folders.filter(f => f.name.toLowerCase().includes(term)) : folders.filter(f => f.parent_id === cur);
  const vs = term ? videos.filter(v => v.title.toLowerCase().includes(term)) : videos.filter(v => v.folder_id === cur);
  $("#tFolders").hidden = !fs.length; $("#tVids").hidden = !vs.length;
  $("#folders").replaceChildren(...fs.map((f, i) => {
    const n = folders.filter(x => x.parent_id === f.id).length + videos.filter(x => x.folder_id === f.id).length;
    return card(f.name, n === 1 ? "1 elemento" : n + " elementos", () => go(f.id), "", true, i, "",
      me.is_admin && (() => openDlg("folder", f)), me.is_admin && (() => delFolder(f)));
  }));
  $("#vids").replaceChildren(...vs.map((v, i) =>
    card(v.title, term ? (v.folder_id ? pathName(byId(v.folder_id)) : "Inicio") : "Vídeo", () => play(v),
      coverOf(v), false, i, dlUrl(v.url), me.is_admin && (() => openDlg("video", v)), me.is_admin && (() => delVideo(v)))));
  $("#empty").textContent = term ? "No hay resultados." : "Esta carpeta está vacía.";
  $("#empty").hidden = fs.length + vs.length > 0;
}
addEventListener("scroll", () => $("header").classList.toggle("solid", scrollY > 40), { passive:true });
$("#q").oninput = () => { q = $("#q").value; if (!$("#app").hidden) render(); };

// ── Crear / editar / mover (administrador) ──
let dState = null;
function openDlg(kind, item){
  dState = { kind, item };
  const isV = kind === "video";
  $("#dtitle").textContent = (item ? "Editar " : "Nueva ") + (isV ? "vídeo" : "carpeta");
  $("#dName").value = item ? (isV ? item.title : item.name) : "";
  $("#dUrl").value = item && isV ? item.url : "";
  $("#dUrlL").hidden = !isV; $("#dCovL").hidden = !isV; $("#dCov").value = "";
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

async function uploadCover(file){                // reduce la imagen a 640 px para que pese poco
  const img = await createImageBitmap(file), w = Math.min(640, img.width);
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
      const f = $("#dCov").files[0];
      if (f) row.cover = await uploadCover(f);
      res = item ? await sb.from("videos").update(row).eq("id", item.id).select().single()
                 : await sb.from("videos").insert(row).select().single();
    } else {
      const row = { name, parent_id:parent };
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
