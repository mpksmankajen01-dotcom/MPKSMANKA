const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxt9_q0ZdULvtiWBq3WJVXius2F6bNljUFsNzEpnsV8NwfHw_8RPS0by07e8I5gQUrtvQ/exec"; 
const GALLERY_SHEET_URL = "https://script.google.com/macros/s/AKfycbxt9_q0ZdULvtiWBq3WJVXius2F6bNljUFsNzEpnsV8NwfHw_8RPS0by07e8I5gQUrtvQ/exec"; 
const LEADERBOARD_SHEET_URL = "https://script.google.com/macros/s/AKfycbxt9_q0ZdULvtiWBq3WJVXius2F6bNljUFsNzEpnsV8NwfHw_8RPS0by07e8I5gQUrtvQ/exec";
const AGENDA_SHEET_URL = "https://script.google.com/macros/s/AKfycbxt9_q0ZdULvtiWBq3WJVXius2F6bNljUFsNzEpnsV8NwfHw_8RPS0by07e8I5gQUrtvQ/exec";

// =========================================
// 1. NAVBAR MOBILE TOGGLE
// =========================================
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });

    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('active');
        });
    });
}

// =========================================
// 2. ANIMASI SCROLL REVEAL
// =========================================
const revealElements = document.querySelectorAll('.reveal');

const revealOnScroll = () => {
    const windowHeight = window.innerHeight;
    revealElements.forEach(el => {
        const elementTop = el.getBoundingClientRect().top;
        if (elementTop < windowHeight - 80) {
            el.classList.add('active');
        }
    });
};

window.addEventListener('scroll', revealOnScroll);
window.addEventListener('load', revealOnScroll);

// =========================================
// 2B. COUNTDOWN MULTI-AGENDA
// =========================================
function parseAgendaDate(rawDateStr) {
    const str = String(rawDateStr || "").trim();
    if (!str) return null;

    let match = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0);

    match = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]), 0, 0, 0, 0);

    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0);
    return null;
}

async function loadAgendaCountdowns() {
    const container = document.getElementById('countdownContainer');
    if (!container) return;

    try {
        const response = await fetch(`${AGENDA_SHEET_URL}?action=agenda&t=${Date.now()}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const rawData = await response.json();
        const agendas = Array.isArray(rawData) ? rawData : (rawData.agenda || []);

        if (!agendas || agendas.length === 0) {
            container.innerHTML = `<p style="text-align: center; color: var(--text-muted); width: 100%; padding: 20px;">Belum ada jadwal agenda terdekat.</p>`;
            return;
        }

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayMs = todayStart.getTime();
        const nowMs = Date.now();

        const validItems = [];
        agendas.forEach((item, idx) => {
            const namaAcara = item.namaAcara || item.NamaAcara || item.Judul || `Agenda #${idx + 1}`;
            const startRaw = item.tanggalMulai || item.TanggalMulai || item.tanggal || item.Tanggal || "";
            const endRaw = item.tanggalSelesai || item.TanggalSelesai || startRaw;

            const startDate = parseAgendaDate(startRaw);
            if (!startDate) return;

            let endDate = parseAgendaDate(endRaw) || startDate;
            if (endDate.getTime() < startDate.getTime()) endDate = startDate;

            const endOfDayMs = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999).getTime();

            validItems.push({
                namaAcara,
                startDate,
                endDate,
                startMs: startDate.getTime(),
                endMs: endDate.getTime(),
                endOfDayMs
            });
        });

        if (validItems.length === 0) {
            container.innerHTML = `<p style="text-align: center; color: var(--text-muted); width: 100%; padding: 20px;">Format tanggal agenda belum terbaca.</p>`;
            return;
        }

        validItems.sort((a, b) => a.startMs - b.startMs);
        container.innerHTML = "";

        validItems.forEach((entry, idx) => {
            const diffDays = Math.round((entry.startMs - todayMs) / (1000 * 60 * 60 * 24));
            const isSameDay = entry.startMs === entry.endMs;
            const startShort = entry.startDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
            const endShort = entry.endDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

            const formattedDate = isSameDay
                ? entry.startDate.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                : `${startShort} s.d. ${endShort}`;

            let statusHtml = "";
            if (diffDays > 0) statusHtml = `<div class="mini-day-box"><span>${diffDays}</span><small>Hari Lagi</small></div>`;
            else if (todayMs >= entry.startMs && nowMs <= entry.endOfDayMs) {
                statusHtml = isSameDay
                    ? `<div class="event-started-badge">🎉 Hari Ini Hari H!</div>`
                    : `<div class="event-started-badge">🔥 Sedang Berlangsung</div>`;
            } else statusHtml = `<div class="event-started-badge">✓ Sudah Terlaksana</div>`;

            container.insertAdjacentHTML('beforeend', `
                <div class="countdown-card-item">
                    <span class="event-badge">AGENDA #${idx + 1}</span>
                    <h3>${escapeHtml(entry.namaAcara)}</h3>
                    <p class="event-date-sub"><i class="fa-regular fa-calendar"></i> ${formattedDate}</p>
                    ${statusHtml}
                </div>
            `);
        });
    } catch (error) {
        console.error("Gagal memuat agenda:", error);
        container.innerHTML = `<p style="text-align: center; color: #dc2626; width: 100%; padding: 20px;">Gagal memuat data agenda.</p>`;
    }
}

// =========================================
// 3. GALERI TICKER / GRID, FILTER, PENCARIAN & LIKE
// =========================================
let globalGalleryData = [];
let currentCategoryFilter = 'all';
let currentGalleryMode = 'ticker';

async function loadDynamicGalleryTicker() {
    const galleryTrack = document.getElementById('galleryTrack');
    if (!galleryTrack) return;

    try {
        const response = await fetch(GALLERY_SHEET_URL);
        const data = await response.json();

        if (data && data.length > 0) {
            globalGalleryData = data;
            applyGalleryFilters();
            setupCategoryFilterButtons();
        } else {
            galleryTrack.innerHTML = `<p style="text-align: center; color: var(--text-muted); width: 100%; padding: 40px;">Belum ada data galeri.</p>`;
        }
    } catch (error) {
        console.error("Gagal memuat galeri:", error);
        galleryTrack.innerHTML = `<p style="text-align: center; color: #dc2626; width: 100%; padding: 40px;">Gagal memuat galeri.</p>`;
    }
}

