/* ========================================
   个人数据仪表盘 - 数据管理模块
   使用 localStorage 存储所有数据
   ======================================== */

const STORAGE_KEY_PREFIX = 'dashboard_data_';

// 默认数据结构
const DefaultData = {
    finance: [],   // { id, date, category, description, amount, type }
    study: [],     // { id, date, subject, duration, note }
    health: [],    // { id, date, exerciseType, duration, calories, note }
    settings: {    // 用户设置
        budget: 5000,           // 月度预算
        studyGoal: 40,          // 月度学习目标（小时）
        exerciseGoal: 15,       // 月度运动目标（次）
        theme: 'light',         // light | dark
        weightLog: [],          // { date, weight, bmi }
        sleepLog: [],           // { date, hours, quality }
        habits: {}              // { 'habitName': ['2026-06-01', ...] }
    }
};

/**
 * 获取当前用户的存储 Key
 */
function getUserStorageKey() {
    const user = getCurrentUser();
    if (!user) return STORAGE_KEY_PREFIX + 'anonymous';
    return STORAGE_KEY_PREFIX + user.username;
}

// 支出分类
const ExpenseCategories = ['餐饮', '交通', '购物', '娱乐', '居住', '医疗', '教育', '其他'];
// 收入分类
const IncomeCategories = ['工资', '兼职', '投资', '红包', '其他'];
// 学习科目
const StudySubjects = ['编程', '数学', '英语', '设计', '阅读', '音乐', '运动理论', '其他'];
// 运动类型
const ExerciseTypes = ['跑步', '游泳', '健身', '瑜伽', '骑行', '篮球', '羽毛球', '跳绳'];

// 运动类型对应的 MET 值（代谢当量，单位：kcal/kg/h）
const ExerciseMET = {
    '跑步': 8.0,
    '游泳': 7.0,
    '健身': 5.5,
    '瑜伽': 3.0,
    '骑行': 6.0,
    '篮球': 6.5,
    '羽毛球': 5.0,
    '跳绳': 10.0
};

/**
 * 根据运动类型和时长计算消耗卡路里
 * 公式: 卡路里 = MET × 体重(kg) × 时间(小时)
 * 若用户未记录体重，默认使用 65kg
 */
function calcCalories(exerciseType, durationMinutes) {
    const data = loadData();
    let weight = 65; // 默认体重
    if (data.settings && data.settings.weightLog && data.settings.weightLog.length > 0) {
        // 使用最近的体重记录
        const sorted = [...data.settings.weightLog].sort((a, b) => b.date.localeCompare(a.date));
        weight = sorted[0].weight;
    }
    const met = ExerciseMET[exerciseType] || 5.0;
    const hours = durationMinutes / 60;
    return Math.round(met * weight * hours);
}

/**
 * 获取当前月份（1-12）
 */
function getCurrentMonth() {
    return new Date().getMonth() + 1;
}

function getCurrentYear() {
    return new Date().getFullYear();
}

/**
 * 加载当前用户的所有数据
 */
function loadData() {
    const key = getUserStorageKey();
    const raw = localStorage.getItem(key);
    const defaults = JSON.parse(JSON.stringify(DefaultData));
    if (!raw) return defaults;
    try {
        const parsed = JSON.parse(raw);
        // 合并默认值，确保新字段存在
        if (!parsed.settings) parsed.settings = defaults.settings;
        else {
            parsed.settings = { ...defaults.settings, ...parsed.settings };
        }
        return parsed;
    } catch (e) {
        return defaults;
    }
}

/**
 * 保存当前用户的所有数据
 */
function saveData(data) {
    const key = getUserStorageKey();
    localStorage.setItem(key, JSON.stringify(data));
    // 自动触发云同步（防抖：1秒内多次调用只触发一次）
    if (typeof scheduleCloudSync === 'function') {
        scheduleCloudSync();
    }
}

/**
 * 生成唯一ID
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * 添加财务记录
 */
