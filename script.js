// ========================
//   ВОДНЫЙ БАЛАНС PRO — ПОЛНАЯ ВЕРСИЯ (ИСПРАВЛЕННАЯ)
// ========================

const STORAGE_KEY = "water_balance_pro";
const DEFAULT_GOAL_ML = 2000;

// Глобальное состояние
let currentData = {
    date: getTodayStr(),
    totalMl: 0,
    logs: [],
    goal: DEFAULT_GOAL_ML,
    history: {}, // { "2024-01-01": { total: 500, logs: [] } }
    achievements: {},
    streak: 0,
    lastDate: null
};

let chart = null;
let notificationInterval = null;

// DOM элементы
const dateDisplaySpan = document.getElementById("dateDisplay");
const goalValueDisplay = document.getElementById("goalValueDisplay");
const consumedMlSpan = document.getElementById("consumedMl");
const remainingMlSpan = document.getElementById("remainingMl");
const progressFillDiv = document.getElementById("progressFill");
const consumedPercentMsg = document.getElementById("consumedPercentMsg");
const statusEmojiSpan = document.getElementById("statusEmoji");
const statusMessageSpan = document.getElementById("statusMessage");
const adviceIconSpan = document.getElementById("adviceIcon");
const historyListDiv = document.getElementById("historyList");
const resetDayBtn = document.getElementById("resetDayBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const addCustomBtn = document.getElementById("addCustomBtn");
const customAmountInput = document.getElementById("customAmount");
const themeToggle = document.getElementById("themeToggle");

// Вкладки
const tabBtns = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

// Статистика
const bestDaySpan = document.getElementById("bestDay");
const avgWaterSpan = document.getElementById("avgWater");
const streakSpan = document.getElementById("streak");
const motivationMsg = document.getElementById("motivationMessage");

// Настройки
const notifyPermissionBtn = document.getElementById("notifyPermissionBtn");
const reminderTime1 = document.getElementById("reminderTime1");
const reminderTime2 = document.getElementById("reminderTime2");
const reminderTime3 = document.getElementById("reminderTime3");
const saveRemindersBtn = document.getElementById("saveRemindersBtn");
const exportDataBtn = document.getElementById("exportDataBtn");
const importDataBtn = document.getElementById("importDataBtn");
const importFileInput = document.getElementById("importFileInput");
const goalInput = document.getElementById("goalInput");
const saveGoalBtn = document.getElementById("saveGoalBtn");
const clearAllDataBtn = document.getElementById("clearAllDataBtn");

// ---- Вспомогательные функции ----
function getTodayStr() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCurrentTimeStr() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
}

