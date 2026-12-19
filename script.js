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
// 2B. COUNTDOWN MULTI-AGENDA (RENTANG TANGGAL MULAI - SELESAI, HARI H 00:00)
// =========================================
function parseAgendaDate(rawDateStr) {
    const str = String(rawDateStr || "").trim();
    if (!str) return null;

    let match = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (match) {
        const y = Number(match[1]);
        const m = Number(match[2]) - 1;
        const d = Number(match[3]);
        return new Date(y, m, d, 0, 0, 0, 0);
    }

    match = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (match) {
        const d = Number(match[1]);
        const m = Number(match[2]) - 1;
        const y = Number(match[3]);
        return new Date(y, m, d, 0, 0, 0, 0);
    }

    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0, 0);
    }

    return null;
}

async function loadAgendaCountdowns() {
    const container = document.getElementById('countdownContainer');
    if (!container) return;

    try {
        const response = await fetch(`${AGENDA_SHEET_URL}?action=agenda&t=${Date.now()}`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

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
            if (endDate.getTime() < startDate.getTime()) {
                endDate = startDate;
            }

            const endOfDayMs = new Date(
                endDate.getFullYear(),
                endDate.getMonth(),
                endDate.getDate(),
                23, 59, 59, 999
            ).getTime();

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

            const startShort = entry.startDate.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
            const endShort = entry.endDate.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });

            const formattedDate = isSameDay
                ? entry.startDate.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                })
                : `${startShort} s.d. ${endShort}`;

            let statusHtml = "";
            if (diffDays > 0) {
                statusHtml = `
                    <div class="mini-day-box">
                        <span>${diffDays}</span>
                        <small>Hari Lagi</small>
                    </div>
                `;
            } else if (todayMs >= entry.startMs && nowMs <= entry.endOfDayMs) {
                statusHtml = isSameDay
                    ? `<div class="event-started-badge">🎉 Hari Ini Hari H!</div>`
                    : `<div class="event-started-badge">🔥 Sedang Berlangsung</div>`;
            } else {
                statusHtml = `<div class="event-started-badge">✓ Sudah Terlaksana</div>`;
            }

            const cardHtml = `
                <div class="countdown-card-item">
                    <span class="event-badge">AGENDA #${idx + 1}</span>
                    <h3>${escapeHtml(entry.namaAcara)}</h3>
                    <p class="event-date-sub"><i class="fa-regular fa-calendar"></i> ${formattedDate}</p>
                    ${statusHtml}
                </div>
            `;
            container.insertAdjacentHTML('beforeend', cardHtml);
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
        if (gridBtn) gridBtn.classList.add('active');
        if (tickerBtn) tickerBtn.classList.remove('active');
    } else {
        container.classList.remove('grid-mode');
        if (tickerBtn) tickerBtn.classList.add('active');
        if (gridBtn) gridBtn.classList.remove('active');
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

        const cardHTML = `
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
        `;
        galleryTrack.insertAdjacentHTML('beforeend', cardHTML);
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

        const matchesSearch = title.includes(searchQuery) || desc.includes(searchQuery);
        const matchesCategory = currentCategoryFilter === 'all' || cat === currentCategoryFilter;

        return matchesSearch && matchesCategory;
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
    const count = 10;
    const minDistance = 48;
    const placedPositions = [];
    const shuffled = [...modalEmojis].sort(() => 0.5 - Math.random());

    for (let i = 0; i < count; i++) {
        let posX = 0;
        let posY = 0;
        let foundSpot = false;

        for (let attempt = 0; attempt < 25; attempt++) {
            const side = Math.floor(Math.random() * 4);

            if (side === 0) {
                posX = Math.random() * Math.max(20, rect.width - 24);
                posY = -16;
            } else if (side === 1) {
                posX = Math.random() * Math.max(20, rect.width - 24);
                posY = rect.height - 10;
            } else if (side === 2) {
                posX = -16;
                posY = Math.random() * Math.max(20, rect.height - 24);
            } else {
                posX = rect.width - 10;
                posY = Math.random() * Math.max(20, rect.height - 24);
            }

            const isTooClose = placedPositions.some(p => {
                const dx = p.x - posX;
                const dy = p.y - posY;
                return Math.hypot(dx, dy) < minDistance;
            });

            if (!isTooClose) {
                foundSpot = true;
                break;
            }
        }

        if (!foundSpot) continue;

        placedPositions.push({ x: posX, y: posY });

        const span = document.createElement('span');
        span.className = 'modal-edge-emoji';
        span.textContent = shuffled[i % shuffled.length];

        const dx = ((Math.random() * 14) - 7).toFixed(1);
        const dy = (-4 - Math.random() * 10).toFixed(1);
        const rot = ((Math.random() * 32) - 16).toFixed(1);
        const dur = (2 + Math.random() * 2.2).toFixed(2);
        const delay = (Math.random() * 0.8).toFixed(2);

        span.style.left = `${posX}px`;
        span.style.top = `${posY}px`;
        span.style.setProperty('--dx', `${dx}px`);
        span.style.setProperty('--dy', `${dy}px`);
        span.style.setProperty('--rot', `${rot}deg`);
        span.style.setProperty('--dur', `${dur}s`);
        span.style.setProperty('--delay', `${delay}s`);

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
    if (photoModal) photoModal.classList.remove('active');
    document.querySelectorAll('.modal-edge-emoji').forEach(el => el.remove());
    const track = document.getElementById('galleryTrack');
    if (track) track.classList.remove('paused'); 
}

function closeModal(event) {
    if (event.target === photoModal) forceCloseModal();
}

async function likePhoto(rowIndex, buttonElement) {
    const countSpan = buttonElement.querySelector('.like-count');
    let currentLikes = parseInt(countSpan.textContent) || 0;
    currentLikes++;
    countSpan.textContent = currentLikes;

    const targetItem = globalGalleryData.find(item => item.rowIndex === rowIndex);
    if (targetItem) {
        targetItem.Likes = currentLikes;
    }

    const formData = new URLSearchParams();
    formData.append('type', 'like'); 
    formData.append('rowIndex', rowIndex);

    try {
        if (GOOGLE_SCRIPT_URL !== "" && GOOGLE_SCRIPT_URL.includes("https://script.google.com")) {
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

// =========================================
// 5. MINI GAME SPEED MATH (URAIAN + KEYPAD)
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
const leaderboardList = document.getElementById('leaderboardList');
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

        requestAnimationFrame(() => {
            timeDeltaEl.classList.add(deltaClass);
        });

        timeDeltaTimeout = setTimeout(() => {
            timeDeltaEl.classList.remove('plus', 'minus');
        }, 760);
    }

    if (gameTimerBadge) {
        clearTimeout(timerBadgeTimeout);
        gameTimerBadge.classList.remove('time-plus', 'time-minus');

        requestAnimationFrame(() => {
            gameTimerBadge.classList.add(badgeClass);
        });

        timerBadgeTimeout = setTimeout(() => {
            gameTimerBadge.classList.remove('time-plus', 'time-minus');
        }, 480);
    }
}

function startGame() {
    cancelReplayGame();
    score = 0;
    timeLeft = 30;
    isAnswerLocked = false;

    if (currentScoreEl) currentScoreEl.textContent = score;
    renderTimeLeft();

    if (gameStartScreen) gameStartScreen.classList.add('hidden');
    if (gameOverArea) gameOverArea.classList.add('hidden');
    if (gamePlayArea) gamePlayArea.classList.remove('hidden');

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

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function generateMathQuestion() {
    isAnswerLocked = false;
    const types = [
        'add', 'sub', 'mul', 'div',
        'frac_add', 'frac_of', 'percent', 'square', 'sqrt', 'combo'
    ];
    const type = pickRandom(types);

    let questionText = "";
    let answer = 0;

    if (type === 'add') {
        const a = Math.floor(Math.random() * 45) + 5;
        const b = Math.floor(Math.random() * 45) + 5;
        questionText = `${a} + ${b} = ?`;
        answer = a + b;
    } else if (type === 'sub') {
        let a = Math.floor(Math.random() * 50) + 10;
        let b = Math.floor(Math.random() * 40) + 1;
        if (a < b) [a, b] = [b, a];
        questionText = `${a} - ${b} = ?`;
        answer = a - b;
    } else if (type === 'mul') {
        const a = Math.floor(Math.random() * 11) + 2;
        const b = Math.floor(Math.random() * 11) + 2;
        questionText = `${a} × ${b} = ?`;
        answer = a * b;
    } else if (type === 'div') {
        const b = Math.floor(Math.random() * 9) + 2;
        const ans = Math.floor(Math.random() * 11) + 2;
        questionText = `${b * ans} ÷ ${b} = ?`;
        answer = ans;
    } else if (type === 'frac_add') {
        const den = pickRandom([2, 3, 4, 5, 6, 8, 10]);
        const n1 = Math.floor(Math.random() * (den * 2)) + 1;
        const n2 = den - (n1 % den || den);
        questionText = `${n1}/${den} + ${n2}/${den} = ?`;
        answer = (n1 + n2) / den;
    } else if (type === 'frac_of') {
        const den = pickRandom([2, 3, 4, 5, 10]);
        const num = Math.floor(Math.random() * (den - 1)) + 1;
        const base = den * (Math.floor(Math.random() * 6) + 2);
        questionText = `${num}/${den} dari ${base} = ?`;
        answer = (num * base) / den;
    } else if (type === 'percent') {
        const pct = pickRandom([10, 20, 25, 50, 75]);
        const mult = pickRandom([1, 2, 3, 4, 6, 8]);
        const base = (pct === 75 || pct === 25 ? 4 : 10) * mult;
        questionText = `${pct}% dari ${base} = ?`;
        answer = (pct / 100) * base;
    } else if (type === 'square') {
        const n = Math.floor(Math.random() * 12) + 2;
        questionText = `${n}² = ?`;
        answer = n * n;
    } else if (type === 'sqrt') {
        const n = Math.floor(Math.random() * 11) + 2;
        questionText = `√${n * n} = ?`;
        answer = n;
    } else {
        const a = Math.floor(Math.random() * 8) + 2;
        const b = Math.floor(Math.random() * 6) + 2;
        const c = Math.floor(Math.random() * 12) + 1;
        questionText = `${a} × ${b} + ${c} = ?`;
        answer = a * b + c;
    }

    currentAnswerNum = Number(answer.toFixed(2));
    if (questionArea) questionArea.textContent = questionText;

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

    if (isCorrect) {
        score++;
        timeLeft += 2;
        if (currentScoreEl) currentScoreEl.textContent = score;
        renderTimeLeft();
        answerInput.classList.add('is-correct');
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

    setTimeout(() => {
        if (timeLeft > 0) {
            generateMathQuestion();
        }
    }, 320);
}

if (answerInput) {
    answerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitMathAnswer();
        } else if (e.key === 'Escape') {
            clearKeypadValue();
        }
    });
}

function requestReplayGame() {
    if (score === 0) {
        confirmReplayGame();
        return;
    }

    if (replayConfirmBox) replayConfirmBox.classList.remove('hidden');
    if (replayGameBtn) replayGameBtn.classList.add('hidden');
}

function cancelReplayGame() {
    if (replayConfirmBox) replayConfirmBox.classList.add('hidden');
    if (replayGameBtn) replayGameBtn.classList.remove('hidden');
}

function confirmReplayGame() {
    cancelReplayGame();
    startGame();
}

function endGame() {
    isAnswerLocked = true;
    cancelReplayGame();
    if (gamePlayArea) gamePlayArea.classList.add('hidden');
    if (gameOverArea) gameOverArea.classList.remove('hidden');
    if (finalScoreEl) finalScoreEl.textContent = score;
    displayLeaderboard();
}

async function saveScore() {
    const name = playerNameInput ? playerNameInput.value.trim() : "";
    if (!name) {
        alert("Silakan masukkan nama kamu terlebih dahulu!");
        return;
    }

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
        if (LEADERBOARD_SHEET_URL !== "" && LEADERBOARD_SHEET_URL.includes("https://script.google.com")) {
            await fetch(LEADERBOARD_SHEET_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
            });
        }

        if (playerNameInput) playerNameInput.value = "";
        alert("Skor berhasil disimpan ke papan rangking!");

        if (gameOverArea) gameOverArea.classList.add('hidden');
        if (gamePlayArea) gamePlayArea.classList.add('hidden');
        if (gameStartScreen) gameStartScreen.classList.remove('hidden');

        setTimeout(() => {
            displayLeaderboard();
        }, 1200);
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

async function displayLeaderboard() {
    if (!leaderboardList) return;

    try {
        const response = await fetch(`${LEADERBOARD_SHEET_URL}?action=leaderboard`);
        const leaderboard = await response.json();

        if (!leaderboard || leaderboard.length === 0) {
            leaderboardList.innerHTML = `<li style="color: var(--text-muted); padding: 5px 0;">Belum ada skor tercatat. Jadilah yang pertama!</li>`;
            return;
        }

        leaderboardList.innerHTML = "";
        leaderboard.slice(0, 5).forEach((item, index) => {
            const li = document.createElement('li');
            li.style.cssText = "display: flex; justify-content: space-between; padding: 6px 10px; margin-bottom: 6px; background: var(--sky-50); border-radius: 8px; border: 1.5px solid var(--sky-200); font-weight: 600;";

            const nameSpan = document.createElement('span');
            nameSpan.textContent = `#${index + 1} ${item.name}`;

            const scoreSpan = document.createElement('span');
            scoreSpan.className = 'text-blue';
            scoreSpan.textContent = `${item.score} Soal Benar`;

            li.appendChild(nameSpan);
            li.appendChild(scoreSpan);
            leaderboardList.appendChild(li);
        });
    } catch (error) {
        console.error("Gagal memuat papan rangking:", error);
        leaderboardList.innerHTML = `<li style="color: #dc2626; padding: 5px 0;">Gagal memuat papan rangking.</li>`;
    }
}

// =========================================
// 6. FORM ASPIRASI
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
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
}

