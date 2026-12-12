// Panel de administración: crear usuarios, cambiar contraseñas y eliminar usuarios.
async function callAdmin(body){
  const { data, error } = await sb.functions.invoke(ADMIN_FN, { body });
  if (error){
    if (error.name === "FunctionsFetchError")
      throw new Error("No se pudo contactar con la función «" + ADMIN_FN + "». Comprueba que existe con ese nombre en Edge Functions y que «Verify JWT» está desactivado.");
    let m = error.message;
    try { m = (await error.context.json()).error || m; } catch (e){}
    throw new Error(m);
  }
  return data;
}

async function openAdmin(){
  const { data, error } = await sb.from("profiles").select("*").order("email");
  if (error) return fail(error);
  $("#users").replaceChildren(...data.map(u => {
    const self = u.id === me.id, name = u.username || u.email;
    return h("div", { class:"urow" },
      h("b", {}, name + (self ? " (tú)" : "")),
      u.is_admin ? h("span", { class:"muted" }, "Administrador") : "",
      h("span", { class:"muted" }, changes(u)),
      h("button", { class:"btn", on:{ click: async () => {
        const p = prompt("Nueva contraseña para " + name + " (mínimo 6 caracteres)");
        if (!p) return;
        try { await callAdmin({ action:"setPassword", id:u.id, password:p }); alert("Contraseña cambiada."); }
        catch (e){ fail(e); }
      } } }, "Cambiar contraseña"),
      self ? "" : h("button", { class:"btn", on:{ click: async () => {
        if (!confirm("¿Eliminar a " + name + "? No podrá volver a entrar.")) return;
        try { await callAdmin({ action:"delete", id:u.id }); openAdmin(); } catch (e){ fail(e); }
      } } }, "Eliminar"));
  }));
  show("admin");
}

$("#bNew").onclick = async () => {
  const raw = $("#nu").value.trim(), password = $("#np").value;
  if (!raw || password.length < 6) return alert("Escribe un usuario o correo y una contraseña de al menos 6 caracteres.");
  try {
    await callAdmin({ action:"create", email:toEmail(raw), username:raw, password });
    $("#nu").value = ""; $("#np").value = "";
    alert("Usuario creado. Entrará por «Usuario» con esos datos.");
    openAdmin();
  } catch (e){ fail(e); }
};
$("#bAdmin").onclick = openAdmin;
$("#bBack").onclick = () => show("app");

// Resumen de los cambios que ha hecho cada persona en su cuenta
const fmtD = d => new Date(d).toLocaleDateString("es-ES", { day:"numeric", month:"short", year:"numeric" });
const changes = u => "Contraseña cambiada: " + (u.pw_changed_at ? fmtD(u.pw_changed_at) : "nunca")
  + (u.changed_at ? " · Usuario cambiado: " + fmtD(u.changed_at) : "");