function switchGalleryMode(mode) {
    currentGalleryMode = mode;
    const container = document.getElementById('galleryContainer');
    const tickerBtn = document.getElementById('tickerModeBtn');
    const gridBtn = document.getElementById('gridModeBtn');
    if (!container) return;

    if (mode === 'grid') {
        container.classList.add('grid-mode');
        gridBtn?.classList.add('active');
        tickerBtn?.classList.remove('active');
    } else {
        container.classList.remove('grid-mode');
        tickerBtn?.classList.add('active');
        gridBtn?.classList.remove('active');
    }

    applyGalleryFilters();
}

function renderTickerItems(data) {
    const galleryTrack = document.getElementById('galleryTrack');
    if (!galleryTrack) return;

    galleryTrack.innerHTML = "";
    if (data.length === 0) {
        galleryTrack.innerHTML = `<p style="text-align: center; color: var(--text-muted); width: 100%; padding: 40px;">Tidak ada foto yang cocok dengan pencarian.</p>`;
        return;
    }

    let itemsToRender = data;
    if (currentGalleryMode === 'ticker') {
        itemsToRender = data.length < 4 ? [...data, ...data, ...data] : [...data, ...data];
    }

    itemsToRender.forEach((item) => {
        const title = item.Judul || "Kegiatan MPK";
        const date = item.Tanggal || "-";
        const category = item.Kategori || "Kegiatan";
        const desc = item.Deskripsi || "";
        const img = item.LinkGambar || "LOGO MPK.png";
        const likes = item.Likes || 0;
        const rowIndex = item.rowIndex;
        const tagLabel = category === 'Proker' ? 'Program Kerja' : 'Kegiatan';

        galleryTrack.insertAdjacentHTML('beforeend', `
            <div class="ticker-card" onclick="handleCardClick('${escapeHtml(title)}', '${escapeHtml(String(date))}', '${escapeHtml(desc)}', '${escapeHtml(img)}')">
                <img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" onerror="this.src='LOGO MPK.png'">
                <div class="ticker-card-body">
                    <span class="gallery-tag">${escapeHtml(tagLabel)}</span>
                    <h4>${escapeHtml(title)}</h4>
                    <p style="font-size: 0.82rem; color: var(--text-muted);"><i class="fa-regular fa-calendar"></i> ${escapeHtml(String(date))}</p>
                    <div class="ticker-card-actions" onclick="event.stopPropagation()">
                        <span style="font-size: 0.78rem; font-weight: 600; color: var(--logo-blue);">${escapeHtml(category)}</span>
                        <button class="like-btn" onclick="likePhoto(${Number(rowIndex) || 0}, this)">
                            <i class="fa-solid fa-heart"></i> <span class="like-count">${Number(likes) || 0}</span>
                        </button>
                    </div>
                </div>
            </div>
        `);
    });
}

function setupCategoryFilterButtons() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategoryFilter = btn.getAttribute('data-filter');
            applyGalleryFilters();
        });
    });
}

function applyGalleryFilters() {
    const searchInput = document.getElementById('gallerySearchInput');
    const searchQuery = searchInput ? searchInput.value.toLowerCase() : "";

    const filtered = globalGalleryData.filter(item => {
        const title = (item.Judul || "").toLowerCase();
        const desc = (item.Deskripsi || "").toLowerCase();
        const cat = (item.Kategori || "").trim();
        return (title.includes(searchQuery) || desc.includes(searchQuery)) &&
            (currentCategoryFilter === 'all' || cat === currentCategoryFilter);
    });

    renderTickerItems(filtered);
}

function handleCardClick(title, date, desc, img) {
    const track = document.getElementById('galleryTrack');
    if (track) track.classList.add('paused');
    openModal(title, date, desc, img);
}

// =========================================
// 4. MODAL DETAIL FOTO GALERI, EMOJI ACAK & LIKE
// =========================================
const photoModal = document.getElementById('photoModal');
const modalImg = document.getElementById('modalImg');
const modalDate = document.getElementById('modalDate');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const modalEmojis = ['⭐', '💙', '✨', '🔥', '🌟', '🤍', '💛', '📸'];

function spawnModalEmojis() {
    document.querySelectorAll('.modal-edge-emoji').forEach(el => el.remove());
    const modalContent = document.querySelector('.modal-content');
    if (!modalContent) return;

    const rect = modalContent.getBoundingClientRect();
    const placedPositions = [];
    const shuffled = [...modalEmojis].sort(() => 0.5 - Math.random());

    for (let i = 0; i < 10; i++) {
        let posX = 0, posY = 0, foundSpot = false;
        for (let attempt = 0; attempt < 25; attempt++) {
            const side = Math.floor(Math.random() * 4);
            if (side === 0) { posX = Math.random() * Math.max(20, rect.width - 24); posY = -16; }
            else if (side === 1) { posX = Math.random() * Math.max(20, rect.width - 24); posY = rect.height - 10; }
            else if (side === 2) { posX = -16; posY = Math.random() * Math.max(20, rect.height - 24); }
            else { posX = rect.width - 10; posY = Math.random() * Math.max(20, rect.height - 24); }

            if (!placedPositions.some(p => Math.hypot(p.x - posX, p.y - posY) < 48)) {
                foundSpot = true;
                break;
            }
        }
        if (!foundSpot) continue;
        placedPositions.push({ x: posX, y: posY });

        const span = document.createElement('span');
        span.className = 'modal-edge-emoji';
        span.textContent = shuffled[i % shuffled.length];
        span.style.left = `${posX}px`;
        span.style.top = `${posY}px`;
        span.style.setProperty('--dx', `${((Math.random() * 14) - 7).toFixed(1)}px`);
        span.style.setProperty('--dy', `${(-4 - Math.random() * 10).toFixed(1)}px`);
        span.style.setProperty('--rot', `${((Math.random() * 32) - 16).toFixed(1)}deg`);
        span.style.setProperty('--dur', `${(2 + Math.random() * 2.2).toFixed(2)}s`);
        span.style.setProperty('--delay', `${(Math.random() * 0.8).toFixed(2)}s`);
        modalContent.appendChild(span);
    }
}

function openModal(title, date, desc, imgSrc) {
    if (modalTitle && modalDate && modalDesc && modalImg && photoModal) {
        modalTitle.textContent = title;
        modalDate.textContent = date;
        modalDesc.textContent = desc;
        modalImg.src = imgSrc;
        photoModal.classList.add('active');
        setTimeout(spawnModalEmojis, 50);
    }
}

function forceCloseModal() {
    photoModal?.classList.remove('active');
    document.querySelectorAll('.modal-edge-emoji').forEach(el => el.remove());
    document.getElementById('galleryTrack')?.classList.remove('paused');
}

function closeModal(event) {
    if (event.target === photoModal) forceCloseModal();
}