// Показ всплывающего сообщения (toast)
function showToastMessage(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: ${isError ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #10b981, #059669)'};
        color: white;
        padding: 12px 24px;
        border-radius: 60px;
        font-weight: bold;
        z-index: 9999;
        box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        animation: slideUp 0.3s ease;
        white-space: nowrap;
        max-width: 90%;
        white-space: normal;
        text-align: center;
        font-size: 14px;
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideDown 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Инициализация достижений
const ACHIEVEMENTS = [
    { id: "first_drink", name: "💧 Первый глоток", desc: "Выпить первую порцию воды", condition: null, emoji: "💧" },
    { id: "half_goal", name: "🎯 Половина пути", desc: "Выпить 50% дневной нормы", condition: null, emoji: "🎯" },
    { id: "full_goal", name: "🏆 Цель достигнута", desc: "Выполнить дневную норму", condition: null, emoji: "🏆" },
    { id: "over_goal", name: "⭐ Супер гидратация", desc: "Выпить на 30% больше нормы", condition: null, emoji: "⭐" },
    { id: "week_streak", name: "📅 Недельный рекорд", desc: "Пить воду 7 дней подряд", condition: null, emoji: "📅" },
    { id: "early_bird", name: "🌅 Ранняя пташка", desc: "Выпить воду до 9 утра", condition: null, emoji: "🌅" }
];

// Загрузка данных
function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        return {
            date: getTodayStr(),
            totalMl: 0,
            logs: [],
            goal: DEFAULT_GOAL_ML,
            history: {},
            achievements: {},
            streak: 0,
            lastDate: null
        };
    }
    try {
        const parsed = JSON.parse(raw);
        if (parsed.date !== getTodayStr()) {
            // Сохраняем историю за вчера
            if (!parsed.history) parsed.history = {};
            parsed.history[parsed.date] = { total: parsed.totalMl, logs: parsed.logs };
            
            // Проверка серии
            const yesterday = parsed.date;
            const today = getTodayStr();
            const yesterdayTotal = parsed.history[yesterday]?.total || 0;
            if (yesterdayTotal >= parsed.goal) {
                parsed.streak = (parsed.streak || 0) + 1;
            } else {
                parsed.streak = 0;
            }
            
            return {
                date: today,
                totalMl: 0,
                logs: [],
                goal: parsed.goal || DEFAULT_GOAL_ML,
                history: parsed.history || {},
                achievements: parsed.achievements || {},
                streak: parsed.streak || 0,
                lastDate: yesterday
            };
        }
        return {
            date: parsed.date,
            totalMl: parsed.totalMl || 0,
            logs: parsed.logs || [],
            goal: parsed.goal || DEFAULT_GOAL_ML,
            history: parsed.history || {},
            achievements: parsed.achievements || {},
            streak: parsed.streak || 0,
            lastDate: parsed.lastDate
        };
    } catch(e) {
        return {
            date: getTodayStr(),
            totalMl: 0,
            logs: [],
            goal: DEFAULT_GOAL_ML,
            history: {},
            achievements: {},
            streak: 0,
            lastDate: null
        };
    }
}

function persistData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
        date: currentData.date,
        totalMl: currentData.totalMl,
        logs: currentData.logs,
        goal: currentData.goal,
        history: currentData.history,
        achievements: currentData.achievements,
        streak: currentData.streak,
        lastDate: currentData.lastDate
    }));
}

// Проверка достижений (ИСПРАВЛЕНА)
function checkAchievements() {
    let newUnlocked = [];
    const today = new Date();
    const currentHour = today.getHours();
    
    for (let ach of ACHIEVEMENTS) {
        if (!currentData.achievements[ach.id]) {
            let isUnlocked = false;
            
            if (ach.id === "first_drink") {
                // ИСПРАВЛЕНО: проверяем, есть ли хотя бы 1 запись
                isUnlocked = currentData.logs.length >= 1;
                console.log("Проверка first_drink:", currentData.logs.length, isUnlocked);
            }
            else if (ach.id === "half_goal") {
                isUnlocked = currentData.totalMl >= currentData.goal * 0.5;
            }
            else if (ach.id === "full_goal") {
                isUnlocked = currentData.totalMl >= currentData.goal;
            }
            else if (ach.id === "over_goal") {
                isUnlocked = currentData.totalMl >= currentData.goal * 1.3;
            }
            else if (ach.id === "week_streak") {
                isUnlocked = (currentData.streak || 0) >= 7;
            }
            else if (ach.id === "early_bird") {
                // Ранняя пташка: выпил воду до 9 утра
                const hasEarlyDrink = currentData.logs.some(log => {
                    const hour = parseInt(log.timeStr.split(":")[0]);
                    return hour < 9;
                });
                isUnlocked = hasEarlyDrink;
            }
            
            if (isUnlocked) {
                currentData.achievements[ach.id] = { 
                    unlockedAt: new Date().toISOString(),
                    unlockedTime: getCurrentTimeStr()
                };
                newUnlocked.push(ach);
                
                // Уведомление
                if (Notification.permission === "granted") {
                    new Notification(`🏆 Новое достижение!`, { 
                        body: `${ach.emoji} ${ach.name} — ${ach.desc}` 
                    });
                }
                
                // Всплывающее сообщение
                showToastMessage(`🎉 Достижение: ${ach.name}! 🎉`);
            }
        }
    }
    
    if (newUnlocked.length > 0) {
        renderAchievements();
        persistData();
        if (motivationMsg) {
            motivationMsg.innerHTML = `🎉 Поздравляю! Вы получили: ${newUnlocked.map(a => a.name).join(", ")}! 🎉`;
            setTimeout(() => updateMotivation(), 5000);
        }
    }
}

