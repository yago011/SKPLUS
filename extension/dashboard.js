// ============================================================
//  SK+ PRO v3.0 — Dashboard JS (logica da UI da extensao)
// ============================================================

const $ = (id) => document.getElementById(id);

// ── Elementos
const loginScreen = $("loginScreen");
const mainPanel = $("mainPanel");
const loginKeyInput = $("loginKey");
const loginApiUrlInput = $("loginApiUrl");
const loginError = $("loginError");
const btnLogin = $("btnLogin");
const btnLogout = $("btnLogout");
const userName = $("userName");
const contaSeletor = $("contaSeletor");
const nicknameInput = $("nickname");
const btnMap = $("btnMap");
const openAdsContainer = $("openAdsContainer");
const adsPageSelect = $("adsPageSelect");
const btnOpenAdsPage = $("btnOpenAdsPage");
const btnSwap = $("btnSwap");
const phoneInput = $("phone");
const oldPhoneInput = $("oldPhone");
const taskTwo = $("taskTwo");
const statTotal = $("statTotal");
const statSuccess = $("statSuccess");
const statFailed = $("statFailed");
const statVerified = $("statVerified");
const progressContainer = $("progressContainer");
const progressWave = $("progressWave");
const progressPercent = $("progressPercent");
const progressFill = $("progressFill");
const resultBanner = $("resultBanner");
const logArea = $("logArea");

let currentUser = null;
let currentContas = [];
let apiUrl = "http://localhost:3000";

// ── Log visual
function log(msg, type = "info") {
  const entry = document.createElement("div");
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  logArea.appendChild(entry);
  logArea.scrollTop = logArea.scrollHeight;
}

// ── Inicializacao: verifica se ja tem sessao
chrome.storage.local.get(["sk_jwt", "sk_user", "sk_api_url", "sk_conta_ativa",
  "sk_last_map_nickname", "sk_last_map_count", "sk_last_map_time",
  "sk_mapping_in_progress", "sk_ads_page_index"], async (data) => {

  if (data.sk_api_url) apiUrl = data.sk_api_url;
  loginApiUrlInput.value = apiUrl;

  if (data.sk_jwt && data.sk_user) {
    // Valida JWT com /api/auth/me
    try {
      const res = await fetch(`${apiUrl}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${data.sk_jwt}` }
      });
      if (res.ok) {
        const user = await res.json();
        currentUser = user;
        showPanel(data);
        return;
      }
    } catch (e) {
      console.warn("[SK+] Falha ao validar JWT:", e.message);
    }
    // JWT invalido — limpa e mostra login
    chrome.storage.local.remove(["sk_jwt", "sk_user"]);
  }

  showLogin();
});

function showLogin() {
  loginScreen.classList.remove("hidden");
  mainPanel.classList.add("hidden");
  loginKeyInput.focus();
}

function showPanel(storageData) {
  loginScreen.classList.add("hidden");
  mainPanel.classList.remove("hidden");
  userName.textContent = currentUser.nome;

  // Carrega contas
  loadContas(storageData?.sk_conta_ativa);

  // Restaura estado do ultimo mapeamento
  if (storageData) {
    if (storageData.sk_mapping_in_progress) {
      btnMap.disabled = true;
      btnMap.textContent = 'Mapeando em background...';
      log('Mapeamento em andamento no background. Aguardando resultado...', 'info');
    } else if (storageData.sk_last_map_count !== undefined && storageData.sk_last_map_nickname) {
      const count = storageData.sk_last_map_count;
      const nickname = storageData.sk_last_map_nickname;
      const when = storageData.sk_last_map_time
        ? new Date(storageData.sk_last_map_time).toLocaleTimeString()
        : '';
      nicknameInput.value = nickname;
      handleMapResult(count, storageData.sk_ads_page_index || 0);
      log(`Restaurado: ultimo mapeamento de "${nickname}" - ${count} anuncios (${when})`, 'info');
    }
  }
}

// ── Login
btnLogin.addEventListener("click", async () => {
  const chave = loginKeyInput.value.trim();
  if (!chave) {
    showLoginError("Digite sua chave de acesso.");
    return;
  }

  const customUrl = loginApiUrlInput.value.trim();
  if (customUrl) apiUrl = customUrl;

  btnLogin.disabled = true;
  btnLogin.textContent = "Entrando...";
  loginError.style.display = "none";

  try {
    const res = await fetch(`${apiUrl}/api/auth/extensao`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chave })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `Erro ${res.status}`);
    }

    currentUser = data.user;
    currentContas = data.contas || [];

    // Salva no chrome.storage.local
    await chrome.storage.local.set({
      sk_jwt: data.token,
      sk_user: JSON.stringify(data.user),
      sk_api_url: apiUrl,
    });

    showPanel(null);
    log(`Login OK! Bem-vindo, ${data.user.nome}`, 'success');

    // Popula contas
    populateContas(currentContas);

  } catch (err) {
    showLoginError(err.message);
  } finally {
    btnLogin.disabled = false;
    btnLogin.textContent = "Entrar";
  }
});