async function likePhoto(rowIndex, buttonElement) {
    const countSpan = buttonElement.querySelector('.like-count');
    let currentLikes = (parseInt(countSpan.textContent) || 0) + 1;
    countSpan.textContent = currentLikes;

    const targetItem = globalGalleryData.find(item => item.rowIndex === rowIndex);
    if (targetItem) targetItem.Likes = currentLikes;

    const formData = new URLSearchParams();
    formData.append('type', 'like');
    formData.append('rowIndex', rowIndex);

    try {
        if (GOOGLE_SCRIPT_URL.includes("https://script.google.com")) {
            await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
            });
        }
    } catch (error) {
        console.error("Gagal menyimpan like:", error);
    }
}

function escapeHtml(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function replayAnimation(el, className, durationMs = 450) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    setTimeout(() => el.classList.remove(className), durationMs);
}

// =========================================
// 5. TAB SWITCHER, RESET & PAPAN RANGKING
// =========================================
let activeLeaderboardMode = 'kantin';
let leaderboardCache = [];
let leaderboardRequestSeq = 0;
let tabSwitchTimeout = null;

const leaderboardList = document.getElementById('leaderboardList');
const leaderboardModeLabel = document.getElementById('leaderboardModeLabel');

function syncMinigameHeader(mode) {
    const subEl = document.getElementById('minigameSubtitle');
    const titleEl = document.getElementById('minigameTitle');
    const descEl = document.getElementById('minigameDesc');

    if (mode === 'math') {
        if (subEl) subEl.textContent = 'Tantangan Kecepatan & Hitung';
        if (titleEl) titleEl.innerHTML = 'Speed Math <span class="text-blue">30 Detik</span>';
        if (descEl) descEl.textContent = 'Jawab soal operasi bilangan matematika sebanyak mungkin dalam waktu 30 detik dan raih posisi teratas di papan rangking!';
        if (leaderboardModeLabel) leaderboardModeLabel.textContent = 'Speed Math';
    } else {
        if (subEl) subEl.textContent = 'Manajemen Pesanan & Stok';
        if (titleEl) titleEl.innerHTML = 'Bantu Ibu Kantin <span class="text-blue">35 Detik</span>';
        if (descEl) descEl.textContent = 'Layani antrean pembeli tanpa nama, atur stok dan waktu masak makanan, lalu sajikan pesanan sesuai gelembung bicara sebelum waktu habis.';
        if (leaderboardModeLabel) leaderboardModeLabel.textContent = 'Bantu Ibu Kantin';
    }
}

function filterLeaderboardByMode(rows, mode) {
    return (Array.isArray(rows) ? rows : []).filter(item => {
        const rawName = String(item.name || '');
        const isKantinRow = item.game === 'kantin' || /^\[kantin\]/i.test(rawName);
        return mode === 'kantin' ? isKantinRow : !isKantinRow;
    });
}

function renderLeaderboardRows(rows, mode) {
    if (!leaderboardList) return;
    const filtered = filterLeaderboardByMode(rows, mode);

    if (filtered.length === 0) {
        leaderboardList.innerHTML = `<li style="color: var(--text-muted); padding: 5px 0;">Belum ada skor tercatat untuk mode ini. Jadilah yang pertama!</li>`;
        return;
    }

    leaderboardList.innerHTML = '';
    filtered.slice(0, 5).forEach((item, index) => {
        const cleanName = String(item.name || '').replace(/^\[kantin\]\s*/i, '');
        const li = document.createElement('li');
        li.className = 'leaderboard-row-item';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = `#${index + 1} ${cleanName}`;

        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'text-blue';
        scoreSpan.textContent = mode === 'kantin' ? `${item.score} Pesanan` : `${item.score} Soal Benar`;

        li.appendChild(nameSpan);
        li.appendChild(scoreSpan);
        leaderboardList.appendChild(li);
    });
}

function resetKantinToStart() {
    stopKantinLoops();
    cancelReplayKantin();
    kantinScore = 0;
    kantinTimeLeft = 35;
    kantinTargetOrder = [];
    kantinTray = [];
    kantinStock = {};
    kantinCooking = {};
    kantinCookingLockedZero = {};
    setKantinCustomerComment('');

    const scoreEl = document.getElementById('kantinScore');
    const timeEl = document.getElementById('kantinTimeLeft');
    const feedback = document.getElementById('kantinFeedback');
    if (scoreEl) scoreEl.textContent = '0';
    if (timeEl) timeEl.textContent = '35';
    if (feedback) feedback.textContent = '';

    document.getElementById('kantinPlayArea')?.classList.add('hidden');
    document.getElementById('kantinOverArea')?.classList.add('hidden');
    document.getElementById('kantinStartScreen')?.classList.remove('hidden');
}

function resetMathToStart() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    clearTimeout(timeDeltaTimeout);
    clearTimeout(timerBadgeTimeout);
    cancelReplayGame();
    score = 0;
    timeLeft = 30;
    isAnswerLocked = true;

    if (currentScoreEl) currentScoreEl.textContent = '0';
    renderTimeLeft();
    if (answerInput) {
        answerInput.value = '';
        answerInput.classList.remove('is-correct', 'is-wrong');
        answerInput.disabled = true;
    }

    gamePlayArea?.classList.add('hidden');
    gameOverArea?.classList.add('hidden');
    gameStartScreen?.classList.remove('hidden');
}

function switchMiniGameTab(mode) {
    const isKantin = mode === 'kantin';
    const kantinArea = document.getElementById('kantinGameArea');
    const mathArea = document.getElementById('mathGameArea');
    const currentArea = kantinArea && !kantinArea.classList.contains('hidden') ? kantinArea : mathArea;
    const targetArea = isKantin ? kantinArea : mathArea;

    document.getElementById('tabKantin')?.classList.toggle('active', isKantin);
    document.getElementById('tabSpeedMath')?.classList.toggle('active', !isKantin);

    resetKantinToStart();
    resetMathToStart();

    clearTimeout(tabSwitchTimeout);
    syncMinigameHeader(mode);
    displayLeaderboard(mode);

    const currentCard = currentArea?.querySelector('.game-card-box');
    const targetCard = targetArea?.querySelector('.game-card-box');

    const finishSwitch = () => {
        if (currentCard) currentCard.classList.remove('is-leaving', 'is-entering');
        kantinArea?.classList.toggle('hidden', !isKantin);
        mathArea?.classList.toggle('hidden', isKantin);

        if (targetCard) {
            targetCard.classList.remove('is-leaving');
            replayAnimation(targetCard, 'is-entering', 300);
        }
    };

    if (currentCard && targetCard && currentArea !== targetArea) {
        currentCard.classList.remove('is-entering');
        currentCard.classList.add('is-leaving');
        tabSwitchTimeout = setTimeout(finishSwitch, 200);
    } else {
        finishSwitch();
    }
}