// Добавление воды
function addWater(amount) {
    if (!amount || amount <= 0) {
        showToastMessage("❌ Введите корректное количество", true);
        return;
    }
    const nowTimeStr = getCurrentTimeStr();
    const timestamp = Date.now();
    const newLog = { amount, timestamp, timeStr: nowTimeStr };
    currentData.logs.push(newLog);
    currentData.totalMl += amount;
    
    persistData();
    checkAchievements(); // Проверяем достижения ПОСЛЕ добавления
    renderAll();
    updateChart();
    updateMotivation();
    
    showToastMessage(`✅ Добавлено ${amount} мл воды!`);
    
    if (currentData.totalMl >= currentData.goal && Notification.permission === "granted") {
        new Notification("🎉 Отлично! Цель достигнута!", { body: `Вы выпили ${currentData.totalMl} мл воды!` });
    }
}

// Экспорт данных
function exportData() {
    const dataStr = JSON.stringify(currentData, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `water_balance_backup_${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMessage("✅ Данные экспортированы!");
}

// Импорт данных
function importData(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported && typeof imported === "object") {
                currentData = imported;
                persistData();
                renderAll();
                updateChart();
                showToastMessage("✅ Данные импортированы!");
            }
        } catch(err) {
            showToastMessage("❌ Ошибка при импорте файла", true);
        }
    };
    reader.readAsText(file);
}

// Уведомления
function requestNotificationPermission() {
    if ("Notification" in window) {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                showToastMessage("🔔 Уведомления разрешены!");
                scheduleReminders();
            } else {
                showToastMessage("❌ Уведомления отклонены", true);
            }
        });
    } else {
        showToastMessage("❌ Ваш браузер не поддерживает уведомления", true);
    }
}

function scheduleReminders() {
    if (notificationInterval) clearInterval(notificationInterval);
    
    const times = [reminderTime1.value, reminderTime2.value, reminderTime3.value];
    localStorage.setItem("reminder_times", JSON.stringify(times));
    
    notificationInterval = setInterval(() => {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`;
        if (times.includes(currentTime)) {
            if (Notification.permission === "granted") {
                new Notification("💧 Напоминание о воде!", { body: "Не забудьте выпить стакан воды 💦" });
            }
        }
    }, 60000); // Проверка каждую минуту
    
    showToastMessage("⏰ Напоминания сохранены!");
}

// График
function updateChart() {
    const ctx = document.getElementById('waterChart');
    if (!ctx) return;
    
    const context = ctx.getContext('2d');
    const last7Days = [];
    const last7Data = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        last7Days.push(dateStr.slice(5));
        let total = 0;
        if (dateStr === currentData.date) {
            total = currentData.totalMl;
        } else if (currentData.history[dateStr]) {
            total = currentData.history[dateStr].total;
        }
        last7Data.push(total);
    }
    
    if (chart) chart.destroy();
    chart = new Chart(context, {
        type: 'bar',
        data: {
            labels: last7Days,
            datasets: [{
                label: 'Выпито воды (мл)',
                data: last7Data,
                backgroundColor: 'rgba(15, 103, 177, 0.6)',
                borderColor: '#0f67b1',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { position: 'top' }
            }
        }
    });
    
    // Статистика
    const bestDayValue = Math.max(...last7Data);
    const bestDayIndex = last7Data.indexOf(bestDayValue);
    if (bestDayIndex !== -1 && bestDaySpan) bestDaySpan.textContent = `${last7Days[bestDayIndex]} (${bestDayValue} мл)`;
    const avg = (last7Data.reduce((a,b) => a+b, 0) / 7).toFixed(0);
    if (avgWaterSpan) avgWaterSpan.textContent = avg;
    if (streakSpan) streakSpan.textContent = currentData.streak || 0;
}

