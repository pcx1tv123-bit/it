// ==========================================
// WEBHOOK URL & CONFIGURATION
// ==========================================
const GOOGLE_CHAT_WEBHOOK_URL = "";

// GLOBAL STATE
let autoNotificationEnabled = true;
let notifiedClassIdsForToday = new Set();
let morningNotifiedDateStr = "";
let semesterStartDate = "2026-10-19";

function getWebAppUrl() {
    return window.location.href;
}

// ==========================================
// 4-THEME SYSTEM (บันทึกลง localStorage กด F5 ไม่หาย)
// ==========================================
const THEME_NAMES = {
    nayu: 'NAYU Forest 🌿',
    dark: 'Dark Mode 🌙',
    orizon: 'Orizon Sky ☁️',
    cartoon: 'Tom & Jerry Cream 🧀'
};

function initTheme() {
    const savedTheme = localStorage.getItem('IT4501_theme_v2') || 'nayu';
    applyTheme(savedTheme, false);
}

function setTheme(themeName) {
    applyTheme(themeName, true);
}

function applyTheme(themeName, notify = false) {
    if (!THEME_NAMES[themeName]) themeName = 'nayu';
    
    document.documentElement.setAttribute('data-theme', themeName);
    if (themeName === 'nayu' || themeName === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
    
    localStorage.setItem('IT4501_theme_v2', themeName);

    document.querySelectorAll('.theme-pill').forEach(btn => {
        btn.classList.remove('bg-indigo-600', 'text-white', 'shadow-sm');
        btn.classList.add('opacity-70');
    });
    const activeBtn = document.getElementById(`btn-theme-${themeName}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-indigo-600', 'text-white', 'shadow-sm');
        activeBtn.classList.remove('opacity-70');
    }

    if (notify) {
        showToast(`เปลี่ยนเป็นธีม ${THEME_NAMES[themeName]} แล้ว`);
    }
}

// ==========================================
// APP INIT
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadSavedSettings();
    initClockAndLoop();
    renderTodaySchedule();
    renderWeeklySchedule();
    updateAcademicWeekDisplay();
    initCalendar();
    renderQuickLinks();
});

function loadSavedSettings() {
    semesterStartDate = "2026-10-19";
    const semInput = document.getElementById('semesterStartDateInput');
    if (semInput) semInput.value = semesterStartDate;

    const savedToggle = localStorage.getItem('IT4501_auto_notify');
    if (savedToggle !== null) {
        autoNotificationEnabled = savedToggle === 'true';
        const toggleEl = document.getElementById('autoNotifyToggle');
        if (toggleEl) toggleEl.checked = autoNotificationEnabled;
        updateAutoNotifyUI();
    }
}

function updateSemesterStartDate(newDate) {
    if (!newDate) return;
    semesterStartDate = newDate;
    updateAcademicWeekDisplay();
    showToast('อัปเดตวันเปิดเทอมเรียบร้อยแล้ว');
}

function toggleAutoNotification() {
    const toggleEl = document.getElementById('autoNotifyToggle');
    autoNotificationEnabled = toggleEl ? toggleEl.checked : false;
    localStorage.setItem('IT4501_auto_notify', autoNotificationEnabled);
    updateAutoNotifyUI();
    showToast(autoNotificationEnabled ? 'เปิดการแจ้งเตือนอัตโนมัติแล้ว' : 'ปิดการแจ้งเตือนอัตโนมัติแล้ว');
}

function updateAutoNotifyUI() {
    const dot = document.getElementById('autoNotifyStatusDot');
    const text = document.getElementById('autoNotifyStatusText');
    if (dot && text) {
        if (autoNotificationEnabled) {
            dot.className = "w-3 h-3 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#34d399]";
            text.className = "text-sm font-bold text-emerald-400";
            text.textContent = "เปิดอยู่";
        } else {
            dot.className = "w-3 h-3 rounded-full bg-slate-400";
            text.className = "text-sm font-bold text-slate-400";
            text.textContent = "ปิดอยู่";
        }
    }
}

// ==========================================
// UNLIMITED ACADEMIC WEEK COUNTER
// ==========================================
function calculateAcademicWeek() {
    const start = new Date(semesterStartDate + "T00:00:00");
    const now = new Date();
    const current = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const diffTime = current.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return { weekNum: 0, text: "ยังไม่เปิดเทอม", dateRangeStr: "รอเปิดภาคเรียน" };
    }

    const weekNum = Math.floor(diffDays / 7) + 1;
    
    const weekStart = new Date(start);
    weekStart.setDate(start.getDate() + ((weekNum - 1) * 7));
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const options = { day: 'numeric', month: 'short' };
    const dateRangeStr = `${weekStart.toLocaleDateString('th-TH', options)} - ${weekEnd.toLocaleDateString('th-TH', options)}`;

    return { weekNum, text: `สัปดาห์ที่ ${weekNum}`, dateRangeStr };
}

function updateAcademicWeekDisplay() {
    const weekInfo = calculateAcademicWeek();
    ['headerAcademicWeek', 'liveWeekBadge', 'settingsCurrentWeekStr'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = weekInfo.text;
    });
    const rangeEl = document.getElementById('settingsWeekDateRange');
    if (rangeEl) rangeEl.textContent = weekInfo.dateRangeStr;
}

// ==========================================
// CLOCK & DYNAMIC MONITOR LOOP
// ==========================================
function initClockAndLoop() {
    updateRealtimeStatus();
    setInterval(updateRealtimeStatus, 1000);
}

function updateRealtimeStatus() {
    const now = new Date();

    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const clockEl = document.getElementById('digitalClock');
    if (clockEl) clockEl.textContent = `${hours}:${minutes}:${seconds}`;

    const dayNamesFull = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];
    const monthNamesFull = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    const dateTodayKeyStr = `${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}`;
    const dateStr = `${dayNamesFull[now.getDay()]}ที่ ${now.getDate()} ${monthNamesFull[now.getMonth()]} ${now.getFullYear() + 543}`;
    const dateEl = document.getElementById('currentDateStr');
    if (dateEl) dateEl.textContent = dateStr;

    // Auto Morning Notification (07:00 AM)
    if (autoNotificationEnabled && hours === "07" && minutes === "00" && morningNotifiedDateStr !== dateTodayKeyStr) {
        morningNotifiedDateStr = dateTodayKeyStr;
        notifiedClassIdsForToday.clear();
        sendDailyScheduleToGoogleChat(true);
    }

    evaluateLiveClassStatus(now);
}

// ==========================================
// ฟังก์ชันคำนวณสถานะคาบเรียน + Progress Bar
// ==========================================
function evaluateLiveClassStatus(now) {
    const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const currentDayKey = dayKeys[now.getDay()];
    const daySchedule = MASTER_SCHEDULE[currentDayKey];

    const titleEl = document.getElementById('currentSubjectTitle');
    const subEl = document.getElementById('currentSubjectSub');
    const countdownEl = document.getElementById('timeRemainingCountdown');
    const countdownLabelEl = document.getElementById('countdownLabel');
    const nextSubjectEl = document.getElementById('nextSubjectShort');
    const iconBox = document.getElementById('statusIconBox');
    const progressBar = document.getElementById('classProgressBar');
    const progressPercent = document.getElementById('classProgressPercent');

    document.querySelectorAll('.active-class-card').forEach(el => el.classList.remove('active-class-card'));

    if (!daySchedule) {
        if (titleEl) titleEl.textContent = "วันนี้ไม่มีคาบเรียน (วันหยุด)";
        if (subEl) subEl.textContent = "พักผ่อนให้เต็มที่! ไม่มีตารางเรียนสำหรับวันนี้";
        if (iconBox) iconBox.innerHTML = `<i class="fa-solid fa-mug-hot"></i>`;
        if (progressBar) progressBar.style.width = '100%';
        if (progressPercent) progressPercent.textContent = 'วันหยุด';
        setMidnightCountdown(now, countdownEl, countdownLabelEl, nextSubjectEl);
        return;
    }

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    let currentClass = null;
    let nextClass = null;

    for (let i = 0; i < daySchedule.classes.length; i++) {
        const item = daySchedule.classes[i];
        const [startH, startM] = item.timeStart.split(':').map(Number);
        const [endH, endM] = item.timeEnd.split(':').map(Number);
        const startMins = startH * 60 + startM;
        const endMins = endH * 60 + endM;

        if (nowMinutes >= startMins && nowMinutes < endMins) {
            currentClass = item;
            nextClass = daySchedule.classes[i + 1] || null;
            break;
        } else if (nowMinutes < startMins && !nextClass) {
            nextClass = item;
        }

        if (autoNotificationEnabled && !item.isLunch) {
            const diffToStart = startMins - nowMinutes;
            if (diffToStart === 10 && !notifiedClassIdsForToday.has(item.id)) {
                sendClassReminderWebhook(item, daySchedule.dayName);
                notifiedClassIdsForToday.add(item.id);
            }
        }
    }

    if (currentClass) {
        if (titleEl) titleEl.textContent = currentClass.subject;
        if (subEl) subEl.textContent = currentClass.isLunch ? "ช่วงพักรับประทานอาหารกลางวัน" : `ห้องเรียน: ${currentClass.room} (${currentClass.timeStart} - ${currentClass.timeEnd} น.)`;
        if (iconBox) iconBox.innerHTML = currentClass.isLunch ? `<i class="fa-solid fa-utensils"></i>` : `<i class="fa-solid fa-book-open"></i>`;
        if (countdownLabelEl) countdownLabelEl.textContent = "เวลาคงเหลือในคาบนี้";

        const [startH, startM] = currentClass.timeStart.split(':').map(Number);
        const [endH, endM] = currentClass.timeEnd.split(':').map(Number);
        const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), startH, startM, 0);
        const targetTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), endH, endM, 0);
        
        const totalDurationSecs = Math.max(1, Math.floor((targetTime - startTime) / 1000));
        const remainingSecs = Math.max(0, Math.floor((targetTime - now) / 1000));
        const elapsedSecs = totalDurationSecs - remainingSecs;
        const percent = Math.min(100, Math.max(0, Math.round((elapsedSecs / totalDurationSecs) * 100)));

        const hrs = Math.floor(remainingSecs / 3600);
        const mins = Math.floor((remainingSecs % 3600) / 60);
        const secs = remainingSecs % 60;

        if (countdownEl) {
            countdownEl.textContent = hrs > 0 
                ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
                : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (progressPercent) progressPercent.textContent = `ผ่านไป ${percent}%`;
        if (nextSubjectEl) nextSubjectEl.textContent = nextClass ? nextClass.subject : "หมดคาบเรียนวันนี้";

        const cardEl = document.getElementById(`today-card-${currentClass.id}`);
        if (cardEl) cardEl.classList.add('active-class-card');
    } else {
        const firstClass = daySchedule.classes[0];
        const [firstH, firstM] = firstClass.timeStart.split(':').map(Number);
        const firstMins = firstH * 60 + firstM;

        if (nowMinutes < firstMins) {
            if (titleEl) titleEl.textContent = "ยังไม่ถึงเวลาเริ่มเรียน";
            if (subEl) subEl.textContent = `วิชาแรกเริ่มเวลา ${firstClass.timeStart} น. (${firstClass.subject})`;
            if (iconBox) iconBox.innerHTML = `<i class="fa-solid fa-hourglass-start"></i>`;
            if (countdownLabelEl) countdownLabelEl.textContent = "นับถอยหลังเริ่มวิชาแรก";

            const targetTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), firstH, firstM, 0);
            const totalSecs = Math.max(0, Math.floor((targetTime - now) / 1000));
            const hrs = Math.floor(totalSecs / 3600);
            const mins = Math.floor((totalSecs % 3600) / 60);
            const secs = totalSecs % 60;
            if (countdownEl) countdownEl.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            if (progressBar) progressBar.style.width = `0%`;
            if (progressPercent) progressPercent.textContent = `รอเริ่ม`;
            if (nextSubjectEl) nextSubjectEl.textContent = firstClass.subject;
        } else {
            if (titleEl) titleEl.textContent = "เลิกเรียนแล้วสำหรับวันนี้";
            if (subEl) subEl.textContent = "ไม่มีคาบเรียนต่อแล้ว พักผ่อนตามอัธยาศัย";
            if (iconBox) iconBox.innerHTML = `<i class="fa-solid fa-house"></i>`;
            if (progressBar) progressBar.style.width = `100%`;
            if (progressPercent) progressPercent.textContent = `ครบแล้ว`;
            setMidnightCountdown(now, countdownEl, countdownLabelEl, nextSubjectEl);
        }
    }
}

function setMidnightCountdown(now, countdownEl, countdownLabelEl, nextSubjectEl) {
    if (countdownLabelEl) countdownLabelEl.textContent = "เวลาถอยหลังข้ามวัน";
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const diffSecs = Math.max(0, Math.floor((midnight - now) / 1000));

    const hrs = Math.floor(diffSecs / 3600);
    const mins = Math.floor((diffSecs % 3600) / 60);
    const secs = diffSecs % 60;

    if (countdownEl) {
        countdownEl.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    const nextDayNames = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];
    const nextDayIndex = (now.getDay() + 1) % 7;
    if (nextSubjectEl) nextSubjectEl.textContent = nextDayNames[nextDayIndex];
}

// ==========================================
// รายละเอียดวิชา (MODAL)
// ==========================================
function getClassTimeStatus(item, now = new Date()) {
    const current = now.getHours() * 60 + now.getMinutes();
    const [sh, sm] = item.timeStart.split(':').map(Number);
    const [eh, em] = item.timeEnd.split(':').map(Number);
    if (current >= eh * 60 + em) return 'past';
    if (current >= sh * 60 + sm) return 'current';
    return 'upcoming';
}

function openClassDetails(classId, dayKey) {
    const day = MASTER_SCHEDULE[dayKey];
    const item = day && day.classes.find(c => String(c.id) === String(classId));
    if (!item) return;
    const modal = document.getElementById('classDetailModal');
    if (!modal) return;
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value || 'ยังไม่ได้ระบุ'; };
    set('classDetailSubject', item.subject);
    set('classDetailDay', day.dayName);
    set('classDetailTime', `${item.timeStart} – ${item.timeEnd} น.`);
    set('classDetailRoom', item.isLunch ? 'ช่วงพัก' : item.room);
    set('classDetailTeacher', item.teacher || item.instructor || 'เพิ่มชื่ออาจารย์ใน MASTER_SCHEDULE');
    set('classDetailDescription', item.description || item.note || 'เพิ่มรายละเอียดรายวิชาได้ในข้อมูล MASTER_SCHEDULE');
    const image = document.getElementById('classDetailImage');
    if (image) {
        if (item.image) { image.src = item.image; image.classList.remove('hidden'); }
        else { image.removeAttribute('src'); image.classList.add('hidden'); }
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeClassDetails() {
    const modal = document.getElementById('classDetailModal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
}

// ==========================================
// RENDER TODAY SCHEDULE (3D RPG)
// ==========================================
function renderTodaySchedule() {
    const container = document.getElementById('todayCardsContainer');
    if (!container) return;
    container.innerHTML = '';

    const now = new Date();
    const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const todayKey = dayKeys[now.getDay()];
    const daySchedule = MASTER_SCHEDULE[todayKey];

    const dayNamesFull = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"];
    const dateTitleEl = document.getElementById('todayDateFullStr');
    if (dateTitleEl) dateTitleEl.textContent = `${dayNamesFull[now.getDay()]}ที่ ${now.getDate()} ${now.getFullYear() + 543}`;

    if (!daySchedule) {
        container.innerHTML = `
            <div class="col-span-full rpg-panel p-8 rounded-2xl text-center">
                <i class="fa-solid fa-mug-hot text-4xl opacity-40 mb-2"></i>
                <p class="font-bold font-heading text-lg">วันนี้ไม่มีตารางเรียน</p>
                <p class="text-xs opacity-70">พักผ่อนให้สบาย หรือเตรียมตัวสำหรับวันถัดไป</p>
            </div>
        `;
        return;
    }

    daySchedule.classes.forEach(item => {
        const isLunch = item.isLunch;
        const card = document.createElement('div');
        card.id = `today-card-${item.id}`;
        card.className = `rpg-panel card-3d rounded-2xl p-5 flex flex-col justify-between relative ${item.color}`;

        card.innerHTML = `
            <div class="card-3d-inner flex flex-col h-full justify-between">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-2 flex-wrap">
                        ${getClassTimeStatus(item, new Date()) === 'past' ? `<span class="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200"><i class="fa-solid fa-check-double mr-1"></i>ผ่านแล้ว</span>` : getClassTimeStatus(item, new Date()) === 'current' ? `<span class="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 animate-pulse"><i class="fa-solid fa-circle mr-1"></i>กำลังเรียน</span>` : ''}
                        <span class="px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-2xs">
                            <i class="fa-regular fa-clock text-slate-400 mr-1"></i>${item.timeStart} - ${item.timeEnd}
                        </span>
                        ${isLunch ? `<span class="bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">พักเที่ยง</span>` : ''}
                    </div>
                    ${!isLunch ? `<span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">ห้อง ${item.room}</span>` : ''}
                </div>

                <div class="my-3">
                    <h4 class="text-base font-bold font-heading leading-snug">${item.subject}</h4>
                </div>

                <div class="flex items-center justify-between text-xs border-t border-white/10 pt-3 mt-1">
                    <span class="opacity-70">ห้อง IT.4501</span>
                    <div class="flex items-center gap-3">
                        <button onclick="openClassDetails('${item.id}', '${todayKey}')" class="text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 font-bold flex items-center gap-1 text-xs bg-indigo-50 dark:bg-indigo-950/60 px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800"><i class="fa-solid fa-up-right-and-down-left-from-center"></i> ดูรายละเอียด</button>
                        <button onclick="sendSingleSubjectWebhook('${item.subject}', '${item.timeStart} - ${item.timeEnd}', '${item.room}', '${daySchedule.dayName}')" class="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-bold flex items-center gap-1 text-[11.5px]">
                            <i class="fa-solid fa-share-nodes"></i> แจ้งเข้า Chat
                        </button>
                    </div>
                </div>
            </div>
        `;
        if (getClassTimeStatus(item, now) === 'past') card.classList.add('opacity-75');
        container.appendChild(card);
    });
}

// ==========================================
// RENDER WEEKLY SCHEDULE
// ==========================================
function renderWeeklySchedule() {
    const container = document.getElementById('weeklyScheduleGrid');
    if (!container) return;
    container.innerHTML = '';

    Object.keys(MASTER_SCHEDULE).forEach(dayKey => {
        const day = MASTER_SCHEDULE[dayKey];
        const dayBlock = document.createElement('div');
        dayBlock.className = `weekly-day-block day-section-${dayKey} rpg-panel rounded-2xl border ${day.borderColor} overflow-hidden`;

        let classesHtml = '';
        day.classes.forEach(c => {
            classesHtml += `
                <div class="p-3.5 rounded-xl border ${c.color} flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div class="flex items-start sm:items-center gap-3">
                        <span class="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex-shrink-0">
                            ${c.timeStart} - ${c.timeEnd}
                        </span>
                        <div>
                            <div class="text-sm font-bold font-heading">${c.subject}</div>
                            <div class="text-[11px] opacity-70">${c.isLunch ? 'ช่วงพักรับประทานอาหาร' : 'วิชาเรียนปกติ'}</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                        ${!c.isLunch ? `<span class="text-xs font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">ห้อง ${c.room}</span>` : `<span class="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">พักเที่ยง</span>`}
                        <button onclick="openClassDetails('${c.id}', '${dayKey}')" class="text-xs font-bold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"><i class="fa-solid fa-expand mr-1"></i> ดูรายละเอียด</button>
                    </div>
                </div>
            `;
        });

        dayBlock.innerHTML = `
            <div class="${day.bgColor} px-5 py-3 text-white flex items-center justify-between">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-calendar-day"></i>
                    <h4 class="font-bold font-heading text-base">${day.dayName}</h4>
                </div>
                <span class="text-xs bg-white/20 dark:bg-slate-950/40 px-2.5 py-0.5 rounded-full">${day.classes.filter(x => !x.isLunch).length} วิชา</span>
            </div>
            <div class="p-4 space-y-2.5">${classesHtml}</div>
        `;

        container.appendChild(dayBlock);
    });
}

function filterWeeklyDay(dayKey) {
    document.querySelectorAll('.day-filter-btn').forEach(btn => {
        btn.className = "day-filter-btn px-3 py-1 rounded-full text-xs font-semibold rpg-panel";
    });
    if (event && event.target) {
        event.target.className = "day-filter-btn px-3 py-1 rounded-full text-xs font-semibold bg-indigo-600 text-white shadow-sm";
    }

    const blocks = document.querySelectorAll('.weekly-day-block');
    blocks.forEach(block => {
        if (dayKey === 'all' || block.classList.contains(`day-section-${dayKey}`)) {
            block.style.display = 'block';
        } else {
            block.style.display = 'none';
        }
    });
}

function switchTab(tabKey) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeBtn = document.getElementById(`tabBtn-${tabKey}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }

    document.querySelectorAll('.tab-content').forEach(content => content.classList.add('hidden'));
    const targetContent = document.getElementById(`tabContent-${tabKey}`);
    if (targetContent) targetContent.classList.remove('hidden');
}

function goToQuickLinks() {
    switchTab('today');
    const section = document.getElementById('quickLinksSection');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ==========================================
// WEBHOOK HANDLERS
// ==========================================
async function sendWebhookPayload(payload) {
    try {
        await fetch(GOOGLE_CHAT_WEBHOOK_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(payload)
        });
        showToast('ส่งออกไม่ได้ ผู้พัฒนาได้เอาออกแล้ว! 🚀');
    } catch (err) {
        console.error(err);
        showToast('ไม่สามารถเชื่อมต่อกับ Google Chat Webhook ได้');
    }
}

function testGoogleChatWebhook() {
    const weekInfo = calculateAcademicWeek();
    const webAppUrl = getWebAppUrl();
    const payload = {
        text: `🔔 *[ทดสอบระบบแจ้งเตือนตารางเรียน IT.4501]*\n\n✅ การเชื่อมต่อ Webhook สมบูรณ์ดี!\n📅 *สถานะปัจจุบัน:* ${weekInfo.text}\n⏰ *เวลาทดสอบ:* ${new Date().toLocaleTimeString('th-TH')} น.\n\n🔗 *เข้าชมตารางเรียนออนไลน์:* ${webAppUrl}`
    };
    sendWebhookPayload(payload);
}

function sendDailyScheduleToGoogleChat(isAuto = false) {
    const now = new Date();
    const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const todayKey = dayKeys[now.getDay()];
    const daySchedule = MASTER_SCHEDULE[todayKey];
    const weekInfo = calculateAcademicWeek();
    const webAppUrl = getWebAppUrl();
    const tagText = isAuto ? "🌅 *[สรุปตารางเรียนประจำวันอัตโนมัติ - 07:00 น.]*" : "📅 *[ตารางเรียนประจำวัน ห้อง IT.4501]*";

    if (!daySchedule) {
        sendWebhookPayload({
            text: `${tagText}\n\n📌 *${weekInfo.text}*\n🎉 *วันนี้ไม่มีคาบเรียน (วันหยุด)* พักผ่อนให้เต็มที่ครับ!\n\n🔗 *เข้าชมตารางเรียนออนไลน์:* ${webAppUrl}`
        });
        return;
    }

    let classTextList = daySchedule.classes.map(c => {
        if (c.isLunch) return `🍱 *${c.timeStart} - ${c.timeEnd} น.* : พักรับประทานอาหาร (Lunch)`;
        return `📚 *${c.timeStart} - ${c.timeEnd} น.* : ${c.subject}\n    📍 *ห้องเรียน:* ${c.room}`;
    }).join('\n\n');

    const payload = {
        text: `${tagText}\n🎓 *${weekInfo.text} (${daySchedule.dayName})*\n────────────────────\n\n${classTextList}\n\n────────────────────\n🔗 *เข้าชมตารางเรียนออนไลน์:* ${webAppUrl}\nตั้งใจเรียนนะครับทุกคน! 💪`
    };

    sendWebhookPayload(payload);
}

function sendClassReminderWebhook(item, dayName) {
    const weekInfo = calculateAcademicWeek();
    const webAppUrl = getWebAppUrl();
    const payload = {
        text: `⏰ *[แจ้งเตือนก่อนเริ่มคาบ 10 นาที!]*\n\n📚 *วิชา:* ${item.subject}\n📍 *ห้องเรียน:* ${item.room}\n🕒 *เวลาเรียน:* ${item.timeStart} - ${item.timeEnd} น.\n📅 *ประจำ:* ${dayName} (${weekInfo.text})\n\n🔗 *เข้าชมตารางเรียนออนไลน์:* ${webAppUrl}\n\nเตรียมตัวเข้าห้องเรียนได้เลยครับนักศึกษา IT.4501! 🎒`
    };
    sendWebhookPayload(payload);
}

function sendSingleSubjectWebhook(subject, timeStr, room, dayName) {
    const webAppUrl = getWebAppUrl();
    const payload = {
        text: `📌 *[ข้อมูลวิชาเรียน - IT.4501]*\n\n📚 *วิชา:* ${subject}\n🕒 *เวลา:* ${timeStr} น.\n📍 *ห้องเรียน:* ${room}\n📅 *วัน:* ${dayName}\n\n🔗 *เข้าชมตารางเรียนออนไลน์:* ${webAppUrl}`
    };
    sendWebhookPayload(payload);
}

function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 dark:border-slate-600 px-4 py-3 rounded-xl text-xs font-semibold shadow-xl flex items-center gap-2.5 transform transition-all duration-300 translate-y-2 opacity-0';
    toast.innerHTML = `<i class="fa-solid fa-circle-info text-sky-400"></i><span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================
// FIREFLIES PARTICLES (ละอองแสงสีฟ้า-ทอง ลอยช้าๆ)
// ==========================================
(function initFireflies() {
    const canvas = document.getElementById('firefliesCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width, height;
    const particles = [];
    const PARTICLE_COUNT = 45;

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    class Firefly {
        constructor() {
            this.reset(true);
        }
        reset(randomY = false) {
            this.x = Math.random() * width;
            this.y = randomY ? Math.random() * height : height + 10;
            this.radius = Math.random() * 2.2 + 0.8;
            this.speedY = Math.random() * 0.4 + 0.15;
            this.speedX = (Math.random() - 0.5) * 0.35;
            this.alpha = Math.random() * 0.6 + 0.2;
            this.alphaSpeed = Math.random() * 0.015 + 0.005;
            this.alphaDir = Math.random() > 0.5 ? 1 : -1;
            this.color = Math.random() > 0.45 ? '56, 189, 248' : '253, 224, 71';
        }
        update() {
            this.y -= this.speedY;
            this.x += this.speedX + Math.sin(this.y * 0.02) * 0.18;
            this.alpha += this.alphaSpeed * this.alphaDir;
            if (this.alpha >= 0.9 || this.alpha <= 0.1) this.alphaDir *= -1;
            if (this.y < -10 || this.x < -10 || this.x > width + 10) this.reset();
        }
        draw() {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const themeOpacity = (currentTheme === 'orizon' || currentTheme === 'cartoon') ? 0.35 : 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${this.color}, ${this.alpha * themeOpacity})`;
            ctx.shadowBlur = 12;
            ctx.shadowColor = `rgba(${this.color}, ${0.8 * themeOpacity})`;
            ctx.fill();
            ctx.restore();
        }
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Firefly());

    function animate() {
        ctx.clearRect(0, 0, width, height);
        particles.forEach(p => { p.update(); p.draw(); });
        requestAnimationFrame(animate);
    }
    animate();
})();