function addFinanceRecord(record) {
    const data = loadData();
    data.finance.push({
        id: generateId(),
        date: record.date,
        category: record.category,
        description: record.description,
        amount: parseFloat(record.amount),
        type: record.type // 'expense' or 'income'
    });
    saveData(data);
    return data;
}

/**
 * 添加学习记录
 */
function addStudyRecord(record) {
    const data = loadData();
    data.study.push({
        id: generateId(),
        date: record.date,
        subject: record.subject,
        duration: parseFloat(record.duration), // 小时
        note: record.note || ''
    });
    saveData(data);
    return data;
}

/**
 * 添加健康记录
 */
function addHealthRecord(record) {
    const data = loadData();
    data.health.push({
        id: generateId(),
        date: record.date,
        exerciseType: record.exerciseType,
        duration: parseInt(record.duration), // 分钟
        calories: parseInt(record.calories),
        note: record.note || ''
    });
    saveData(data);
    return data;
}

/**
 * 获取本月财务统计
 */
function getFinanceStats() {
    const data = loadData();
    const month = getCurrentMonth();
    const year = getCurrentYear();

    const monthRecords = data.finance.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

    const totalExpense = monthRecords
        .filter(r => r.type === 'expense')
        .reduce((sum, r) => sum + r.amount, 0);

    const totalIncome = monthRecords
        .filter(r => r.type === 'income')
        .reduce((sum, r) => sum + r.amount, 0);

    return {
        totalExpense,
        totalIncome,
        balance: totalIncome - totalExpense,
        records: monthRecords
    };
}

/**
 * 获取上月财务统计（用于对比）
 */
function getLastMonthFinanceStats() {
    const data = loadData();
    const now = new Date();
    let lastMonth = now.getMonth(); // 0-based
    let lastYear = now.getFullYear();
    if (lastMonth === 0) {
        lastMonth = 12;
        lastYear--;
    }

    const monthRecords = data.finance.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === lastMonth && d.getFullYear() === lastYear;
    });

    return monthRecords
        .filter(r => r.type === 'expense')
        .reduce((sum, r) => sum + r.amount, 0);
}

/**
 * 获取本月学习统计
 */
function getStudyStats() {
    const data = loadData();
    const month = getCurrentMonth();
    const year = getCurrentYear();

    const monthRecords = data.study.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

    const totalHours = monthRecords.reduce((sum, r) => sum + r.duration, 0);
    const uniqueDays = new Set(monthRecords.map(r => r.date)).size;
    const daysInMonth = new Date(year, month, 0).getDate();
    const currentDay = Math.min(new Date().getDate(), daysInMonth);

    return {
        totalHours: Math.round(totalHours * 10) / 10,
        checkDays: uniqueDays,
        avgHours: currentDay > 0 ? Math.round((totalHours / currentDay) * 10) / 10 : 0
    };
}

/**
 * 获取上月学习统计（用于对比）
 */
function getLastMonthStudyStats() {
    const data = loadData();
    const now = new Date();
    let lastMonth = now.getMonth(); // 0-based
    let lastYear = now.getFullYear();
    if (lastMonth === 0) {
        lastMonth = 12;
        lastYear--;
    }

    const monthRecords = data.study.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === lastMonth && d.getFullYear() === lastYear;
    });

    return monthRecords.reduce((sum, r) => sum + r.duration, 0);
}

/**
 * 获取本月健康统计
 */
function getHealthStats() {
    const data = loadData();
    const month = getCurrentMonth();
    const year = getCurrentYear();

    const monthRecords = data.health.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

    return {
        exerciseCount: monthRecords.length,
        totalDuration: monthRecords.reduce((sum, r) => sum + r.duration, 0),
        totalCalories: monthRecords.reduce((sum, r) => sum + r.calories, 0),
        records: monthRecords
    };
}

/**
 * 获取上月健康统计
 */
function getLastMonthHealthStats() {
    const data = loadData();
    const now = new Date();
    let lastMonth = now.getMonth();
    let lastYear = now.getFullYear();
    if (lastMonth === 0) {
        lastMonth = 12;
        lastYear--;
    }

    return data.health.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() + 1 === lastMonth && d.getFullYear() === lastYear;
    }).length;
}

