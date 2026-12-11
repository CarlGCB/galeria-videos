// Utilidades: atajos del DOM, creador de elementos, avisos de error y cambio de pantalla.
const $ = s => document.querySelector(s);
const h = (t, a = {}, ...c) => {
  const e = document.createElement(t);
  for (const k in a){
    if (k === "on"){ for (const ev in a.on) e.addEventListener(ev, a.on[ev]); }
    else if (k === "class") e.className = a[k];
    else if (k in e) e[k] = a[k];
    else e.setAttribute(k, a[k]);
  }
  e.append(...c); return e;
};
const fail = e => alert("Error: " + (e.message || e));
const SCREENS = ["auth","redeem","app","admin"];
function show(id){
  SCREENS.forEach(s => $("#"+s).hidden = s !== id);
  $("#who").hidden = !(id === "app" || id === "admin");
}
