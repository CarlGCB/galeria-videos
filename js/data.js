// Conexión con Supabase y carga de carpetas y vídeos.
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let me = null, folders = [], videos = [], cur = null, favs = new Set(), kindFilter = null;
const byId = id => folders.find(f => f.id === id);

async function loadData(){
  const [f, v] = await Promise.all([
    sb.from("folders").select("*").order("name"),
    sb.from("videos").select("*").order("title")
  ]);
  if (f.error || v.error) return fail(f.error || v.error);
  folders = f.data; videos = v.data;
  const fv = await sb.from("favorites").select("video_id");   // si aún no existe la tabla, simplemente no hay favoritos
  favs = new Set(fv.error ? [] : fv.data.map(r => r.video_id));
}
