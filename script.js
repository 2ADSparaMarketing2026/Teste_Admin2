const API = "https://doce-encanto-api.site-marketing-ads2026.workers.dev";
let token = "";
let products = [], ingredients = [], movements = [], currentImage = "";
const $ = id => document.getElementById(id);
const money = n => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  return fetch(`${API}${path}`, { ...options, headers }).then(async response => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Erro HTTP ${response.status}`);
    return data;
  });
}
function showNotice(message, error = false) {
  let el = $("apiNotice");
  if (!el) { el = document.createElement("div"); el.id = "apiNotice"; el.className = "api-notice"; document.querySelector(".main")?.prepend(el); }
  el.textContent = message; el.classList.toggle("error", error); el.hidden = false;
  clearTimeout(showNotice.timer); showNotice.timer = setTimeout(() => el.hidden = true, 6000);
}
function moneyValue(v) { return Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function normalizeProduct(p) { return { ...p, kind: "product", price: Number(p.price), stock: Number(p.stock), active: !!p.active, offerPrice: p.offerPrice == null ? null : Number(p.offerPrice) }; }
function normalizeIngredient(p) { return { ...p, kind: "ingredient", price: Number(p.price), stock: Number(p.stock), active: !!p.active, packQty: Number(p.packQty || 1) }; }
async function loadAll() {
  const [p, i] = await Promise.all([api("/api/admin/products"), api("/api/admin/ingredients")]);
  products = (p.products || []).map(normalizeProduct); ingredients = (i.ingredients || []).map(normalizeIngredient);
  render();
}
function switchView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  $("view-" + name)?.classList.add("active");
  document.querySelectorAll("[data-view]").forEach(a => a.classList.toggle("active", a.dataset.view === name));
  const labels = { dashboard: "Visão geral", produtos: "Produtos finais", ingredientes: "Matérias-primas", pedidos: "Pedidos", clientes: "Clientes", relatorios: "Relatórios" };
  $("viewTitle").textContent = labels[name] || name;
}
document.querySelectorAll("[data-view]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); switchView(a.dataset.view); }));
function renderTables() {
  $("productsRows").innerHTML = products.map(p => `<tr><td><div class="item-name"><div class="thumb">${p.image ? `<img src="${p.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:9px">` : "🍰"}</div><b>${esc(p.name)}</b></div></td><td>${esc(p.category || "—")}</td><td>${money(p.price)}</td><td>${p.offer && p.offerPrice ? `<span class="pill">${money(p.offerPrice)}</span>` : "—"}</td><td>${p.stock} ${esc(p.stockUnit || "un.")}</td><td>${p.active ? "Ativo" : "Inativo"}</td><td><button class="action" data-edit="product" data-id="${p.id}">Editar</button> <button class="action danger" data-delete="product" data-id="${p.id}">×</button></td></tr>`).join("") || '<tr><td colspan="7">Nenhum produto cadastrado.</td></tr>';
  $("ingredientsRows").innerHTML = ingredients.map(p => `<tr><td><div class="item-name"><div class="thumb">🌾</div><b>${esc(p.name)}</b></div></td><td>${esc(p.packName || p.stockUnit || "unidade")}</td><td>${p.packQty || 1} ${esc(p.baseUnit || "")}</td><td>${money(p.price)}</td><td>${p.stock} ${esc(p.stockUnit || "un.")}</td><td><button class="action" data-edit="ingredient" data-id="${p.id}">Editar</button> <button class="action danger" data-delete="ingredient" data-id="${p.id}">×</button></td></tr>`).join("") || '<tr><td colspan="6">Nenhum ingrediente cadastrado.</td></tr>';
}
function renderDashboard() {
  $("kProducts").textContent = products.filter(p => p.active).length; $("kIngredients").textContent = ingredients.length;
  $("kStock").textContent = [...products, ...ingredients].reduce((s, x) => s + Number(x.stock), 0); $("kMoves").textContent = "—";
  const ti = ingredients.reduce((s, x) => s + Number(x.stock), 0), tp = products.reduce((s, x) => s + Number(x.stock), 0), sum = ti + tp, pct = sum ? Math.round(ti / sum * 100) : 0;
  $("stockDonut").style.background = `conic-gradient(#31c8e5 0 ${pct}%,#ed799c ${pct}% 100%)`; $("donutPercent").textContent = pct + "%"; $("donutIngredients").textContent = ti; $("donutProducts").textContent = tp;
  $("movementChart").innerHTML = '<p class="muted">O painel de movimentações administrativas será conectado na próxima atualização da API.</p>';
  const all = [...ingredients, ...products]; $("lowStock").innerHTML = all.filter(x => Number(x.stock) <= 3).map(x => `<p class="between"><span>${esc(x.name)}</span><b>${x.stock} ${esc(x.stockUnit || "un.")}</b></p>`).join("") || '<p class="muted">Nenhum item com estoque baixo.</p>';
  $("popularList").innerHTML = products.slice().sort((a,b) => a.name.localeCompare(b.name)).slice(0,4).map(x => `<p class="between"><span>${esc(x.name)}</span><b>${x.stock} ${esc(x.stockUnit || "un.")}</b></p>`).join("") || '<p class="muted">Cadastre produtos para começar.</p>';
  $("ingredientValue").textContent = money(ingredients.reduce((s,x) => s + x.price*x.stock,0)); $("productValue").textContent = money(products.reduce((s,x) => s + x.price*x.stock,0));
}
function render() { renderTables(); renderDashboard(); $("customersRows").innerHTML = '<tr><td colspan="4">A consulta de clientes será ativada quando as rotas de clientes forem adicionadas à API.</td></tr>'; }
function esc(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function openEditor(kind, item = null) {
  const f = $("itemForm"); f.reset(); currentImage = item?.image || ""; f.elements.kind.value = kind; f.elements.id.value = item?.id || "";
  $("formTitle").textContent = (item ? "Editar " : "Cadastrar ") + (kind === "ingredient" ? "matéria-prima" : "produto final");
  $("ingredientFields").classList.toggle("hidden", kind !== "ingredient"); $("offerFields").classList.toggle("hidden", kind !== "product" || !item?.offer); $("offerToggle").checked = !!item?.offer; f.elements.active.checked = item?.active !== false;
  ["name","description","category","price","stock","packName","packQty","baseUnit","stockUnit","offerPrice"].forEach(k => { if (f.elements[k] && item?.[k] !== undefined) f.elements[k].value = item[k]; });
  $("imagePreview").classList.toggle("hidden", !currentImage); if (currentImage) $("imagePreview").src = currentImage; $("itemDialog").showModal();
}
$("addProduct").onclick = () => openEditor("product"); $("addIngredient").onclick = () => openEditor("ingredient"); $("closeItem").onclick = () => $("itemDialog").close();
$("offerToggle").onchange = () => $("offerFields").classList.toggle("hidden", !$("offerToggle").checked);
$("itemForm").elements.imageFile.onchange = e => { const file = e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { $("imagePreview").src = reader.result; $("imagePreview").classList.remove("hidden"); }; reader.readAsDataURL(file); };
async function uploadSelectedImage(file) { const fd = new FormData(); fd.append("file", file); const data = await api("/api/admin/images/upload", { method: "POST", body: fd }); return data.image?.url || ""; }
$("itemForm").onsubmit = async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), kind = d.kind, isIngredient = kind === "ingredient";
  const item = { name: d.name.trim(), description: d.description || "", category: isIngredient ? "Ingredientes" : d.category, price: Number(d.price), stock: Number(d.stock), active: f.elements.active.checked, image: currentImage, stockUnit: d.stockUnit || (isIngredient ? d.packName : "un.") };
  if (isIngredient) Object.assign(item, { packName: d.packName || "unidade", packQty: Number(d.packQty) || 1, baseUnit: d.baseUnit || "unidade" });
  else Object.assign(item, { offer: f.elements.offer.checked, offerPrice: f.elements.offer.checked ? Number(d.offerPrice) : null });
  const file = f.elements.imageFile.files[0]; const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
  try {
    if (file) item.image = await uploadSelectedImage(file);
    const base = isIngredient ? "/api/admin/ingredients" : "/api/admin/products"; const id = d.id;
    await api(id ? `${base}/${encodeURIComponent(id)}` : base, { method: id ? "PATCH" : "POST", body: JSON.stringify(item) });
    $("itemDialog").close(); await loadAll(); showNotice("Item salvo no banco de dados.");
  } catch (err) { showNotice(err.message, true); } finally { btn.disabled = false; }
};
document.addEventListener("click", async e => {
  const edit = e.target.closest("[data-edit]"), del = e.target.closest("[data-delete]");
  if (edit) { const list = edit.dataset.edit === "ingredient" ? ingredients : products; const item = list.find(x => String(x.id) === edit.dataset.id); if (item) openEditor(edit.dataset.edit, item); }
  if (del && confirm("Deseja excluir este item do catálogo?")) { try { const base = del.dataset.delete === "ingredient" ? "/api/admin/ingredients" : "/api/admin/products"; await api(`${base}/${encodeURIComponent(del.dataset.id)}`, { method: "DELETE" }); await loadAll(); showNotice("Item excluído."); } catch (err) { showNotice(err.message, true); } }
});

// Login: token mantido somente na memória desta página.
const gate = document.createElement("section"); gate.className = "auth-gate"; gate.id = "authGate"; gate.innerHTML = `<form class="auth-card" id="adminLogin"><div class="brand">DE<span>✦</span></div><p class="muted">DOCE ENCANTO · ADMIN</p><h1>Acesso administrativo</h1><label>Senha administrativa<input name="secret" type="password" required autocomplete="current-password" placeholder="Digite sua senha"></label><p id="loginError" class="login-error"></p><button class="primary" type="submit">Entrar no painel</button></form>`; document.body.append(gate);
$("adminLogin").onsubmit = async e => { e.preventDefault(); const btn = e.target.querySelector("button"); btn.disabled = true; $("loginError").textContent = ""; try { const data = await fetch(`${API}/api/admin/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret: e.target.elements.secret.value }) }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error || "Falha no login"); return j; }); token = data.token; gate.remove(); await loadAll(); } catch (err) { $("loginError").textContent = err.message; } finally { btn.disabled = false; } };
const topUser = document.querySelector(".topbar .row"); if (topUser) { const out = document.createElement("button"); out.className = "action"; out.textContent = "Sair"; out.onclick = () => { token = ""; location.reload(); }; topUser.append(out); }
