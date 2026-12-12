// Elegir acceso (administrador o usuario), entrar, salir y arranque de la web.
let mode = "user", wantAdmin = false;

document.querySelectorAll(".path").forEach(b => b.onclick = () => {
  mode = b.dataset.mode;
  $("#authTitle").textContent = mode === "admin" ? "Administrador" : "Usuario";
  let saved = "";
  try { saved = localStorage.getItem("login:" + mode) || ""; } catch (err){}
  $("#em").value = saved; $("#pw").value = ""; $("#rem").checked = !!saved;
  show("auth"); (saved ? $("#pw") : $("#em")).focus();
});
$("#bBackC").onclick = () => show("choose");

$("#auth").onsubmit = async e => {            // Enter dentro del formulario = pulsar Entrar
  e.preventDefault();
  const raw = $("#em").value.trim();
  const found = await sb.rpc("login_email", { u:raw });          // un usuario puede haber cambiado su nombre
  const { error } = await sb.auth.signInWithPassword({ email:found.data || toEmail(raw), password:$("#pw").value });
  if (error) return fail(error.message === "Invalid login credentials" ? "Usuario o contraseña incorrectos." : error);
  try {
    if ($("#rem").checked) localStorage.setItem("login:" + mode, $("#em").value.trim());
    else localStorage.removeItem("login:" + mode);
  } catch (err){}
  $("#pw").value = "";
  wantAdmin = mode === "admin";
  boot();
};
document.querySelectorAll(".out").forEach(b => b.onclick = async () => { await sb.auth.signOut(); me = null; boot(); });

async function boot(){
  const { data:{ session } } = await sb.auth.getSession();
  if (!session) return show("choose");
  const { data:p, error } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  if (error) return fail(error);
  if (!p) return show("noacc");
  if (wantAdmin && !p.is_admin){
    wantAdmin = false;
    await sb.auth.signOut();
    alert("Esta cuenta no es de administrador. Entra por «Usuario».");
    return show("choose");
  }
  wantAdmin = false;
  me = p;
  await loadData();
  $("#whoText").textContent = (me.username || me.email) + " · " + (me.is_admin ? "Administrador" : "Usuario");
  $("#bAdmin").hidden = !me.is_admin;
  cur = null; q = ""; $("#q").value = "";
  render(); show("app");
}

if (SUPABASE_URL.includes("TU-PROYECTO"))
  document.querySelector(".wrap").prepend(h("p", { class:"error" }, "Falta configurar Supabase: edita js/config.js."));
boot();