function showLoginError(msg) {
  loginError.textContent = msg;
  loginError.style.display = "block";
}

// ── Logout
btnLogout.addEventListener("click", () => {
  chrome.storage.local.remove([
    "sk_jwt", "sk_user", "sk_conta_ativa",
    "sk_last_map_nickname", "sk_last_map_count", "sk_last_map_time",
    "sk_mapping_in_progress", "editLinks", "nickname"
  ]);
  currentUser = null;
  currentContas = [];
  showLogin();
});

// ── Contas
async function loadContas(activeId) {
  try {
    const data = await chrome.storage.local.get(["sk_jwt"]);
    const res = await fetch(`${apiUrl}/api/contas`, {
      headers: { 'Authorization': `Bearer ${data.sk_jwt}` }
    });
    if (res.ok) {
      currentContas = await res.json();
      populateContas(currentContas, activeId);
      log("Contas carregadas da API.", "success");
    } else {
      log("Erro ao carregar contas.", "error");
    }
  } catch (err) {
    log("Erro ao buscar contas: " + err.message, "error");
  }
}

function populateContas(contas, activeId) {
  contaSeletor.innerHTML = '<option value="">Selecione a conta...</option>';
  contas.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.label;
    if (c.id === activeId) opt.selected = true;
    contaSeletor.appendChild(opt);
  });

  // Se tinha conta ativa, restaura
  if (activeId && contas.find(c => c.id === activeId)) {
    contaSeletor.value = activeId;
  }
}

contaSeletor.addEventListener("change", () => {
  chrome.storage.local.set({ sk_conta_ativa: contaSeletor.value });
  log(`Conta ativa alterada para: ${contaSeletor.value || '(nenhuma)'}`, "info");
});

// ── Task 1: Mapear Anuncios
btnMap.addEventListener("click", () => {
  const nickname = nicknameInput.value.trim();
  if (!nickname) {
    log("Digite o apelido da modelo.", "error");
    nicknameInput.focus();
    return;
  }

  btnMap.disabled = true;
  btnMap.textContent = "Mapeando pag. 1...";
  openAdsContainer.style.display = "none";
  chrome.storage.local.set({ sk_ads_page_index: 0 });
  log(`Mapeamento iniciado para: ${nickname}`, "info");

  chrome.runtime.sendMessage({ action: "mapAds", nickname }, (response) => {
    if (chrome.runtime.lastError) {
      log("Aguardando resultado via evento (SW reiniciou durante operacao)...", "info");
      return;
    }
    if (response && response.type === "mapResult") {
      handleMapResult(response.count, 0);
    } else if (response && response.error) {
      log("Erro: " + response.error, "error");
      btnMap.disabled = false;
      btnMap.textContent = "Mapear Anuncios";
    }
  });
});

// ── Helper: finaliza UI do mapeamento
function handleMapResult(count, savedPageIndex = 0) {
  btnMap.disabled = false;
  btnMap.textContent = "Mapear Anuncios";
  if (count === 0) {
    log(`Mapeamento concluido: nenhum anuncio encontrado. Verifique o apelido e a sessao Skokka.`, "error");
    openAdsContainer.style.display = "none";
  } else {
    log(`Mapeamento concluido: ${count} anuncios encontrados.`, "success");

    adsPageSelect.innerHTML = "";
    const CHUNK_SIZE = 10;
    const totalPages = Math.ceil(count / CHUNK_SIZE);
    for (let i = 0; i < totalPages; i++) {
      const start = i * CHUNK_SIZE + 1;
      const end = Math.min((i + 1) * CHUNK_SIZE, count);
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = `Lote ${i + 1} (${start} ao ${end})`;
      adsPageSelect.appendChild(opt);
    }

    if (savedPageIndex < totalPages) {
      adsPageSelect.value = savedPageIndex;
    }

    openAdsContainer.style.display = "block";
  }
  statTotal.textContent = count;
  if (count > 0) taskTwo.style.display = "block";
}

// ── Abrir lotes de anuncios
adsPageSelect.addEventListener("change", () => {
  chrome.storage.local.set({ sk_ads_page_index: adsPageSelect.value });
});