function updateEventEvalState() {
    const isEventEval = categorySelect && categorySelect.value === "Evaluasi Event";
    if (eventEvalFields) {
        if (isEventEval) {
            eventEvalFields.classList.remove('hidden');
        } else {
            eventEvalFields.classList.add('hidden');
        }
    }
    if (eventNameInput) {
        eventNameInput.required = Boolean(isEventEval);
    }
    if (eventSatisfactionSelect) {
        eventSatisfactionSelect.required = Boolean(isEventEval);
    }
}

function updateEventWordCounter() {
    if (!eventNameInput || !eventWordCountInfo) return;
    const words = countWords(eventNameInput.value);
}

if (anonToggle && identityFields) {
    anonToggle.addEventListener('change', () => {
        if (anonToggle.checked) {
            identityFields.classList.add('hidden');
        } else {
            identityFields.classList.remove('hidden');
        }
    });
}

if (categorySelect) {
    categorySelect.addEventListener('change', updateEventEvalState);
    updateEventEvalState();
}

if (eventNameInput) {
    eventNameInput.addEventListener('input', updateEventWordCounter);
}

if (aspirasiForm) {
    aspirasiForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const isAnon = anonToggle ? anonToggle.checked : true;
        const nameInput = document.getElementById('senderName');
        const classInput = document.getElementById('senderClass');
        const messageInput = document.getElementById('message');

        const senderName = isAnon ? "Anonim" : (nameInput ? nameInput.value.trim() || "Anonim" : "Anonim");
        const senderClass = isAnon ? "-" : (classInput ? classInput.value.trim() || "-" : "-");
        const category = categorySelect ? categorySelect.value : "Aspirasi Sekolah";
        const rawMessage = messageInput ? messageInput.value.trim() : "";

        if (!rawMessage) return;

        let finalMessage = rawMessage;

        if (category === "Evaluasi Event") {
            const eventName = eventNameInput ? eventNameInput.value.trim() : "";
            const satisfaction = eventSatisfactionSelect ? eventSatisfactionSelect.value.trim() : "";
            const wordCount = countWords(eventName);

            if (!eventName) {
                if (formStatus) {
                    formStatus.textContent = "Nama event wajib diisi untuk kategori Evaluasi Event.";
                    formStatus.style.color = "#dc2626";
                }
                if (eventNameInput) eventNameInput.focus();
                return;
            }

            if (wordCount > 20) {
                if (formStatus) {
                    formStatus.textContent = `Nama event maksimal 20 kata (saat ini ${wordCount} kata).`;
                    formStatus.style.color = "#dc2626";
                }
                if (eventNameInput) eventNameInput.focus();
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
            if (GOOGLE_SCRIPT_URL !== "" && GOOGLE_SCRIPT_URL.includes("https://script.google.com")) {
                await fetch(GOOGLE_SCRIPT_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: formData.toString()
                });
            }
            if (formStatus) {
                formStatus.textContent = "✓ Aspirasi dan curhatanmu berhasil dikirim!";
                formStatus.style.color = "#15803d";
            }
        } catch (error) {
            if (formStatus) {
                formStatus.textContent = "Gagal terkirim. Periksa koneksi internetmu.";
                formStatus.style.color = "#dc2626";
            }
        }

        aspirasiForm.reset();
        updateEventEvalState();
        updateEventWordCounter();

        if (anonToggle) {
            anonToggle.checked = true;
            if (identityFields) identityFields.classList.add('hidden');
        }
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Kirim Pesan';
        }

        if (formStatus) {
            setTimeout(() => { formStatus.textContent = ""; }, 6000);
        }
    });
}

// Inisialisasi Saat Halaman Dimuat
window.addEventListener('load', () => {
    loadAgendaCountdowns();
    loadDynamicGalleryTicker();
    displayLeaderboard();
});