// Мотивация
function updateMotivation() {
    const percent = (currentData.totalMl / currentData.goal) * 100;
    let message = "";
    if (percent === 0) message = "💪 Начните день с воды! Выпите стакан прямо сейчас.";
    else if (percent < 30) message = "🌊 Отличное начало! Осталось совсем немного до первой цели.";
    else if (percent < 70) message = "😊 Вы на полпути! Продолжайте в том же духе.";
    else if (percent < 100) message = "🎉 Остался последний рывок! Вы почти у цели!";
    else if (percent >= 100) message = "🏆 Вы герой! Цель достигнута! Отличная работа!";
    if (motivationMsg) motivationMsg.innerHTML = `💬 ${message}`;
}

// Рендер достижений
function renderAchievements() {
    const container = document.getElementById("achievementsList");
    if (!container) return;
    container.innerHTML = "";
    for (let ach of ACHIEVEMENTS) {
        const unlocked = currentData.achievements[ach.id];
        const card = document.createElement("div");
        card.className = `achievement-card ${unlocked ? "unlocked" : "locked"}`;
        card.innerHTML = `
            <div class="achievement-emoji">${ach.emoji}</div>
            <div class="achievement-title">${ach.name}</div>
            <div class="achievement-desc">${ach.desc}</div>
            ${unlocked ? '<span style="font-size:0.7rem;">✅ Получено!</span>' : '<span style="font-size:0.7rem;">🔒 Не получено</span>'}
        `;
        container.appendChild(card);
    }
}

// Функция переключения вкладок (НОВАЯ, ДЛЯ ПАЛЬЦЕВ)
function switchTab(tabId) {
    // Убираем активный класс у всех кнопок
    tabBtns.forEach(btn => btn.classList.remove("active"));
    // Убираем активный класс у всех вкладок
    tabContents.forEach(content => content.classList.remove("active"));
    
    // Добавляем активный класс выбранной кнопке
    const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
    if (activeBtn) activeBtn.classList.add("active");
    
    // Показываем выбранную вкладку
    const activeTab = document.getElementById(`${tabId}Tab`);
    if (activeTab) activeTab.classList.add("active");
    
    // Если переключились на статистику — обновляем график
    if (tabId === "stats") {
        updateChart();
    }
    
    // Если переключились на достижения — обновляем список
    if (tabId === "achievements") {
        renderAchievements();
    }
}

// Переключение темы
function toggleTheme() {
    document.body.classList.toggle("dark-theme");
    const isDark = document.body.classList.contains("dark-theme");
    localStorage.setItem("dark_theme", isDark);
    themeToggle.textContent = isDark ? "☀️" : "🌙";
}