btnOpenAdsPage.addEventListener("click", () => {
  chrome.storage.local.get(["editLinks"], (data) => {
    const rawLinks = data.editLinks || [];
    if (rawLinks.length === 0) {
      log("Nenhum anuncio mapeado para abrir.", "error");
      return;
    }

    const pageIndex = parseInt(adsPageSelect.value, 10);
    const CHUNK_SIZE = 10;
    const chunk = rawLinks.slice(pageIndex * CHUNK_SIZE, pageIndex * CHUNK_SIZE + CHUNK_SIZE);

    log(`Abrindo Lote ${pageIndex + 1} (${chunk.length} anuncios)...`, "info");

    const urls = chunk.map(u => u.replace("/u/post-manage/", "/u/post-update/"));
    urls.forEach(url => {
      chrome.tabs.create({ url, active: false });
    });

    log(`Lote ${pageIndex + 1} aberto com sucesso!`, "success");

    if (pageIndex + 1 < adsPageSelect.options.length) {
      adsPageSelect.value = pageIndex + 1;
    }
    chrome.storage.local.set({ sk_ads_page_index: adsPageSelect.value });
  });
});

// ── Task 2: Trocar Numeros
btnSwap.addEventListener("click", () => {
  const phone = phoneInput.value.trim();
  const oldPhone = oldPhoneInput.value.trim();
  if (!phone) {
    log("Digite o novo numero de telefone.", "error");
    phoneInput.focus();
    return;
  }
  if (!oldPhone) {
    log("Digite o numero antigo para verificacao.", "error");
    oldPhoneInput.focus();
    return;
  }

  btnSwap.disabled = true;
  btnSwap.textContent = "Processando...";
  progressContainer.classList.add("active");
  resultBanner.classList.remove("show");
  statSuccess.textContent = "0";
  statFailed.textContent = "0";
  statVerified.textContent = "-";
  progressFill.style.width = "0%";
  progressPercent.textContent = "0%";
  progressWave.textContent = "Iniciando...";
  log(`Iniciando troca: ${oldPhone} -> ${phone}`, "info");

  chrome.runtime.sendMessage({ action: "swapPhone", phone, oldPhone });
});

// ── Escuta eventos do background.js
chrome.runtime.onMessage.addListener((msg) => {
  // Progresso do mapeamento
  if (msg.type === "mapProgress") {
    btnMap.textContent = `Mapeando pag. ${msg.page}... (${msg.total})`;
    log(`Pag. ${msg.page}: ${msg.total} anuncios encontrados ate agora`, "info");
    return;
  }

  // Resultado final do mapeamento via evento
  if (msg.type === "mapResult") {
    handleMapResult(msg.count, 0);
    return;
  }
  if (msg.type === "mapError") {
    btnMap.disabled = false;
    btnMap.textContent = "Mapear Anuncios";
    log("Erro no mapeamento: " + msg.error, "error");
    return;
  }

  // Progresso das ondas de troca
  if (msg.type === "waveProgress") {
    const pct = msg.total > 0 ? Math.round((msg.completed / msg.total) * 100) : 0;
    progressFill.style.width = pct + "%";
    progressPercent.textContent = pct + "%";
    progressWave.textContent = `Onda ${msg.currentWave}/${msg.totalWaves} - ${msg.completed}/${msg.total}`;
    statSuccess.textContent = msg.completed;
    statFailed.textContent = msg.failed;
    log(`Onda ${msg.currentWave}/${msg.totalWaves}: ${msg.completed} OK, ${msg.failed} falhas (${pct}%)`, "info");
  }

  if (msg.type === "retryStart") {
    progressWave.textContent = `Fila de reserva: ${msg.count} links`;
    log(`Fila de reserva: ${msg.count} links falharam - retentando...`, "info");
  }

  // Conclusao da troca
  if (msg.type === "done") {
    btnSwap.disabled = false;
    btnSwap.textContent = "Trocar Numeros";
    progressFill.style.width = "100%";
    progressPercent.textContent = "100%";

    const ok      = msg.success || 0;
    const falhas  = msg.permanentFails || 0;
    const retried = msg.retried || 0;

    if (falhas === 0) {
      resultBanner.textContent = `Concluido! ${ok} anuncios trocados${retried > 0 ? ` (${retried} recuperados)` : ""}.`;
      resultBanner.className = "result-banner success-banner show";
      log(`Finalizado: ${ok} OK, ${retried} recuperados da reserva. ZERO falhas.`, "success");
    } else {
      resultBanner.textContent = `${ok} OK - ${falhas} falhas permanentes.`;
      resultBanner.className = "result-banner error show";
      log(`Finalizado: ${ok} OK, ${falhas} falhas permanentes.`, "error");
    }
  }
});