// ==========================================
// EXPORT SCHEDULE TO IMAGE (PNG WALLPAPER)
// ==========================================
async function exportScheduleToImage() {
    if (typeof html2canvas === 'undefined') {
        showToast('กำลังโหลดระบบสร้างรูปภาพ โปรดลองใหม่อีกครั้ง');
        return;
    }

    const target = document.getElementById('weeklyScheduleGrid');
    if (!target) return;

    showToast('กำลังสร้างไฟล์รูปภาพตารางเรียน... 📸');

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'nayu';
    const bgMap = {
        nayu: '#061311',
        dark: '#0f172a',
        orizon: '#e8f1fb',
        cartoon: '#fdf8ee'
    };

    try {
        const canvas = await html2canvas(target, {
            backgroundColor: bgMap[currentTheme] || '#061311',
            scale: 2,
            useCORS: true,
            logging: false,
            windowWidth: 1200
        });

        const link = document.createElement('a');
        link.download = `IT4501-Schedule-${currentTheme}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();

        showToast('ดาวน์โหลดรูปตารางเรียนเรียบร้อยแล้ว! 🎉');
    } catch (err) {
        console.error(err);
        showToast('เกิดข้อผิดพลาดในการสร้างรูปภาพ');
    }
}

// ==========================================
// CALENDAR + THAI HOLIDAYS + CUSTOM EVENTS
// ==========================================
const CALENDAR_STORAGE_KEY = 'IT4501_custom_events_v1';

const FIXED_THAI_HOLIDAYS = {
    '01-01': 'วันขึ้นปีใหม่',
    '01-16': 'วันครู',
    '02-14': 'วันวาเลนไทน์',
    '04-06': 'วันจักรี',
    '04-13': 'วันสงกรานต์',
    '04-14': 'วันสงกรานต์ (วันครอบครัว)',
    '04-15': 'วันสงกรานต์',
    '05-01': 'วันแรงงานแห่งชาติ',
    '05-04': 'วันฉัตรมงคล',
    '06-03': 'วันเฉลิมฯ สมเด็จพระนางเจ้าฯ พระบรมราชินี',
    '07-28': 'วันเฉลิมฯ พระบาทสมเด็จพระเจ้าอยู่หัว',
    '08-12': 'วันแม่แห่งชาติ',
    '10-13': 'วันนวมินทรมหาราช',
    '10-23': 'วันปิยมหาราช',
    '10-31': 'วันฮาโลวีน',
    '12-05': 'วันพ่อแห่งชาติ / วันชาติ',
    '12-10': 'วันรัฐธรรมนูญ',
    '12-25': 'วันคริสต์มาส',
    '12-31': 'วันสิ้นปี'
};

const EVENT_CATEGORY_META = {
    holiday:  { label: 'วันสำคัญ/วันหยุด', dot: 'bg-rose-400',    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40' },
    activity: { label: 'กิจกรรม',         dot: 'bg-amber-400',   badge: 'bg-amber-500/20 text-amber-300 border-amber-400/40' },
    exam:     { label: 'สอบ/ส่งงาน',      dot: 'bg-sky-400',     badge: 'bg-sky-500/20 text-sky-300 border-sky-400/40' },
    personal: { label: 'ส่วนตัว',         dot: 'bg-emerald-400', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' }
};

let calCurrentYear = new Date().getFullYear();
let calCurrentMonth = new Date().getMonth();
let calSelectedDateStr = formatDateKey(new Date());

function formatDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getCustomEvents() {
    try {
        return JSON.parse(localStorage.getItem(CALENDAR_STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function saveCustomEvents(events) {
    localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(events));
}

function getEventsForDate(dateStr) {
    const mmdd = dateStr.slice(5);
    const results = [];

    if (FIXED_THAI_HOLIDAYS[mmdd]) {
        results.push({
            id: `fixed-${dateStr}`,
            date: dateStr,
            title: FIXED_THAI_HOLIDAYS[mmdd],
            category: 'holiday',
            note: 'วันสำคัญประจำปี',
            isFixed: true
        });
    }

    const custom = getCustomEvents().filter(ev => ev.date === dateStr);
    return results.concat(custom);
}

function initCalendar() {
    const dateInput = document.getElementById('eventDateInput');
    if (dateInput && !dateInput.value) dateInput.value = calSelectedDateStr;
    renderCalendar();
    renderSelectedDateEvents();
}

function changeCalendarMonth(delta) {
    calCurrentMonth += delta;
    if (calCurrentMonth < 0) {
        calCurrentMonth = 11;
        calCurrentYear--;
    } else if (calCurrentMonth > 11) {
        calCurrentMonth = 0;
        calCurrentYear++;
    }
    renderCalendar();
}

function goToCalendarToday() {
    const today = new Date();
    calCurrentYear = today.getFullYear();
    calCurrentMonth = today.getMonth();
    calSelectedDateStr = formatDateKey(today);
    const dateInput = document.getElementById('eventDateInput');
    if (dateInput) dateInput.value = calSelectedDateStr;
    renderCalendar();
    renderSelectedDateEvents();
}

function selectCalendarDate(dateStr) {
    calSelectedDateStr = dateStr;
    const dateInput = document.getElementById('eventDateInput');
    if (dateInput) dateInput.value = dateStr;
    renderCalendar();
    renderSelectedDateEvents();
}

function renderCalendar() {
    const grid = document.getElementById('calendarDaysGrid');
    const titleEl = document.getElementById('calendarMonthYearTitle');
    if (!grid || !titleEl) return;

    const monthNames = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
                        "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
    titleEl.textContent = `${monthNames[calCurrentMonth]} ${calCurrentYear + 543}`;

    grid.innerHTML = '';

    const firstDayIndex = new Date(calCurrentYear, calCurrentMonth, 1).getDay();
    const totalDays = new Date(calCurrentYear, calCurrentMonth + 1, 0).getDate();
    const todayStr = formatDateKey(new Date());

    for (let i = 0; i < firstDayIndex; i++) {
        const empty = document.createElement('div');
        empty.className = 'h-16 sm:h-20 rounded-xl bg-white/[0.02]';
        grid.appendChild(empty);
    }

    for (let day = 1; day <= totalDays; day++) {
        const dateStr = `${calCurrentYear}-${String(calCurrentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const events = getEventsForDate(dateStr);
        const isToday = dateStr === todayStr;
        const isSelected = dateStr === calSelectedDateStr;

        const cell = document.createElement('button');
        cell.type = 'button';
        cell.onclick = () => selectCalendarDate(dateStr);

        let borderClass = 'border-white/10 hover:border-sky-400/50';
        if (isSelected) borderClass = 'border-amber-400 bg-amber-500/15 shadow-[0_0_12px_rgba(251,191,36,0.25)]';
        else if (isToday) borderClass = 'border-sky-400 bg-sky-500/15';

        cell.className = `h-16 sm:h-20 rounded-xl border p-1.5 flex flex-col justify-between text-left transition bg-slate-950/40 ${borderClass}`;

        const dotsHtml = events.slice(0, 4).map(ev => {
            const meta = EVENT_CATEGORY_META[ev.category] || EVENT_CATEGORY_META.personal;
            return `<span class="w-2 h-2 rounded-full ${meta.dot}" title="${ev.title}"></span>`;
        }).join('');

        const firstTitle = events[0]
            ? `<div class="text-[9.5px] leading-tight truncate opacity-85 hidden sm:block">${events[0].title}</div>`
            : '';

        cell.innerHTML = `
            <div class="flex items-center justify-between w-full">
                <span class="text-xs font-bold ${isToday ? 'text-sky-300' : (isSelected ? 'text-amber-300' : '')}">${day}</span>
                ${events.length > 0 ? `<span class="text-[9px] font-mono opacity-60">${events.length}</span>` : ''}
            </div>
            <div class="space-y-1 w-full">
                ${firstTitle}
                <div class="flex items-center gap-1 flex-wrap">${dotsHtml}</div>
            </div>
        `;

        grid.appendChild(cell);
    }
}

function renderSelectedDateEvents() {
    const listEl = document.getElementById('selectedDateEventsList');
    const badgeEl = document.getElementById('selectedDateBadge');
    if (!listEl) return;

    const d = new Date(calSelectedDateStr + 'T00:00:00');
    const monthShort = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    if (badgeEl) badgeEl.textContent = `${d.getDate()} ${monthShort[d.getMonth()]} ${d.getFullYear() + 543}`;

    const events = getEventsForDate(calSelectedDateStr);
    if (events.length === 0) {
        listEl.innerHTML = `<p class="text-xs opacity-60 text-center py-5">ไม่มีกิจกรรมหรือวันสำคัญในวันนี้<br>สามารถเพิ่มได้จากฟอร์มด้านล่าง</p>`;
        return;
    }

    listEl.innerHTML = events.map(ev => {
        const meta = EVENT_CATEGORY_META[ev.category] || EVENT_CATEGORY_META.personal;
        return `
            <div class="p-3 rounded-xl border ${meta.badge} flex items-start justify-between gap-2">
                <div class="min-w-0">
                    <span class="text-[10px] font-bold opacity-80 block">${meta.label}</span>
                    <div class="text-xs font-bold leading-snug mt-0.5">${ev.title}</div>
                    ${ev.note ? `<div class="text-[11px] opacity-75 mt-1">${ev.note}</div>` : ''}
                </div>
                ${!ev.isFixed ? `
                    <button onclick="deleteCustomCalendarEvent('${ev.id}')" class="text-rose-300 hover:text-rose-100 text-xs p-1 flex-shrink-0" title="ลบกิจกรรม">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');
}

function addCustomCalendarEvent(e) {
    e.preventDefault();
    const dateVal = document.getElementById('eventDateInput').value;
    const titleVal = document.getElementById('eventTitleInput').value.trim();
    const categoryVal = document.getElementById('eventCategoryInput').value;
    const noteVal = document.getElementById('eventNoteInput').value.trim();

    if (!dateVal || !titleVal) return;

    const events = getCustomEvents();
    events.push({
        id: 'ev-' + Date.now(),
        date: dateVal,
        title: titleVal,
        category: categoryVal,
        note: noteVal,
        isFixed: false
    });
    saveCustomEvents(events);

    const addedDate = new Date(dateVal + 'T00:00:00');
    calCurrentYear = addedDate.getFullYear();
    calCurrentMonth = addedDate.getMonth();
    calSelectedDateStr = dateVal;

    document.getElementById('eventTitleInput').value = '';
    document.getElementById('eventNoteInput').value = '';

    renderCalendar();
    renderSelectedDateEvents();
    showToast(`เพิ่มกิจกรรม "${titleVal}" เรียบร้อยแล้ว! 📅`);
}

function deleteCustomCalendarEvent(eventId) {
    const events = getCustomEvents().filter(ev => ev.id !== eventId);
    saveCustomEvents(events);
    renderCalendar();
    renderSelectedDateEvents();
    showToast('ลบกิจกรรมเรียบร้อยแล้ว');
}

// ==========================================
// QUICK LINKS (ปุ่มเพิ่มลิงก์ด่วน บันทึกลง localStorage)
// ==========================================
const QUICK_LINKS_STORAGE_KEY = 'IT4501_quick_links_v1';

const DEFAULT_QUICK_LINKS = [
    { id: 'ql-1', name: 'Google Classroom', url: 'https://classroom.google.com', icon: 'fa-graduation-cap' },
    { id: 'ql-2', name: 'GitHub', url: 'https://github.com', icon: 'fa-code' },
    { id: 'ql-3', name: 'Figma', url: 'https://www.figma.com', icon: 'fa-pen-nib' },
    { id: 'ql-4', name: 'เว็บวิทยาลัย', url: 'https://www.lannapoly.ac.th', icon: 'fa-globe' }
];

function getQuickLinks() {
    try {
        const saved = localStorage.getItem(QUICK_LINKS_STORAGE_KEY);
        return saved ? JSON.parse(saved) : DEFAULT_QUICK_LINKS;
    } catch {
        return DEFAULT_QUICK_LINKS;
    }
}

function saveQuickLinks(links) {
    localStorage.setItem(QUICK_LINKS_STORAGE_KEY, JSON.stringify(links));
}

function toggleQuickLinkForm() {
    const form = document.getElementById('quickLinkForm');
    if (form) form.classList.toggle('hidden');
}

function renderQuickLinks() {
    const grid = document.getElementById('quickLinksGrid');
    if (!grid) return;

    const links = getQuickLinks();
    if (links.length === 0) {
        grid.innerHTML = `<p class="col-span-full text-xs opacity-60 text-center py-3">ยังไม่มีลิงก์ด่วน กดปุ่ม "+ เพิ่มลิงก์" ด้านบนเพื่อเพิ่มได้เลย</p>`;
        return;
    }

    grid.innerHTML = links.map(item => `
        <div class="group relative rounded-xl border border-white/10 bg-slate-950/50 hover:border-sky-400/60 hover:bg-sky-500/10 transition flex items-center justify-between gap-2 p-3">
            <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2.5 min-w-0 flex-1">
                <div class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-sky-300 flex-shrink-0">
                    <i class="fa-solid ${item.icon || 'fa-globe'} text-sm"></i>
                </div>
                <span class="text-xs font-bold truncate">${item.name}</span>
            </a>
            <button onclick="deleteQuickLink('${item.id}')" class="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-200 text-xs p-1 transition flex-shrink-0" title="ลบลิงก์">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    `).join('');
}

function addQuickLink(e) {
    e.preventDefault();
    const nameEl = document.getElementById('qlNameInput');
    const urlEl = document.getElementById('qlUrlInput');
    const iconEl = document.getElementById('qlIconInput');

    const name = nameEl.value.trim();
    const url = urlEl.value.trim();
    const icon = iconEl.value;
    if (!name || !url) return;

    const links = getQuickLinks();
    links.push({
        id: 'ql-' + Date.now(),
        name,
        url,
        icon
    });
    saveQuickLinks(links);

    nameEl.value = '';
    urlEl.value = '';
    document.getElementById('quickLinkForm').classList.add('hidden');
    renderQuickLinks();
    showToast(`เพิ่มลิงก์ "${name}" เรียบร้อยแล้ว! 🔗`);
}

function deleteQuickLink(id) {
    const links = getQuickLinks().filter(item => item.id !== id);
    saveQuickLinks(links);
    renderQuickLinks();
    showToast('ลบลิงก์ด่วนเรียบร้อยแล้ว');
}

// ==========================================
// BACKUP & RESTORE (EXPORT / IMPORT JSON)
// ==========================================
function exportBackupJSON() {
    const backupData = {
        app: 'IT4501_Schedule',
        version: '2.3',
        exportedAt: new Date().toISOString(),
        theme: localStorage.getItem('IT4501_theme_v2') || 'nayu',
        semesterStartDate: semesterStartDate,
        autoNotificationEnabled: autoNotificationEnabled,
        customEvents: getCustomEvents(),
        quickLinks: getQuickLinks()
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateTag = formatDateKey(new Date());
    link.href = url;
    link.download = `IT4501-backup-${dateTag}.json`;
    link.click();
    URL.revokeObjectURL(url);

    showToast('ส่งออกไฟล์สำรองข้อมูล (.json) เรียบร้อยแล้ว 💾');
}

function importBackupJSON(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (!data || !Array.isArray(data.customEvents)) {
                showToast('ไฟล์สำรองไม่ถูกต้อง กรุณาเลือกไฟล์ .json ที่ส่งออกจากเว็บนี้');
                return;
            }

            saveCustomEvents(data.customEvents);

            if (Array.isArray(data.quickLinks)) {
                saveQuickLinks(data.quickLinks);
                renderQuickLinks();
            }

            if (data.theme && THEME_NAMES[data.theme]) {
                applyTheme(data.theme, false);
            }

            if (data.semesterStartDate) {
                semesterStartDate = data.semesterStartDate;
                const semInput = document.getElementById('semesterStartDateInput');
                if (semInput) semInput.value = semesterStartDate;
                updateAcademicWeekDisplay();
            }

            renderCalendar();
            renderSelectedDateEvents();
            showToast(`นำเข้าข้อมูลสำเร็จ! (${data.customEvents.length} กิจกรรม) 🎉`);
        } catch (err) {
            console.error(err);
            showToast('ไม่สามารถอ่านไฟล์สำรองได้');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}