/**
 * 获取近N个月的趋势数据
 */
function getMonthlyTrend(dataArray, type, months = 6) {
    const result = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
        const targetMonth = now.getMonth() - i;
        const targetYear = now.getFullYear() + Math.floor(targetMonth / 12);
        const m = ((targetMonth % 12) + 12) % 12 + 1;

        const monthRecords = dataArray.filter(r => {
            const d = new Date(r.date);
            return d.getMonth() + 1 === m && d.getFullYear() === targetYear;
        });

        let value = 0;
        if (type === 'expense') {
            value = monthRecords.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
        } else if (type === 'income') {
            value = monthRecords.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
        } else if (type === 'study') {
            value = monthRecords.reduce((s, r) => s + r.duration, 0);
        } else if (type === 'exercise') {
            value = monthRecords.length;
        }

        result.push({
            month: `${targetYear}-${String(m).padStart(2, '0')}`,
            value: Math.round(value * 100) / 100
        });
    }

    return result;
}

/**
 * 获取分类统计
 */
function getCategoryStats(dataArray, categoryField, valueField) {
    const stats = {};
    dataArray.forEach(r => {
        const cat = r[categoryField];
        const val = r[valueField];
        stats[cat] = (stats[cat] || 0) + val;
    });
    return stats;
}

/**
 * 计算综合健康指数
 */
function getOverallScore() {
    const finance = getFinanceStats();
    const study = getStudyStats();
    const health = getHealthStats();

    // 支出健康度：支出占收入比例越低越好
    let financeScore = 50;
    if (finance.totalIncome > 0) {
        const ratio = finance.totalExpense / finance.totalIncome;
        if (ratio <= 0.5) financeScore = 100;
        else if (ratio <= 0.7) financeScore = 80;
        else if (ratio <= 0.9) financeScore = 60;
        else financeScore = 40;
    }

    // 学习健康度：日均学习时长
    let studyScore = 50;
    if (study.avgHours >= 4) studyScore = 100;
    else if (study.avgHours >= 2) studyScore = 80;
    else if (study.avgHours >= 1) studyScore = 60;
    else studyScore = 40;

    // 运动健康度：每月运动次数
    let healthScore = 50;
    if (health.exerciseCount >= 20) healthScore = 100;
    else if (health.exerciseCount >= 12) healthScore = 80;
    else if (health.exerciseCount >= 6) healthScore = 60;
    else healthScore = 40;

    return Math.round((financeScore + studyScore + healthScore) / 3);
}

/**
 * 初始化演示数据
 */