async function displayLeaderboard(mode = activeLeaderboardMode) {
    activeLeaderboardMode = mode;
    if (!leaderboardList) return;

    const reqId = ++leaderboardRequestSeq;

    if (leaderboardCache.length > 0) {
        renderLeaderboardRows(leaderboardCache, mode);
    } else {
        leaderboardList.innerHTML = `<li style="color: var(--text-muted); padding: 5px 0;">Memuat papan rangking...</li>`;
    }

    try {
        const response = await fetch(`${LEADERBOARD_SHEET_URL}?action=leaderboard&t=${Date.now()}`);
        const leaderboard = await response.json();
        if (reqId !== leaderboardRequestSeq) return;

        leaderboardCache = Array.isArray(leaderboard) ? leaderboard : [];
        renderLeaderboardRows(leaderboardCache, activeLeaderboardMode);
    } catch (error) {
        console.error("Gagal memuat papan rangking:", error);
        if (reqId === leaderboardRequestSeq && leaderboardCache.length === 0) {
            leaderboardList.innerHTML = `<li style="color: #dc2626; padding: 5px 0;">Gagal memuat papan rangking.</li>`;
        }
    }
}

// =========================================
// 6. MINI GAME BANTU IBU KANTIN
// =========================================
const KANTIN_BONUS_SEC = 2;
const KANTIN_PENALTY_SEC = 2;

const KANTIN_AVATARS = ['🧑‍🎓', '👩‍🎓', '🧑‍🦱', '👩🏽‍🎓', '🧑🏻‍🎓'];
const KANTIN_MENU = [
    { id: 'nasi_goreng', label: '🍛 Nasi Goreng', prepSec: 3, maxStock: 3 },
    { id: 'mie_ayam', label: '🍜 Mie Ayam', prepSec: 3, maxStock: 3 },
    { id: 'gorengan', label: '🥟 Gorengan', prepSec: 2, maxStock: 5 },
    { id: 'es_teh', label: '🧋 Es Teh', prepSec: 2, maxStock: 6 },
    { id: 'air_mineral', label: '💧 Air Mineral', prepSec: 2, maxStock: 6 },
    { id: 'roti', label: '🥐 Roti Bakar', prepSec: 2, maxStock: 4 }
];

const KANTIN_COMMENTS_OK = [
    '“Mantap, pas banget buat jam istirahat!”',
    '“Makasih ya, gercep banget nyiapinnya.”',
    '“Wah, pas menunya. Langsung sikat!”'
];

const KANTIN_COMMENTS_WRONG = [
    '“Eh, kayaknya ada yang kurang atau beda deh.”',
    '“Wah, bukan pesanan aku nih.”',
    '“Cek lagi ya, nampannya belum pas.”'
];

function getKantinDifficulty(scoreValue = kantinScore) {
    if (scoreValue >= 10) {
        return { level: 4, label: 'Level 4 (Rush Hour)', minItems: 3, maxItems: 5, extraPrepSec: 2, maxTray: 7 };
    }
    if (scoreValue >= 6) {
        return { level: 3, label: 'Level 3 (Padat)', minItems: 3, maxItems: 4, extraPrepSec: 1, maxTray: 6 };
    }
    if (scoreValue >= 3) {
        return { level: 2, label: 'Level 2 (Ramai)', minItems: 2, maxItems: 4, extraPrepSec: 1, maxTray: 6 };
    }
    return { level: 1, label: 'Level 1 (Santai)', minItems: 2, maxItems: 3, extraPrepSec: 0, maxTray: 6 };
}

function getKantinEffectivePrepSec(item, scoreValue = kantinScore) {
    const diff = getKantinDifficulty(scoreValue);
    return Math.max(1, Number(item.prepSec || 2) + diff.extraPrepSec);
}

let kantinScore = 0;
let kantinTimeLeft = 35;
let kantinTimerInterval = null;
let kantinCookInterval = null;
let kantinTargetOrder = [];
let kantinTray = [];
let kantinStock = {};
let kantinCooking = {};
let kantinCookTotal = {};
let kantinCookingLockedZero = {};
let kantinCommentTimeout = null;
let kantinServingLock = false;
let lastPickedKantinId = null;

function stopKantinLoops() {
    if (kantinTimerInterval) { clearInterval(kantinTimerInterval); kantinTimerInterval = null; }
    if (kantinCookInterval) { clearInterval(kantinCookInterval); kantinCookInterval = null; }
    clearTimeout(kantinCommentTimeout);
    kantinServingLock = false;
    kantinCookTotal = {};
}

function initKantinStock() {
    kantinStock = {};
    kantinCooking = {};
    kantinCookTotal = {};
    kantinCookingLockedZero = {};
    KANTIN_MENU.forEach(item => {
        kantinStock[item.id] = item.id === 'es_teh' || item.id === 'air_mineral' ? item.maxStock : 1;
    });
}

function startKantinCookingItem(id, prepSec) {
    const sec = Math.max(1, Number(prepSec) || 2);
    if (kantinCooking[id]) return;
    if ((kantinStock[id] || 0) <= 0) {
        kantinStock[id] = 0;
        kantinCookingLockedZero[id] = true;
    }
    kantinCooking[id] = sec;
    kantinCookTotal[id] = sec;
}

function setKantinCustomerComment(text, tone = '') {
    const el = document.getElementById('kantinCustomerComment');
    const bubble = document.querySelector('.kantin-speech-bubble');
    if (el) {
        el.textContent = text;
        el.classList.remove('is-ok', 'is-warn');
        if (tone) el.classList.add(tone);
    }
    if (bubble) {
        bubble.classList.remove('is-ok', 'is-warn');
        if (tone) replayAnimation(bubble, tone, 420);
    }
}

function triggerKantinTimeDelta(deltaSec) {
    const badge = document.getElementById('kantinTimer');
    const scoreBadge = document.querySelector('#kantinGameArea .game-score-badge');
    if (badge) replayAnimation(badge, deltaSec > 0 ? 'time-plus' : 'time-minus', 480);
    if (deltaSec > 0 && scoreBadge) replayAnimation(scoreBadge, 'is-bump', 340);
}

function randomizeKantinCustomer() {
    const avatarEl = document.getElementById('kantinCustomerAvatar');
    const bubbleEl = document.querySelector('.kantin-speech-bubble');
    if (avatarEl) {
        avatarEl.textContent = pickRandom(KANTIN_AVATARS);
        replayAnimation(avatarEl, 'is-entering', 380);
    }
    if (bubbleEl) replayAnimation(bubbleEl, 'is-entering', 360);
}

