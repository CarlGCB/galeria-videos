// Entrar, registrarse, canjear invitación, salir y arranque de la web.
$("#bIn").onclick = async () => {
  const { error } = await sb.auth.signInWithPassword({ email:$("#em").value.trim(), password:$("#pw").value });
  if (error) return fail(error);
  boot();
};
$("#bUp").onclick = async () => {
  const { data, error } = await sb.auth.signUp({ email:$("#em").value.trim(), password:$("#pw").value });
  if (error) return fail(error);
  if (!data.session) return alert("Te hemos enviado un correo para confirmar la cuenta. Confírmala y vuelve a entrar.");
  const code = $("#code").value.trim();
  if (code){
    const { error:e2 } = await sb.rpc("redeem_invite", { invite_code:code });
    if (e2) alert("Cuenta creada, pero el código no es válido: " + e2.message);
  }
  boot();
};
$("#bRed").onclick = async () => {
  const { error } = await sb.rpc("redeem_invite", { invite_code:$("#code2").value.trim() });
  if (error) return fail(error);
  boot();
};
document.querySelectorAll(".out").forEach(b => b.onclick = async () => { await sb.auth.signOut(); me = null; boot(); });
$("#bAdmin").onclick = openAdmin;
$("#bBack").onclick = () => show("app");

async function boot(){
  const { data:{ session } } = await sb.auth.getSession();
  if (!session) return show("auth");
  const { data:p, error } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  if (error) return fail(error);
  if (!p) return show("redeem");
  me = p;
  await loadData();
  const perms = [me.can_folders && "crear carpetas", me.can_videos && "añadir vídeos"].filter(Boolean).join(", ");
  $("#whoText").textContent = me.email + " · " + (me.is_admin ? "Administrador" : perms || "solo ver");
  $("#bAdmin").hidden = !me.is_admin;
  cur = null; render(); show("app");
}

if (SUPABASE_URL.includes("TU-PROYECTO"))
  document.querySelector(".wrap").prepend(h("p", { class:"error" }, "Falta configurar Supabase: edita SUPABASE_URL y SUPABASE_KEY en index.html."));
boot();