function initDemoData() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const data = {
        finance: [],
        study: [],
        health: [],
        settings: JSON.parse(JSON.stringify(DefaultData.settings))
    };

    // 生成6个月的财务数据
    for (let m = 0; m < 6; m++) {
        const targetMonth = month - m;
        const targetYear = targetMonth > 0 ? year : year - 1;
        const realMonth = targetMonth > 0 ? targetMonth : 12 + targetMonth;
        const daysInMonth = new Date(targetYear, realMonth, 0).getDate();

        // 每月15-25笔支出
        const expenseCount = 15 + Math.floor(Math.random() * 11);
        for (let i = 0; i < expenseCount; i++) {
            const day = 1 + Math.floor(Math.random() * daysInMonth);
            const cat = ExpenseCategories[Math.floor(Math.random() * ExpenseCategories.length)];
            let amount;
            switch (cat) {
                case '餐饮': amount = 15 + Math.random() * 85; break;
                case '交通': amount = 5 + Math.random() * 45; break;
                case '购物': amount = 50 + Math.random() * 450; break;
                case '娱乐': amount = 30 + Math.random() * 270; break;
                case '居住': amount = 500 + Math.random() * 2500; break;
                case '医疗': amount = 20 + Math.random() * 280; break;
                case '教育': amount = 50 + Math.random() * 350; break;
                default: amount = 10 + Math.random() * 90;
            }
            data.finance.push({
                id: generateId(),
                date: `${targetYear}-${String(realMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
                category: cat,
                description: `${cat}消费`,
                amount: Math.round(amount * 100) / 100,
                type: 'expense'
            });
        }

        // 每月1-2笔收入
        data.finance.push({
            id: generateId(),
            date: `${targetYear}-${String(realMonth).padStart(2, '0')}-05`,
            category: '工资',
            description: '月工资',
            amount: 8000 + Math.random() * 4000,
            type: 'income'
        });
    }

    // 生成6个月的学习数据
    for (let m = 0; m < 6; m++) {
        const targetMonth = month - m;
        const targetYear = targetMonth > 0 ? year : year - 1;
        const realMonth = targetMonth > 0 ? targetMonth : 12 + targetMonth;
        const daysInMonth = new Date(targetYear, realMonth, 0).getDate();

        const studyDays = 15 + Math.floor(Math.random() * 11); // 每月15-25天学习
        const usedDays = new Set();
        for (let i = 0; i < studyDays; i++) {
            let day;
            do { day = 1 + Math.floor(Math.random() * daysInMonth); } while (usedDays.has(day));
            usedDays.add(day);

            const sessions = 1 + Math.floor(Math.random() * 2); // 每天1-2个学习时段
            for (let s = 0; s < sessions; s++) {
                const subj = StudySubjects[Math.floor(Math.random() * StudySubjects.length)];
                data.study.push({
                    id: generateId(),
                    date: `${targetYear}-${String(realMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
                    subject: subj,
                    duration: Math.round((1 + Math.random() * 3) * 10) / 10,
                    note: `学习${subj}`
                });
            }
        }
    }

    // 生成6个月的健康数据
    for (let m = 0; m < 6; m++) {
        const targetMonth = month - m;
        const targetYear = targetMonth > 0 ? year : year - 1;
        const realMonth = targetMonth > 0 ? targetMonth : 12 + targetMonth;
        const daysInMonth = new Date(targetYear, realMonth, 0).getDate();

        const exerciseDays = 8 + Math.floor(Math.random() * 13); // 每月8-20天
        const usedDays = new Set();
        for (let i = 0; i < exerciseDays; i++) {
            let day;
            do { day = 1 + Math.floor(Math.random() * daysInMonth); } while (usedDays.has(day));
            usedDays.add(day);

            const exType = ExerciseTypes[Math.floor(Math.random() * ExerciseTypes.length)];
            let duration, calories;
            switch (exType) {
                case '跑步': duration = 20 + Math.floor(Math.random() * 40); calories = duration * 10; break;
                case '游泳': duration = 30 + Math.floor(Math.random() * 30); calories = duration * 8; break;
                case '健身': duration = 45 + Math.floor(Math.random() * 45); calories = duration * 7; break;
                case '瑜伽': duration = 30 + Math.floor(Math.random() * 30); calories = duration * 4; break;
                case '骑行': duration = 30 + Math.floor(Math.random() * 60); calories = duration * 9; break;
                case '篮球': duration = 60 + Math.floor(Math.random() * 60); calories = duration * 10; break;
                case '羽毛球': duration = 45 + Math.floor(Math.random() * 45); calories = duration * 7; break;
                case '跳绳': duration = 15 + Math.floor(Math.random() * 30); calories = duration * 12; break;
                default: duration = 30; calories = 300;
            }

            data.health.push({
                id: generateId(),
                date: `${targetYear}-${String(realMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
                exerciseType: exType,
                duration: duration,
                calories: calories,
                note: `${exType}训练`
            });
        }
    }

    saveData(data);
    return data;
}

/**
 * 清除当前用户所有数据
 */
function clearAllData() {
    const key = getUserStorageKey();
    localStorage.removeItem(key);
    saveData(JSON.parse(JSON.stringify(DefaultData)));
}

// ========================================
// 编辑与删除记录
// ========================================

function deleteRecord(type, id) {
    const data = loadData();
    if (type === 'finance') {
        data.finance = data.finance.filter(r => r.id !== id);
    } else if (type === 'study') {
        data.study = data.study.filter(r => r.id !== id);
    } else if (type === 'health') {
        data.health = data.health.filter(r => r.id !== id);
    }
    saveData(data);
}

function updateRecord(type, id, updates) {
    const data = loadData();
    let records;
    if (type === 'finance') records = data.finance;
    else if (type === 'study') records = data.study;
    else if (type === 'health') records = data.health;
    else return;

    const idx = records.findIndex(r => r.id === id);
    if (idx !== -1) {
        records[idx] = { ...records[idx], ...updates };
        saveData(data);
    }
}

// ========================================
// 预算与目标管理
// ========================================

function getSettings() {
    const data = loadData();
    return data.settings || DefaultData.settings;
}

function updateSettings(updates) {
    const data = loadData();
    data.settings = { ...data.settings, ...updates };
    saveData(data);
}

function getBudgetRemaining() {
    const settings = getSettings();
    const finance = getFinanceStats();
    return {
        budget: settings.budget || 5000,
        spent: finance.totalExpense,
        remaining: (settings.budget || 5000) - finance.totalExpense,
        percent: settings.budget > 0 ? Math.round((finance.totalExpense / settings.budget) * 100) : 0
    };
}

function getStudyProgress() {
    const settings = getSettings();
    const study = getStudyStats();
    return {
        goal: settings.studyGoal || 40,
        current: study.totalHours,
        percent: settings.studyGoal > 0 ? Math.round((study.totalHours / settings.studyGoal) * 100) : 0
    };
}

function getExerciseProgress() {
    const settings = getSettings();
    const health = getHealthStats();
    return {
        goal: settings.exerciseGoal || 15,
        current: health.exerciseCount,
        percent: settings.exerciseGoal > 0 ? Math.round((health.exerciseCount / settings.exerciseGoal) * 100) : 0
    };
}

// ========================================
// 体重/BMI
// ========================================

function addWeightRecord(record) {
    const data = loadData();
    if (!data.settings) data.settings = {};
    if (!data.settings.weightLog) data.settings.weightLog = [];
    const height = record.height || 170;
    const bmi = record.weight / ((height / 100) * (height / 100));
    data.settings.weightLog.push({
        date: record.date,
        weight: parseFloat(record.weight),
        bmi: Math.round(bmi * 10) / 10
    });
    data.settings.weightLog.sort((a, b) => a.date.localeCompare(b.date));
    saveData(data);
}

// ========================================
// 睡眠记录
// ========================================

function addSleepRecord(record) {
    const data = loadData();
    if (!data.settings) data.settings = {};
    if (!data.settings.sleepLog) data.settings.sleepLog = [];
    data.settings.sleepLog.push({
        date: record.date,
        hours: parseFloat(record.hours),
        quality: record.quality || '一般'
    });
    data.settings.sleepLog.sort((a, b) => a.date.localeCompare(b.date));
    saveData(data);
}

// ========================================
// 习惯打卡
// ========================================

function toggleHabit(habitName, dateStr) {
    const data = loadData();
    if (!data.settings) data.settings = {};
    if (!data.settings.habits) data.settings.habits = {};
    if (!data.settings.habits[habitName]) data.settings.habits[habitName] = [];

    const dates = data.settings.habits[habitName];
    const idx = dates.indexOf(dateStr);
    if (idx === -1) {
        dates.push(dateStr);
    } else {
        dates.splice(idx, 1);
    }
    saveData(data);
    return dates.includes(dateStr);
}

function getHabitStreak(habitName) {
    const data = loadData();
    if (!data.settings || !data.settings.habits) return 0;
    const dates = (data.settings.habits[habitName] || []).sort();
    if (dates.length === 0) return 0;

    let streak = 1;
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Check if today is checked
    if (dates[dates.length - 1] !== todayStr) {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (dates[dates.length - 1] !== yesterday.toISOString().split('T')[0]) {
            return 0;
        }
    }

    for (let i = dates.length - 2; i >= 0; i--) {
        const d1 = new Date(dates[i + 1]);
        const d2 = new Date(dates[i]);
        const diff = (d1 - d2) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
            streak++;
        } else {
            break;
        }
    }
    return streak;
}

// ========================================
// 成就系统
// ========================================

function getAchievements() {
    const data = loadData();
    const achievements = [];

    // 记账成就
    const totalFinance = data.finance.length;
    if (totalFinance >= 100) achievements.push({ id: 'finance_100', name: '记账达人', desc: '累计记录100笔财务', icon: '💰' });
    else if (totalFinance >= 50) achievements.push({ id: 'finance_50', name: '理财新手', desc: '累计记录50笔财务', icon: '💵' });
    else if (totalFinance >= 10) achievements.push({ id: 'finance_10', name: '开始记账', desc: '累计记录10笔财务', icon: '🪙' });

    // 学习成就
    const totalStudy = data.study.reduce((s, r) => s + r.duration, 0);
    if (totalStudy >= 500) achievements.push({ id: 'study_500', name: '学习大师', desc: '累计学习500小时', icon: '🎓' });
    else if (totalStudy >= 200) achievements.push({ id: 'study_200', name: '学霸', desc: '累计学习200小时', icon: '📚' });
    else if (totalStudy >= 50) achievements.push({ id: 'study_50', name: '勤学者', desc: '累计学习50小时', icon: '📖' });

    // 运动成就
    const totalExercise = data.health.length;
    if (totalExercise >= 100) achievements.push({ id: 'exercise_100', name: '运动健将', desc: '累计运动100次', icon: '🏆' });
    else if (totalExercise >= 50) achievements.push({ id: 'exercise_50', name: '运动达人', desc: '累计运动50次', icon: '💪' });
    else if (totalExercise >= 20) achievements.push({ id: 'exercise_20', name: '开始运动', desc: '累计运动20次', icon: '🏃' });

    // 连续打卡成就
    const studyStreak = getHabitStreak('学习');
    if (studyStreak >= 30) achievements.push({ id: 'streak_30', name: '月度全勤', desc: '连续学习打卡30天', icon: '🔥' });
    else if (studyStreak >= 7) achievements.push({ id: 'streak_7', name: '周全勤', desc: '连续学习打卡7天', icon: '⭐' });

    // 预算控制成就
    const budget = getBudgetRemaining();
    if (budget.percent <= 90 && budget.spent > 0) achievements.push({ id: 'budget_saver', name: '省钱能手', desc: '月度支出控制在预算90%以内', icon: '🎯' });

    return achievements;
}

// ========================================
// 周报/月报数据
// ========================================

function generateReport(period) {
    const finance = getFinanceStats();
    const study = getStudyStats();
    const health = getHealthStats();
    const budget = getBudgetRemaining();
    const achievements = getAchievements();

    const lines = [];
    lines.push(`📊 **个人数据${period === 'week' ? '周' : '月'}报**`);
    lines.push(`生成时间：${new Date().toLocaleDateString('zh-CN')}`);
    lines.push('');
    lines.push('💰 **财务**');
    lines.push(`- 总支出：¥${finance.totalExpense.toFixed(2)}`);
    lines.push(`- 总收入：¥${finance.totalIncome.toFixed(2)}`);
    lines.push(`- 结余：¥${finance.balance.toFixed(2)}`);
    if (budget.budget > 0) {
        lines.push(`- 预算使用：${budget.percent}%（${budget.percent > 90 ? '⚠️ 注意控制' : '✅ 良好'}）`);
    }
    lines.push('');
    lines.push('📚 **学习**');
    lines.push(`- 总时长：${study.totalHours}h`);
    lines.push(`- 打卡天数：${study.checkDays}天`);
    lines.push(`- 日均学习：${study.avgHours}h`);
    lines.push('');
    lines.push('🏃 **健康**');
    lines.push(`- 运动次数：${health.exerciseCount}次`);
    lines.push(`- 运动时长：${health.totalDuration}分钟`);
    lines.push(`- 消耗卡路里：${health.totalCalories}kcal`);
    lines.push('');
    if (achievements.length > 0) {
        lines.push('🏅 **已解锁成就**');
        achievements.forEach(a => lines.push(`  ${a.icon} ${a.name} - ${a.desc}`));
    }

    return lines.join('\n');
}