function startKantinCookingLoop() {
    if (kantinCookInterval) clearInterval(kantinCookInterval);
    kantinCookInterval = setInterval(() => {
        let changed = false;
        Object.keys(kantinCooking).forEach(id => {
            kantinCooking[id] -= 1;
            changed = true;
            if (kantinCooking[id] <= 0) {
                delete kantinCooking[id];
                delete kantinCookTotal[id];
                delete kantinCookingLockedZero[id];
                const cfg = KANTIN_MENU.find(m => m.id === id);
                const cap = cfg ? cfg.maxStock : 5;
                kantinStock[id] = Math.min(cap, (kantinStock[id] || 0) + 1);
            }
        });
        if (changed) renderKantinMenu();
    }, 1000);
}

function restockAllKantin() {
    KANTIN_MENU.forEach(item => {
        if ((kantinStock[item.id] || 0) < item.maxStock && !kantinCooking[item.id]) {
            startKantinCookingItem(item.id, getKantinEffectivePrepSec(item, kantinScore));
        }
    });
    renderKantinMenu();
}

function generateKantinOrder() {
    randomizeKantinCustomer();
    setKantinCustomerComment('');
    const diff = getKantinDifficulty(kantinScore);
    const count = Math.floor(Math.random() * (diff.maxItems - diff.minItems + 1)) + diff.minItems;
    kantinTargetOrder = [];
    for (let i = 0; i < count; i++) kantinTargetOrder.push(pickRandom(KANTIN_MENU).id);
    kantinTray = [];

    const chipsEl = document.getElementById('kantinOrderChips');
    if (chipsEl) {
        chipsEl.innerHTML = kantinTargetOrder.map(id => {
            const found = KANTIN_MENU.find(m => m.id === id);
            return `<span class="kantin-chip">${escapeHtml(found ? found.label : id)}</span>`;
        }).join('');
    }
    updateKantinTraySummary();
    renderKantinMenu();
}

function handleKantinMenuClick(id) {
    if (kantinServingLock) return;
    const item = KANTIN_MENU.find(m => m.id === id);
    const feedback = document.getElementById('kantinFeedback');
    if (!item) return;

    const currentStock = kantinStock[id] || 0;
    const diff = getKantinDifficulty(kantinScore);

    if (currentStock > 0 && !kantinCookingLockedZero[id]) {
        if (kantinTray.length >= diff.maxTray) {
            if (feedback) {
                feedback.textContent = `Nampan penuh (maks. ${diff.maxTray} item). Sajikan atau kosongkan dulu.`;
                feedback.style.color = '#dc2626';
            }
            return;
        }
        kantinStock[id] = currentStock - 1;
        kantinTray.push(id);
        lastPickedKantinId = id;
        if (feedback) {
            feedback.textContent = `+ ${item.label} masuk ke nampan.`;
            feedback.style.color = '#15803d';
        }
        updateKantinTraySummary();
        renderKantinMenu();
        return;
    }

    if (!kantinCooking[id]) {
        const effPrep = getKantinEffectivePrepSec(item, kantinScore);
        kantinStock[id] = 0;
        startKantinCookingItem(item.id, effPrep);
        lastPickedKantinId = id;
        if (feedback) {
            feedback.textContent = `Stok ${item.label} habis (tetap 0). Memulai masak/isi ulang ${effPrep}s — belum masuk nampan.`;
            feedback.style.color = '#b45309';
        }
        setKantinCustomerComment(`“Ditunggu ya, ${item.label} lagi disiapkan (${effPrep}s).”`, '');
        renderKantinMenu();
        return;
    }

    if (feedback) {
        feedback.textContent = `${item.label} masih disiapkan (${kantinCooking[id]}s lagi), stok tetap 0.`;
        feedback.style.color = '#475569';
    }
}

function renderKantinMenu() {
    const grid = document.getElementById('kantinMenuGrid');
    if (!grid) return;
    grid.innerHTML = '';

    KANTIN_MENU.forEach(item => {
        const cookingLeft = kantinCooking[item.id];
        const stock = cookingLeft ? 0 : (kantinStock[item.id] || 0);
        const isEmpty = stock <= 0 && !cookingLeft;
        const effPrep = getKantinEffectivePrepSec(item, kantinScore);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = [
            'kantin-item-btn',
            cookingLeft ? 'is-cooking' : '',
            isEmpty ? 'is-empty' : '',
            lastPickedKantinId === item.id ? 'is-picked' : ''
        ].filter(Boolean).join(' ');

        let statusText = `Stok: ${stock}`;
        let badgeInner = '';
        let pct = 0;

        if (cookingLeft) {
            const total = Math.max(1, kantinCookTotal[item.id] || effPrep || 1);
            pct = Math.max(0, Math.min(100, Math.round(((total - cookingLeft) / total) * 100)));
            statusText = `Stok: 0 · ${cookingLeft}s`;
            badgeInner = `<span class="kantin-item-badge">MEMASAK</span>`;
        } else if (isEmpty) {
            statusText = `Stok: 0 · Klik (${effPrep}s)`;
            badgeInner = `<span class="kantin-item-badge">STOK HABIS</span>`;
        }

        btn.innerHTML = `
            <span>${escapeHtml(item.label)}</span>
            <span class="kantin-item-meta">${escapeHtml(statusText)}</span>
            <span class="kantin-item-badge-slot">${badgeInner}</span>
            <div class="kantin-cook-track" aria-hidden="true">
                <div class="kantin-cook-fill" style="width:${pct}%;"></div>
            </div>
        `;
        btn.onclick = () => handleKantinMenuClick(item.id);
        grid.appendChild(btn);
    });

    if (lastPickedKantinId) {
        const idToClear = lastPickedKantinId;
        lastPickedKantinId = null;
        setTimeout(() => {
            grid.querySelectorAll('.is-picked').forEach(el => {
                if (el.textContent.includes(idToClear)) el.classList.remove('is-picked');
            });
        }, 300);
    }
}

function clearKantinTray() {
    if (kantinServingLock) return;
    kantinTray.forEach(id => {
        if (kantinCookingLockedZero[id] || kantinCooking[id]) return;
        const cfg = KANTIN_MENU.find(m => m.id === id);
        const cap = cfg ? cfg.maxStock : 6;
        kantinStock[id] = Math.min(cap, (kantinStock[id] || 0) + 1);
    });
    kantinTray = [];
    updateKantinTraySummary();
    renderKantinMenu();
}

