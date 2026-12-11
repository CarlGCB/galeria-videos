// Panel de administración: personas con acceso e invitaciones.
async function openAdmin(){
  const [p, i] = await Promise.all([
    sb.from("profiles").select("*").order("email"),
    sb.from("invites").select("*").is("used_by", null).order("created_at")
  ]);
  if (p.error || i.error) return fail(p.error || i.error);
  $("#users").replaceChildren(...p.data.map(u => {
    const self = u.id === me.id;
    const chk = (col, label, dis) => h("label", { class:"chk" },
      h("input", { type:"checkbox", checked:u[col], disabled:dis, on:{ change: async e => {
        const { error } = await sb.from("profiles").update({ [col]: e.target.checked }).eq("id", u.id);
        if (error){ fail(error); e.target.checked = !e.target.checked; }
      } } }), label);
    return h("div", { class:"urow" },
      h("b", {}, u.email + (self ? " (tú)" : "")),
      chk("can_folders", "Crear carpetas"), chk("can_videos", "Añadir vídeos"), chk("is_admin", "Administrador", self),
      self ? "" : h("button", { class:"btn", on:{ click: async () => {
        if (!confirm("¿Quitar el acceso a " + u.email + "?")) return;
        const { error } = await sb.from("profiles").delete().eq("id", u.id);
        if (error) return fail(error);
        openAdmin();
      } } }, "Quitar acceso"));
  }));
  $("#invList").replaceChildren(...i.data.map(v => h("div", { class:"urow" },
    h("code", {}, v.code),
    h("span", { class:"muted" }, [v.can_folders && "carpetas", v.can_videos && "vídeos"].filter(Boolean).join(" + ") || "solo ver"),
    h("button", { class:"btn", on:{ click: async () => { await sb.from("invites").delete().eq("code", v.code); openAdmin(); } } }, "Borrar"))));
  show("admin");
}

$("#bInv").onclick = async () => {
  const { data, error } = await sb.from("invites")
    .insert({ can_folders:$("#iF").checked, can_videos:$("#iV").checked }).select().single();
  if (error) return fail(error);
  alert("Código de invitación: " + data.code + "\n\nDáselo a la persona junto con la dirección de esta web. Sirve una sola vez.");
  openAdmin();
};
