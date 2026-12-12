// Mi cuenta: cada persona cambia su propio usuario y su contraseña.
$("#bAcc").onclick = () => {
  const own = me.email.endsWith("@galeria.local");      // con correo real solo se cambia la contraseña
  $("#aUserL").hidden = !own;
  $("#aUser").value = me.username || me.email;
  $("#aOld").value = ""; $("#aNew").value = "";
  $("#acc").showModal();
};
$("#aCancel").onclick = () => $("#acc").close();

$("#accForm").onsubmit = async e => {
  e.preventDefault();
  const name = $("#aUser").value.trim(), oldP = $("#aOld").value, newP = $("#aNew").value;
  const nameChanged = !$("#aUserL").hidden && name && name !== (me.username || me.email);
  if (!newP && !nameChanged) return $("#acc").close();
  try {
    if (newP){
      if (newP.length < 6) return alert("La contraseña nueva necesita al menos 6 caracteres.");
      if (!oldP) return alert("Escribe tu contraseña actual para poder cambiarla.");
      const chk = await sb.auth.signInWithPassword({ email:me.email, password:oldP });
      if (chk.error) return alert("La contraseña actual no es correcta.");
      const up = await sb.auth.updateUser({ password:newP });
      if (up.error) throw up.error;
      await sb.rpc("note_password_change");
    }
    if (nameChanged){
      const { error } = await sb.rpc("set_my_username", { new_name:name });
      if (error) throw error.code === "23505" ? new Error("Ese usuario ya existe. Elige otro.") : error;
      me.username = name;
    }
    $("#whoText").textContent = (me.username || me.email) + " · " + (me.is_admin ? "Administrador" : "Usuario");
    $("#acc").close();
    toast("Cambios guardados.");
  } catch (err){ fail(err); }
};