function updateKantinTraySummary() {
    const el = document.getElementById('kantinTraySummary');
    if (!el) return;
    if (kantinTray.length === 0) {
        el.textContent = 'Kosong';
        return;
    }

    const counts = {};
    kantinTray.forEach(id => {
        counts[id] = (counts[id] || 0) + 1;
    });

    el.textContent = Object.keys(counts)
        .map(id => {
            const cfg = KANTIN_MENU.find(m => m.id === id);
            const label = cfg ? cfg.label : id;
            return counts[id] > 1 ? `${label} ×${counts[id]}` : label;
        })
        .join(', ');
}

function serveKantinOrder() {
    if (kantinServingLock) return;
    const feedback = document.getElementById('kantinFeedback');
    const a = [...kantinTargetOrder].sort().join(',');
    const b = [...kantinTray].sort().join(',');
    const isMatch = a === b;

    clearTimeout(kantinCommentTimeout);

    if (isMatch) {
        kantinScore++;
        kantinTimeLeft += KANTIN_BONUS_SEC;
        const diff = getKantinDifficulty(kantinScore);
        setKantinCustomerComment(pickRandom(KANTIN_COMMENTS_OK), 'is-ok');
        triggerKantinTimeDelta(KANTIN_BONUS_SEC);
        if (feedback) {
            feedback.textContent = `✓ Pesanan pas! +${KANTIN_BONUS_SEC}s (${diff.label})`;
            feedback.style.color = '#15803d';
        }
    } else {
        kantinTimeLeft = Math.max(0, kantinTimeLeft - KANTIN_PENALTY_SEC);
        setKantinCustomerComment(pickRandom(KANTIN_COMMENTS_WRONG), 'is-warn');
        triggerKantinTimeDelta(-KANTIN_PENALTY_SEC);
        if (feedback) {
            feedback.textContent = `✕ Kurang tepat! -${KANTIN_PENALTY_SEC}s`;
            feedback.style.color = '#dc2626';
        }
        kantinTray.forEach(id => {
            if (kantinCookingLockedZero[id] || kantinCooking[id]) return;
            const cfg = KANTIN_MENU.find(m => m.id === id);
            const cap = cfg ? cfg.maxStock : 6;
            kantinStock[id] = Math.min(cap, (kantinStock[id] || 0) + 1);
        });
        kantinTray = [];
        updateKantinTraySummary();
        renderKantinMenu();
    }

    const scoreEl = document.getElementById('kantinScore');
    const timeEl = document.getElementById('kantinTimeLeft');
    if (scoreEl) scoreEl.textContent = kantinScore;
    if (timeEl) timeEl.textContent = kantinTimeLeft;

    if (kantinTimeLeft <= 0) {
        endKantinGame();
        return;
    }

    kantinServingLock = true;
    kantinCommentTimeout = setTimeout(() => {
        kantinServingLock = false;
        generateKantinOrder();
    }, 1400);
}

function startKantinGame() {
    cancelReplayKantin();
    stopKantinLoops();
    kantinScore = 0;
    kantinTimeLeft = 35;
    initKantinStock();
    generateKantinOrder();
    startKantinCookingLoop();

    const scoreEl = document.getElementById('kantinScore');
    const timeEl = document.getElementById('kantinTimeLeft');
    const feedback = document.getElementById('kantinFeedback');
    if (scoreEl) scoreEl.textContent = kantinScore;
    if (timeEl) timeEl.textContent = kantinTimeLeft;
    if (feedback) feedback.textContent = '';

    document.getElementById('kantinStartScreen')?.classList.add('hidden');
    document.getElementById('kantinOverArea')?.classList.add('hidden');
    document.getElementById('kantinPlayArea')?.classList.remove('hidden');

    kantinTimerInterval = setInterval(() => {
        kantinTimeLeft--;
        if (timeEl) timeEl.textContent = Math.max(0, kantinTimeLeft);
        if (kantinTimeLeft <= 0) endKantinGame();
    }, 1000);
}

function requestReplayKantin() {
    if (kantinScore === 0) { confirmReplayKantin(); return; }
    document.getElementById('kantinReplayConfirmBox')?.classList.remove('hidden');
    document.getElementById('replayKantinBtn')?.classList.add('hidden');
}

function cancelReplayKantin() {
    document.getElementById('kantinReplayConfirmBox')?.classList.add('hidden');
    document.getElementById('replayKantinBtn')?.classList.remove('hidden');
}

function confirmReplayKantin() {
    cancelReplayKantin();
    startKantinGame();
}

function endKantinGame() {
    stopKantinLoops();
    cancelReplayKantin();
    document.getElementById('kantinPlayArea')?.classList.add('hidden');
    document.getElementById('kantinOverArea')?.classList.remove('hidden');
    const finalEl = document.getElementById('kantinFinalScore');
    if (finalEl) finalEl.textContent = kantinScore;
    displayLeaderboard('kantin');
}

async function saveKantinScore() {
    const input = document.getElementById('kantinPlayerName');
    const name = input ? input.value.trim() : '';
    if (!name) { alert("Silakan masukkan nama kamu terlebih dahulu!"); return; }

    const saveBtn = document.getElementById('saveKantinScoreBtn');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...';
    }

    const formData = new URLSearchParams();
    formData.append('type', 'leaderboard');
    formData.append('game', 'kantin');
    formData.append('name', `[Kantin] ${name}`);
    formData.append('score', kantinScore);

    try {
        if (LEADERBOARD_SHEET_URL.includes("https://script.google.com")) {
            await fetch(LEADERBOARD_SHEET_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
            });
        }
        leaderboardCache.push({ game: 'kantin', name: `[Kantin] ${name}`, score: kantinScore });
        leaderboardCache.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
        renderLeaderboardRows(leaderboardCache, 'kantin');

        if (input) input.value = '';
        alert("Skor kantin berhasil disimpan ke papan rangking!");
        document.getElementById('kantinOverArea')?.classList.add('hidden');
        document.getElementById('kantinStartScreen')?.classList.remove('hidden');
        setTimeout(() => displayLeaderboard('kantin'), 1200);
    } catch (error) {
        console.error("Gagal menyimpan skor kantin:", error);
        alert("Gagal menyimpan skor ke papan rangking.");
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Simpan Skor ke Papan Rangking';
        }
    }
}

// =========================================
// 7. MINI GAME SPEED MATH (URAIAN + KEYPAD)
// =========================================
let score = 0;
let timeLeft = 30;
let timerInterval = null;
let currentAnswerNum = 0;
let isAnswerLocked = false;
let timeDeltaTimeout = null;
let timerBadgeTimeout = null;