// Рендер всего
function renderAll() {
    if (dateDisplaySpan) {
        dateDisplaySpan.innerHTML = `📅 ${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    }
    if (goalValueDisplay) goalValueDisplay.innerText = `${currentData.goal} мл`;
    const total = currentData.totalMl;
    const goal = currentData.goal;
    const remaining = Math.max(0, goal - total);
    if (consumedMlSpan) consumedMlSpan.innerText = total;
    if (remainingMlSpan) remainingMlSpan.innerText = remaining;
    const percent = Math.min(100, Math.floor((total / goal) * 100));
    if (progressFillDiv) {
        progressFillDiv.style.width = `${percent}%`;
        progressFillDiv.innerText = percent >= 12 ? `${percent}%` : '';
    }
    if (consumedPercentMsg) consumedPercentMsg.innerHTML = `💧 ${percent}% от нормы (${total} / ${goal} мл)`;
    
    // Статус
    if (total === 0) {
        if (statusEmojiSpan) statusEmojiSpan.innerText = "😴";
        if (statusMessageSpan) statusMessageSpan.innerText = "Начните день со стакана воды!";
    } else if (percent < 50) {
        if (statusEmojiSpan) statusEmojiSpan.innerText = "🌊";
        if (statusMessageSpan) statusMessageSpan.innerText = "Хорошее начало, пейте больше!";
    } else if (percent < 100) {
        if (statusEmojiSpan) statusEmojiSpan.innerText = "😊";
        if (statusMessageSpan) statusMessageSpan.innerText = "Отлично! Вы на пути к цели!";
    } else {
        if (statusEmojiSpan) statusEmojiSpan.innerText = "🏆";
        if (statusMessageSpan) statusMessageSpan.innerText = "Цель достигнута! Вы молодец!";
    }
    
    // История
    renderHistory();
    updateMotivation();
}

function renderHistory() {
    if (!historyListDiv) return;
    historyListDiv.innerHTML = "";
    if (!currentData.logs.length) {
        historyListDiv.innerHTML = '<div class="empty-log">Нет записей, добавьте воду 🥤</div>';
        return;
    }
    const sorted = [...currentData.logs].sort((a,b) => b.timestamp - a.timestamp);
    for (let i = 0; i < sorted.length; i++) {
        const log = sorted[i];
        const originalIndex = currentData.logs.findIndex(l => l.timestamp === log.timestamp);
        const div = document.createElement("div");
        div.className = "log-item";
        div.innerHTML = `
            <div><span class="log-amount">+${log.amount} мл</span> <span class="log-time">${log.timeStr}</span></div>
            <button class="delete-log" data-index="${originalIndex}">✖</button>
        `;
        historyListDiv.appendChild(div);
    }
    document.querySelectorAll(".delete-log").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const idx = btn.getAttribute("data-index");
            if (idx !== null) deleteLog(parseInt(idx, 10));
        });
        // Добавляем поддержку touch
        btn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            const idx = btn.getAttribute("data-index");
            if (idx !== null) deleteLog(parseInt(idx, 10));
        });
    });
}

function deleteLog(index) {
    if (index >= 0 && index < currentData.logs.length) {
        currentData.totalMl -= currentData.logs[index].amount;
        currentData.logs.splice(index, 1);
        persistData();
        renderAll();
        updateChart();
        showToastMessage("🗑 Запись удалена");
    }
}

function resetDay() {
    if (confirm("Сбросить сегодняшнюю статистику?")) {
        currentData.totalMl = 0;
        currentData.logs = [];
        persistData();
        renderAll();
        updateChart();
        showToastMessage("📅 День сброшен");
    }
}

function clearHistory() {
    if (confirm("Удалить все записи?")) {
        currentData.totalMl = 0;
        currentData.logs = [];
        persistData();
        renderAll();
        updateChart();
        showToastMessage("🗑 История очищена");
    }
}

function changeGoal() {
    const newGoal = parseInt(goalInput.value, 10);
    if (newGoal > 0 && newGoal <= 10000) {
        currentData.goal = newGoal;
        persistData();
        renderAll();
        showToastMessage(`🎯 Цель обновлена: ${newGoal} мл`);
    } else {
        showToastMessage("❌ Введите корректное значение (1-10000 мл)", true);
    }
}

function clearAllData() {
    if (confirm("⚠️ ВНИМАНИЕ! Это удалит ВСЕ данные навсегда. Продолжить?")) {
        localStorage.clear();
        location.reload();
    }
}

// Инициализация событий (ИСПРАВЛЕНА — ПОДДЕРЖКА ПАЛЬЦЕВ)
function initEventListeners() {
    // Кнопки добавления воды
    document.querySelectorAll(".water-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const ml = parseInt(btn.getAttribute("data-ml"), 10);
            addWater(ml);
        });
        btn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            const ml = parseInt(btn.getAttribute("data-ml"), 10);
            addWater(ml);
        });
    });
    
    if (addCustomBtn) {
        addCustomBtn.addEventListener("click", () => {
            let val = parseInt(customAmountInput.value, 10);
            if (val > 0) addWater(val);
            customAmountInput.value = "150";
        });
        addCustomBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            let val = parseInt(customAmountInput.value, 10);
            if (val > 0) addWater(val);
            customAmountInput.value = "150";
        });
    }
    
    if (resetDayBtn) {
        resetDayBtn.addEventListener("click", resetDay);
        resetDayBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            resetDay();
        });
    }
    
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener("click", clearHistory);
        clearHistoryBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            clearHistory();
        });
    }
    
    if (themeToggle) {
        themeToggle.addEventListener("click", toggleTheme);
        themeToggle.addEventListener("touchstart", (e) => {
            e.preventDefault();
            toggleTheme();
        });
    }
    
    // Вкладки — ПОДДЕРЖКА ПАЛЬЦЕВ
    tabBtns.forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            const tabId = btn.getAttribute("data-tab");
            switchTab(tabId);
        });
        btn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            const tabId = btn.getAttribute("data-tab");
            switchTab(tabId);
        });
    });
    
    // Настройки
    if (notifyPermissionBtn) {
        notifyPermissionBtn.addEventListener("click", requestNotificationPermission);
        notifyPermissionBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            requestNotificationPermission();
        });
    }
    
    if (saveRemindersBtn) {
        saveRemindersBtn.addEventListener("click", scheduleReminders);
        saveRemindersBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            scheduleReminders();
        });
    }
    
    if (exportDataBtn) {
        exportDataBtn.addEventListener("click", exportData);
        exportDataBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            exportData();
        });
    }
    
    if (importDataBtn) {
        importDataBtn.addEventListener("click", () => importFileInput.click());
        importDataBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            importFileInput.click();
        });
    }
    
    if (importFileInput) {
        importFileInput.addEventListener("change", (e) => {
            if (e.target.files[0]) importData(e.target.files[0]);
        });
    }
    
    if (saveGoalBtn) {
        saveGoalBtn.addEventListener("click", changeGoal);
        saveGoalBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            changeGoal();
        });
    }
    
    if (clearAllDataBtn) {
        clearAllDataBtn.addEventListener("click", clearAllData);
        clearAllDataBtn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            clearAllData();
        });
    }
}

// Добавляем CSS анимации для toast
function addToastStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateX(-50%) translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
        }
        @keyframes slideDown {
            from {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
            to {
                opacity: 0;
                transform: translateX(-50%) translateY(20px);
            }
        }
    `;
    document.head.appendChild(style);
}

// Инициализация
function init() {
    currentData = loadData();
    renderAll();
    initEventListeners();
    addToastStyles();
    
    // Восстановление темы
    if (localStorage.getItem("dark_theme") === "true") {
        document.body.classList.add("dark-theme");
        if (themeToggle) themeToggle.textContent = "☀️";
    }
    
    // Восстановление напоминаний
    const savedReminders = localStorage.getItem("reminder_times");
    if (savedReminders) {
        const times = JSON.parse(savedReminders);
        if (times[0] && reminderTime1) reminderTime1.value = times[0];
        if (times[1] && reminderTime2) reminderTime2.value = times[1];
        if (times[2] && reminderTime3) reminderTime3.value = times[2];
    }
    
    if (Notification.permission === "granted") scheduleReminders();
    
    updateMotivation();
    console.log("✅ Приложение инициализировано! Доступно достижений:", ACHIEVEMENTS.length);
}

// Запуск
init();