const gameStartScreen = document.getElementById('gameStartScreen');
const gamePlayArea = document.getElementById('gamePlayArea');
const gameOverArea = document.getElementById('gameOverArea');
const questionArea = document.getElementById('gameQuestionArea');
const timeDeltaEl = document.getElementById('gameTimeDelta');
const answerInput = document.getElementById('gameAnswerInput');
const gameTimerBadge = document.getElementById('gameTimer');
const currentScoreEl = document.getElementById('currentScore');
const timeLeftEl = document.getElementById('timeLeft');
const finalScoreEl = document.getElementById('finalScore');
const playerNameInput = document.getElementById('playerName');
const replayConfirmBox = document.getElementById('replayConfirmBox');
const replayGameBtn = document.getElementById('replayGameBtn');

function renderTimeLeft() {
    if (timeLeftEl) timeLeftEl.textContent = Math.max(0, timeLeft);
}

function triggerTimeDeltaAnim(deltaSeconds) {
    const deltaClass = deltaSeconds > 0 ? 'plus' : 'minus';
    const badgeClass = deltaSeconds > 0 ? 'time-plus' : 'time-minus';

    if (timeDeltaEl) {
        clearTimeout(timeDeltaTimeout);
        timeDeltaEl.textContent = deltaSeconds > 0 ? `+${deltaSeconds}s` : `${deltaSeconds}s`;
        timeDeltaEl.classList.remove('plus', 'minus');
        requestAnimationFrame(() => timeDeltaEl.classList.add(deltaClass));
        timeDeltaTimeout = setTimeout(() => timeDeltaEl.classList.remove('plus', 'minus'), 760);
    }

    if (gameTimerBadge) {
        clearTimeout(timerBadgeTimeout);
        gameTimerBadge.classList.remove('time-plus', 'time-minus');
        requestAnimationFrame(() => gameTimerBadge.classList.add(badgeClass));
        timerBadgeTimeout = setTimeout(() => gameTimerBadge.classList.remove('time-plus', 'time-minus'), 480);
    }
}

function startGame() {
    cancelReplayGame();
    score = 0;
    timeLeft = 30;
    isAnswerLocked = false;

    if (currentScoreEl) currentScoreEl.textContent = score;
    renderTimeLeft();

    gameStartScreen?.classList.add('hidden');
    gameOverArea?.classList.add('hidden');
    gamePlayArea?.classList.remove('hidden');

    generateMathQuestion();

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeLeft--;
        renderTimeLeft();
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endGame();
        }
    }, 1000);
}

function generateMathQuestion() {
    isAnswerLocked = false;
    const types = ['add', 'sub', 'mul', 'div', 'frac_add', 'frac_of', 'percent', 'square', 'sqrt', 'combo'];
    const type = pickRandom(types);
    let questionText = "", answer = 0;

    if (type === 'add') {
        const a = Math.floor(Math.random() * 45) + 5, b = Math.floor(Math.random() * 45) + 5;
        questionText = `${a} + ${b} = ?`; answer = a + b;
    } else if (type === 'sub') {
        let a = Math.floor(Math.random() * 50) + 10, b = Math.floor(Math.random() * 40) + 1;
        if (a < b) [a, b] = [b, a];
        questionText = `${a} - ${b} = ?`; answer = a - b;
    } else if (type === 'mul') {
        const a = Math.floor(Math.random() * 11) + 2, b = Math.floor(Math.random() * 11) + 2;
        questionText = `${a} × ${b} = ?`; answer = a * b;
    } else if (type === 'div') {
        const b = Math.floor(Math.random() * 9) + 2, ans = Math.floor(Math.random() * 11) + 2;
        questionText = `${b * ans} ÷ ${b} = ?`; answer = ans;
    } else if (type === 'frac_add') {
        const den = pickRandom([2, 3, 4, 5, 6, 8, 10]), n1 = Math.floor(Math.random() * (den * 2)) + 1;
        const n2 = den - (n1 % den || den);
        questionText = `${n1}/${den} + ${n2}/${den} = ?`; answer = (n1 + n2) / den;
    } else if (type === 'frac_of') {
        const den = pickRandom([2, 3, 4, 5, 10]), num = Math.floor(Math.random() * (den - 1)) + 1;
        const base = den * (Math.floor(Math.random() * 6) + 2);
        questionText = `${num}/${den} dari ${base} = ?`; answer = (num * base) / den;
    } else if (type === 'percent') {
        const pct = pickRandom([10, 20, 25, 50, 75]), mult = pickRandom([1, 2, 3, 4, 6, 8]);
        const base = (pct === 75 || pct === 25 ? 4 : 10) * mult;
        questionText = `${pct}% dari ${base} = ?`; answer = (pct / 100) * base;
    } else if (type === 'square') {
        const n = Math.floor(Math.random() * 12) + 2;
        questionText = `${n}² = ?`; answer = n * n;
    } else if (type === 'sqrt') {
        const n = Math.floor(Math.random() * 11) + 2;
        questionText = `√${n * n} = ?`; answer = n;
    } else {
        const a = Math.floor(Math.random() * 8) + 2, b = Math.floor(Math.random() * 6) + 2, c = Math.floor(Math.random() * 12) + 1;
        questionText = `${a} × ${b} + ${c} = ?`; answer = a * b + c;
    }

    currentAnswerNum = Number(answer.toFixed(2));
    if (questionArea) {
        questionArea.textContent = questionText;
        replayAnimation(questionArea, 'is-entering', 260);
    }

    if (answerInput) {
        answerInput.value = "";
        answerInput.classList.remove('is-correct', 'is-wrong');
        answerInput.disabled = false;
    }
}

function appendKeypadValue(val) {
    if (!answerInput || isAnswerLocked) return;
    if (val === '.' && answerInput.value.includes('.')) return;
    if (answerInput.value.length >= 8) return;
    answerInput.value += val;
}

function backspaceKeypadValue() {
    if (!answerInput || isAnswerLocked) return;
    answerInput.value = answerInput.value.slice(0, -1);
}

function clearKeypadValue() {
    if (!answerInput || isAnswerLocked) return;
    answerInput.value = "";
}

function submitMathAnswer() {
    if (!answerInput || isAnswerLocked) return;
    const raw = answerInput.value.trim();
    if (!raw || raw === '.') return;

    const userVal = Number(raw);
    if (Number.isNaN(userVal)) return;

    isAnswerLocked = true;
    answerInput.disabled = true;

    const isCorrect = Math.abs(userVal - currentAnswerNum) < 0.01;
    const scoreBadge = document.querySelector('#mathGameArea .game-score-badge');

    if (isCorrect) {
        score++;
        timeLeft += 2;
        if (currentScoreEl) currentScoreEl.textContent = score;
        renderTimeLeft();
        answerInput.classList.add('is-correct');
        if (scoreBadge) replayAnimation(scoreBadge, 'is-bump', 340);
        triggerTimeDeltaAnim(2);
    } else {
        timeLeft = Math.max(0, timeLeft - 2);
        renderTimeLeft();
        answerInput.classList.add('is-wrong');
        triggerTimeDeltaAnim(-2);
    }

    if (timeLeft <= 0) {
        clearInterval(timerInterval);
        setTimeout(endGame, 320);
        return;
    }

    setTimeout(() => { if (timeLeft > 0) generateMathQuestion(); }, 320);
}

if (answerInput) {
    answerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submitMathAnswer(); }
        else if (e.key === 'Escape') { clearKeypadValue(); }
    });
}

function requestReplayGame() {
    if (score === 0) { confirmReplayGame(); return; }
    replayConfirmBox?.classList.remove('hidden');
    replayGameBtn?.classList.add('hidden');
}

function cancelReplayGame() {
    replayConfirmBox?.classList.add('hidden');
    replayGameBtn?.classList.remove('hidden');
}

function confirmReplayGame() {
    cancelReplayGame();
    startGame();
}

function endGame() {
    isAnswerLocked = true;
    cancelReplayGame();
    gamePlayArea?.classList.add('hidden');
    gameOverArea?.classList.remove('hidden');
    if (finalScoreEl) finalScoreEl.textContent = score;
    displayLeaderboard('math');
}

async function saveScore() {
    const name = playerNameInput ? playerNameInput.value.trim() : "";
    if (!name) { alert("Silakan masukkan nama kamu terlebih dahulu!"); return; }

    const saveBtn = document.getElementById('saveScoreBtn');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...';
    }

    const formData = new URLSearchParams();
    formData.append('type', 'leaderboard');
    formData.append('name', name);
    formData.append('score', score);

    try {
        if (LEADERBOARD_SHEET_URL.includes("https://script.google.com")) {
            await fetch(LEADERBOARD_SHEET_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
            });
        }
        leaderboardCache.push({ game: 'math', name, score });
        leaderboardCache.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
        renderLeaderboardRows(leaderboardCache, 'math');

        if (playerNameInput) playerNameInput.value = "";
        alert("Skor berhasil disimpan ke papan rangking!");
        gameOverArea?.classList.add('hidden');
        gamePlayArea?.classList.add('hidden');
        gameStartScreen?.classList.remove('hidden');
        setTimeout(() => displayLeaderboard('math'), 1200);
    } catch (error) {
        console.error("Gagal menyimpan skor:", error);
        alert("Gagal menyimpan skor ke papan rangking.");
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Simpan Skor ke Papan Rangking';
        }
    }
}

// =========================================
// 8. FORM ASPIRASI
// =========================================
const anonToggle = document.getElementById('anonToggle');
const identityFields = document.getElementById('identityFields');
const categorySelect = document.getElementById('category');
const eventEvalFields = document.getElementById('eventEvalFields');
const eventNameInput = document.getElementById('eventName');
const eventSatisfactionSelect = document.getElementById('eventSatisfaction');
const eventWordCountInfo = document.getElementById('eventWordCountInfo');
const aspirasiForm = document.getElementById('aspirasiForm');
const submitBtn = document.getElementById('submitBtn');
const formStatus = document.getElementById('formStatus');

function countWords(text) {
    const trimmed = String(text || "").trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
}

function updateEventEvalState() {
    const isEventEval = categorySelect && categorySelect.value === "Evaluasi Event";
    eventEvalFields?.classList.toggle('hidden', !isEventEval);
    if (eventNameInput) eventNameInput.required = Boolean(isEventEval);
    if (eventSatisfactionSelect) eventSatisfactionSelect.required = Boolean(isEventEval);
}

function updateEventWordCounter() {
    if (!eventNameInput || !eventWordCountInfo) return;
    countWords(eventNameInput.value);
}

anonToggle?.addEventListener('change', () => {
    identityFields?.classList.toggle('hidden', anonToggle.checked);
});

categorySelect?.addEventListener('change', updateEventEvalState);
updateEventEvalState();
eventNameInput?.addEventListener('input', updateEventWordCounter);

aspirasiForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const isAnon = anonToggle ? anonToggle.checked : true;
    const senderName = isAnon ? "Anonim" : (document.getElementById('senderName')?.value.trim() || "Anonim");
    const senderClass = isAnon ? "-" : (document.getElementById('senderClass')?.value.trim() || "-");
    const category = categorySelect ? categorySelect.value : "Aspirasi Sekolah";
    const rawMessage = document.getElementById('message')?.value.trim() || "";
    if (!rawMessage) return;

    let finalMessage = rawMessage;
    if (category === "Evaluasi Event") {
        const eventName = eventNameInput?.value.trim() || "";
        const satisfaction = eventSatisfactionSelect?.value.trim() || "";
        const wordCount = countWords(eventName);
        if (!eventName) {
            if (formStatus) { formStatus.textContent = "Nama event wajib diisi untuk kategori Evaluasi Event."; formStatus.style.color = "#dc2626"; }
            eventNameInput?.focus();
            return;
        }
        if (wordCount > 20) {
            if (formStatus) { formStatus.textContent = `Nama event maksimal 20 kata (saat ini ${wordCount} kata).`; formStatus.style.color = "#dc2626"; }
            eventNameInput?.focus();
            return;
        }
        finalMessage = `${eventName}:${satisfaction}:${rawMessage}`;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengirim Pesan...';
    }

    const formData = new URLSearchParams();
    formData.append('waktu', new Date().toLocaleString('id-ID'));
    formData.append('nama', senderName);
    formData.append('kelas', senderClass);
    formData.append('kategori', category);
    formData.append('pesan', finalMessage);

    try {
        if (GOOGLE_SCRIPT_URL.includes("https://script.google.com")) {
            await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
            });
        }
        if (formStatus) { formStatus.textContent = "✓ Aspirasi dan curhatanmu berhasil dikirim!"; formStatus.style.color = "#15803d"; }
    } catch (error) {
        if (formStatus) { formStatus.textContent = "Gagal terkirim. Periksa koneksi internetmu."; formStatus.style.color = "#dc2626"; }
    }

    aspirasiForm.reset();
    updateEventEvalState();
    updateEventWordCounter();
    if (anonToggle) { anonToggle.checked = true; identityFields?.classList.add('hidden'); }
    if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Kirim Pesan'; }
    if (formStatus) setTimeout(() => { formStatus.textContent = ""; }, 6000);
});

// Inisialisasi Saat Halaman Dimuat
window.addEventListener('load', () => {
    loadAgendaCountdowns();
    loadDynamicGalleryTicker();
    syncMinigameHeader('kantin');
    displayLeaderboard('kantin');
});
