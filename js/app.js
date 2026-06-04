/* ========================================
   个人数据仪表盘 - 主应用逻辑 v2.0
   页面导航、数据刷新、弹窗交互、表格渲染
   预算/目标/编辑删除/搜索/主题/习惯/成就/报告/对比
   ======================================== */

// ========================================
// 云同步防抖
// ========================================
let cloudSyncTimer = null;
function scheduleCloudSync() {
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
        if (typeof uploadToCloud === 'function') {
            uploadToCloud();
        }
    }, 1500);
}

// ========================================
// 页面导航
// ========================================

function navigateTo(pageName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + pageName);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`[data-page="${pageName}"]`);
    if (navItem) navItem.classList.add('active');

    disposeAllCharts();
    renderPageCharts(pageName);
}

function renderPageCharts(pageName) {
    switch (pageName) {
        case 'overview':
            updateOverviewStats();
            renderOverviewExpense();
            renderOverviewStudy();
            renderOverviewPie();
            renderBudgetProgress();
            renderGoalProgress();
            break;
        case 'finance':
            updateFinanceStats();
            renderFinanceTrend();
            renderFinancePie();
            renderFinanceTable();
            break;
        case 'study':
            updateStudyStats();
            renderStudyTrend();
            renderStudyPie();
            renderStudyHeatmap();
            renderStudyTable();
            break;
        case 'health':
            updateHealthStats();
            renderHealthTrend();
            renderHealthPie();
            renderHealthTable();
            renderBMITrend();
            renderSleepChart();
            break;
        case 'habits':
            renderHabitsPage();
            break;
        case 'achievements':
            renderAchievementsPage();
            break;
        case 'report':
            renderReportPage();
            break;
        case 'compare':
            updateComparePage();
            break;
        case 'settings':
            updateSettingsPage();
            break;
    }
}

// ========================================
// 统计数字更新
// ========================================

function updateOverviewStats() {
    const finance = getFinanceStats();
    const study = getStudyStats();
    const health = getHealthStats();

    const lastExpense = getLastMonthFinanceStats();
    const lastStudy = getLastMonthStudyStats();
    const lastExercise = getLastMonthHealthStats();

    document.getElementById('totalExpense').textContent = '¥' + finance.totalExpense.toFixed(2);
    if (lastExpense > 0) {
        const diff = ((finance.totalExpense - lastExpense) / lastExpense * 100).toFixed(1);
        const el = document.getElementById('expenseTrend');
        el.textContent = `较上月 ${diff > 0 ? '↑' : '↓'}${Math.abs(diff)}%`;
        el.className = 'stat-change ' + (diff <= 0 ? 'positive' : 'negative');
    }

    document.getElementById('totalStudyHours').textContent = study.totalHours + 'h';
    if (lastStudy > 0) {
        const diff = ((study.totalHours - lastStudy) / lastStudy * 100).toFixed(1);
        const el = document.getElementById('studyTrend');
        el.textContent = `较上月 ${diff > 0 ? '↑' : '↓'}${Math.abs(diff)}%`;
        el.className = 'stat-change ' + (diff >= 0 ? 'positive' : 'negative');
    }

    document.getElementById('totalExercise').textContent = health.exerciseCount + '次';
    if (lastExercise > 0) {
        const diff = ((health.exerciseCount - lastExercise) / lastExercise * 100).toFixed(1);
        const el = document.getElementById('exerciseTrend');
        el.textContent = `较上月 ${diff > 0 ? '↑' : '↓'}${Math.abs(diff)}%`;
        el.className = 'stat-change ' + (diff >= 0 ? 'positive' : 'negative');
    }

    const score = getOverallScore();
    document.getElementById('overallScore').textContent = score;
    const scoreEl = document.getElementById('scoreTrend');
    if (score >= 80) { scoreEl.textContent = '优秀'; scoreEl.className = 'stat-change positive'; }
    else if (score >= 60) { scoreEl.textContent = '良好'; scoreEl.className = 'stat-change'; }
    else { scoreEl.textContent = '需改善'; scoreEl.className = 'stat-change negative'; }
}

function renderBudgetProgress() {
    const budget = getBudgetRemaining();
    document.getElementById('budgetSpent').textContent = '¥' + budget.spent.toFixed(2);
    document.getElementById('budgetRemaining').textContent = '¥' + budget.remaining.toFixed(2);
    document.getElementById('budgetTotal').textContent = '¥' + budget.budget.toFixed(2);
    document.getElementById('budgetPercent').textContent = budget.percent + '%';

    const progressBar = document.getElementById('budgetProgressBar');
    progressBar.style.width = Math.min(budget.percent, 100) + '%';
    progressBar.className = 'progress-fill ' + (budget.percent > 90 ? 'danger' : budget.percent > 70 ? 'warning' : 'success');

    if (budget.percent > 100) {
        document.getElementById('budgetAlert').style.display = 'flex';
    } else {
        document.getElementById('budgetAlert').style.display = 'none';
    }
}

function renderGoalProgress() {
    const studyProg = getStudyProgress();
    const exerciseProg = getExerciseProgress();

    createProgressRing('studyGoalRing', studyProg.percent, '#10B981', studyProg.current + '/' + studyProg.goal + 'h');
    createProgressRing('exerciseGoalRing', exerciseProg.percent, '#3B82F6', exerciseProg.current + '/' + exerciseProg.goal + '次');

    document.getElementById('studyGoalLabel').textContent = `学习目标: ${studyProg.current}/${studyProg.goal}h`;
    document.getElementById('exerciseGoalLabel').textContent = `运动目标: ${exerciseProg.current}/${exerciseProg.goal}次`;
}

function updateFinanceStats() {
    const stats = getFinanceStats();
    const budget = getBudgetRemaining();
    document.getElementById('finTotalExpense').textContent = '¥' + stats.totalExpense.toFixed(2);
    document.getElementById('finTotalIncome').textContent = '¥' + stats.totalIncome.toFixed(2);
    document.getElementById('finBalance').textContent = '¥' + stats.balance.toFixed(2);
    document.getElementById('finBudget').textContent = '¥' + budget.remaining.toFixed(2);
}

function updateStudyStats() {
    const stats = getStudyStats();
    document.getElementById('stuTotalHours').textContent = stats.totalHours + 'h';
    document.getElementById('stuCheckDays').textContent = stats.checkDays + '天';
    document.getElementById('stuAvgHours').textContent = stats.avgHours + 'h';
}

function updateHealthStats() {
    const stats = getHealthStats();
    document.getElementById('hlthExercise').textContent = stats.exerciseCount + '次';
    document.getElementById('hlthDuration').textContent = stats.totalDuration + 'min';
    document.getElementById('hlthCalories').textContent = stats.totalCalories + 'kcal';
}

// ========================================
// 表格渲染（带搜索、编辑、删除）
// ========================================

function renderFinanceTable(filterType, searchTerm) {
    const data = loadData();
    let records = [...data.finance].sort((a, b) => b.date.localeCompare(a.date));

    if (filterType && filterType !== 'all') {
        records = records.filter(r => r.type === filterType);
    }
    if (searchTerm) {
        const s = searchTerm.toLowerCase();
        records = records.filter(r =>
            r.category.toLowerCase().includes(s) ||
            r.description.toLowerCase().includes(s) ||
            r.date.includes(s)
        );
    }

    const tbody = document.querySelector('#financeTable tbody');
    tbody.innerHTML = records.map(r => `
        <tr data-id="${r.id}">
            <td>${r.date}</td>
            <td>${r.category}</td>
            <td>${r.description}</td>
            <td style="color:${r.type === 'expense' ? '#EF4444' : '#10B981'};font-weight:600">
                ${r.type === 'expense' ? '-' : '+'}¥${r.amount.toFixed(2)}
            </td>
            <td><span class="badge badge-${r.type}">${r.type === 'expense' ? '支出' : '收入'}</span></td>
            <td>
                <button class="btn-icon-sm edit-btn" data-type="finance" data-id="${r.id}" title="编辑">✏️</button>
                <button class="btn-icon-sm delete-btn" data-type="finance" data-id="${r.id}" title="删除">🗑️</button>
            </td>
        </tr>
    `).join('');

    if (records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94A3B8;padding:32px;">暂无数据</td></tr>';
    }

    bindTableActions();
}

function renderHealthTable(searchTerm) {
    const stats = getHealthStats();
    let records = [...stats.records].sort((a, b) => b.date.localeCompare(a.date));

    if (searchTerm) {
        const s = searchTerm.toLowerCase();
        records = records.filter(r =>
            r.exerciseType.toLowerCase().includes(s) ||
            r.note.toLowerCase().includes(s) ||
            r.date.includes(s)
        );
    }

    const tbody = document.querySelector('#healthTable tbody');
    tbody.innerHTML = records.map(r => `
        <tr data-id="${r.id}">
            <td>${r.date}</td>
            <td>${r.exerciseType}</td>
            <td>${r.duration}分钟</td>
            <td>${r.calories}kcal</td>
            <td>${r.note}</td>
            <td>
                <button class="btn-icon-sm edit-btn" data-type="health" data-id="${r.id}" title="编辑">✏️</button>
                <button class="btn-icon-sm delete-btn" data-type="health" data-id="${r.id}" title="删除">🗑️</button>
            </td>
        </tr>
    `).join('');

    if (records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94A3B8;padding:32px;">暂无数据</td></tr>';
    }

    bindTableActions();
}

function renderStudyTable(searchTerm) {
    const data = loadData();
    let records = [...data.study].sort((a, b) => b.date.localeCompare(a.date));

    if (searchTerm) {
        const s = searchTerm.toLowerCase();
        records = records.filter(r =>
            r.subject.toLowerCase().includes(s) ||
            (r.note || '').toLowerCase().includes(s) ||
            r.date.includes(s)
        );
    }

    const tbody = document.querySelector('#studyTable tbody');
    if (!tbody) return;
    tbody.innerHTML = records.map(r => `
        <tr data-id="${r.id}">
            <td>${r.date}</td>
            <td>${r.subject}</td>
            <td>${r.duration}h</td>
            <td>${r.note || ''}</td>
            <td>
                <button class="btn-icon-sm edit-btn" data-type="study" data-id="${r.id}" title="编辑">✏️</button>
                <button class="btn-icon-sm delete-btn" data-type="study" data-id="${r.id}" title="删除">🗑️</button>
            </td>
        </tr>
    `).join('');

    if (records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#94A3B8;padding:32px;">暂无数据</td></tr>';
    }

    bindTableActions();
}

function bindTableActions() {
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.onclick = function () {
            const type = this.dataset.type;
            const id = this.dataset.id;
            if (confirm('确定要删除这条记录吗？')) {
                deleteRecord(type, id);
                refreshAll();
            }
        };
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.onclick = function () {
            const type = this.dataset.type;
            const id = this.dataset.id;
            openEditModal(type, id);
        };
    });
}

// ========================================
// 弹窗逻辑
// ========================================

let currentModalType = null;
let editingId = null;

function openModal(type) {
    currentModalType = type;
    editingId = null;
    const overlay = document.getElementById('modalOverlay');
    const body = document.getElementById('modalBody');
    const title = document.getElementById('modalTitle');

    overlay.classList.add('show');

    switch (type) {
        case 'finance':
            title.textContent = '添加财务记录';
            body.innerHTML = `
                <div class="form-group"><label>日期</label><input type="date" id="finDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>类型</label><select id="finType"><option value="expense">支出</option><option value="income">收入</option></select></div>
                <div class="form-group"><label>分类</label><select id="finCategory">${ExpenseCategories.map(c => `<option value="${c}">${c}</option>`).join('')}</select></div>
                <div class="form-group"><label>金额 (元)</label><input type="number" id="finAmount" step="0.01" min="0.01" placeholder="请输入金额"></div>
                <div class="form-group"><label>描述</label><input type="text" id="finDesc" placeholder="备注说明"></div>
            `;
            document.getElementById('finType').addEventListener('change', function () {
                const catSelect = document.getElementById('finCategory');
                const cats = this.value === 'expense' ? ExpenseCategories : IncomeCategories;
                catSelect.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join('');
            });
            break;

        case 'study':
            title.textContent = '添加学习记录';
            body.innerHTML = `
                <div class="form-group"><label>日期</label><input type="date" id="stuDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>科目</label><select id="stuSubject">${StudySubjects.map(s => `<option value="${s}">${s}</option>`).join('')}</select></div>
                <div class="form-group"><label>学习时长 (小时)</label><input type="number" id="stuDuration" step="0.5" min="0.5" placeholder="如 2.5"></div>
                <div class="form-group"><label>备注</label><input type="text" id="stuNote" placeholder="学习内容"></div>
            `;
            break;

        case 'health':
            title.textContent = '添加运动记录';
            body.innerHTML = `
                <div class="form-group"><label>日期</label><input type="date" id="hlthDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>运动类型</label><select id="hlthType">${ExerciseTypes.map(t => `<option value="${t}">${t}</option>`).join('')}</select></div>
                <div class="form-group"><label>运动时长 (分钟)</label><input type="number" id="hlthDuration" min="1" placeholder="如 30" oninput="autoCalcHealthCalories()"></div>
                <div class="form-group"><label>消耗卡路里 (自动计算)</label><input type="text" id="hlthCaloriesDisplay" readonly placeholder="选择运动类型并输入时长后自动计算" style="background:#F1F5F9;color:#64748B;cursor:not-allowed;"></div>
                <input type="hidden" id="hlthCalories" value="0">
                <div class="form-group"><label>备注</label><input type="text" id="hlthNote" placeholder="运动感受"></div>
            `;
            // 绑定运动类型变化事件
            setTimeout(() => {
                const typeSel = document.getElementById('hlthType');
                if (typeSel) typeSel.addEventListener('change', autoCalcHealthCalories);
            }, 0);
            break;

        case 'weight':
            title.textContent = '记录体重';
            body.innerHTML = `
                <div class="form-group"><label>日期</label><input type="date" id="wtDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>体重 (kg)</label><input type="number" id="wtWeight" step="0.1" min="30" max="300" placeholder="如 65.5"></div>
                <div class="form-group"><label>身高 (cm)</label><input type="number" id="wtHeight" step="0.1" min="100" max="250" value="170" placeholder="用于计算BMI"></div>
            `;
            break;

        case 'sleep':
            title.textContent = '记录睡眠';
            body.innerHTML = `
                <div class="form-group"><label>日期</label><input type="date" id="slDate" value="${new Date().toISOString().split('T')[0]}"></div>
                <div class="form-group"><label>睡眠时长 (小时)</label><input type="number" id="slHours" step="0.5" min="0" max="24" placeholder="如 7.5"></div>
                <div class="form-group"><label>睡眠质量</label><select id="slQuality"><option value="优秀">优秀</option><option value="良好">良好</option><option value="一般">一般</option><option value="差">差</option></select></div>
            `;
            break;

        case 'budget':
            const settings = getSettings();
            title.textContent = '设置预算与目标';
            body.innerHTML = `
                <div class="form-group"><label>月度预算 (元)</label><input type="number" id="setBudget" value="${settings.budget || 5000}" min="0" step="100"></div>
                <div class="form-group"><label>月度学习目标 (小时)</label><input type="number" id="setStudyGoal" value="${settings.studyGoal || 40}" min="0" step="1"></div>
                <div class="form-group"><label>月度运动目标 (次)</label><input type="number" id="setExerciseGoal" value="${settings.exerciseGoal || 15}" min="0" step="1"></div>
            `;
            break;
    }
}

function openEditModal(type, id) {
    const data = loadData();
    let record;
    if (type === 'finance') record = data.finance.find(r => r.id === id);
    else if (type === 'study') record = data.study.find(r => r.id === id);
    else if (type === 'health') record = data.health.find(r => r.id === id);

    if (!record) return;

    editingId = id;
    currentModalType = type;
    const overlay = document.getElementById('modalOverlay');
    const body = document.getElementById('modalBody');
    const title = document.getElementById('modalTitle');
    overlay.classList.add('show');

    if (type === 'finance') {
        title.textContent = '编辑财务记录';
        body.innerHTML = `
            <div class="form-group"><label>日期</label><input type="date" id="finDate" value="${record.date}"></div>
            <div class="form-group"><label>类型</label><select id="finType"><option value="expense" ${record.type==='expense'?'selected':''}>支出</option><option value="income" ${record.type==='income'?'selected':''}>收入</option></select></div>
            <div class="form-group"><label>分类</label><select id="finCategory">${(record.type==='expense'?ExpenseCategories:IncomeCategories).map(c => `<option value="${c}" ${record.category===c?'selected':''}>${c}</option>`).join('')}</select></div>
            <div class="form-group"><label>金额 (元)</label><input type="number" id="finAmount" step="0.01" min="0.01" value="${record.amount}"></div>
            <div class="form-group"><label>描述</label><input type="text" id="finDesc" value="${record.description}"></div>
        `;
        document.getElementById('finType').addEventListener('change', function () {
            const catSelect = document.getElementById('finCategory');
            const cats = this.value === 'expense' ? ExpenseCategories : IncomeCategories;
            catSelect.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join('');
        });
    } else if (type === 'study') {
        title.textContent = '编辑学习记录';
        body.innerHTML = `
            <div class="form-group"><label>日期</label><input type="date" id="stuDate" value="${record.date}"></div>
            <div class="form-group"><label>科目</label><select id="stuSubject">${StudySubjects.map(s => `<option value="${s}" ${record.subject===s?'selected':''}>${s}</option>`).join('')}</select></div>
            <div class="form-group"><label>学习时长 (小时)</label><input type="number" id="stuDuration" step="0.5" min="0.5" value="${record.duration}"></div>
            <div class="form-group"><label>备注</label><input type="text" id="stuNote" value="${record.note || ''}"></div>
        `;
    } else if (type === 'health') {
        title.textContent = '编辑运动记录';
        body.innerHTML = `
            <div class="form-group"><label>日期</label><input type="date" id="hlthDate" value="${record.date}"></div>
            <div class="form-group"><label>运动类型</label><select id="hlthType">${ExerciseTypes.map(t => `<option value="${t}" ${record.exerciseType===t?'selected':''}>${t}</option>`).join('')}</select></div>
            <div class="form-group"><label>运动时长 (分钟)</label><input type="number" id="hlthDuration" min="1" value="${record.duration}" oninput="autoCalcHealthCalories()"></div>
            <div class="form-group"><label>消耗卡路里 (自动计算)</label><input type="text" id="hlthCaloriesDisplay" readonly value="${record.calories} kcal" style="background:#F1F5F9;color:#64748B;cursor:not-allowed;"></div>
            <input type="hidden" id="hlthCalories" value="${record.calories}">
            <div class="form-group"><label>备注</label><input type="text" id="hlthNote" value="${record.note || ''}"></div>
        `;
        // 绑定运动类型变化事件
        setTimeout(() => {
            const typeSel = document.getElementById('hlthType');
            if (typeSel) typeSel.addEventListener('change', autoCalcHealthCalories);
        }, 0);
    }
}

/**
 * 自动计算运动消耗卡路里（根据运动类型和时长）
 */
function autoCalcHealthCalories() {
    const typeEl = document.getElementById('hlthType');
    const durEl = document.getElementById('hlthDuration');
    const displayEl = document.getElementById('hlthCaloriesDisplay');
    const hiddenEl = document.getElementById('hlthCalories');
    if (!typeEl || !durEl || !displayEl || !hiddenEl) return;
    const type = typeEl.value;
    const dur = parseInt(durEl.value);
    if (!type || !dur || dur <= 0) {
        displayEl.value = '';
        hiddenEl.value = '0';
        return;
    }
    const calories = calcCalories(type, dur);
    displayEl.value = calories + ' kcal';
    hiddenEl.value = calories;
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
    currentModalType = null;
    editingId = null;
}

function submitModal() {
    switch (currentModalType) {
        case 'finance': {
            const updates = {
                date: document.getElementById('finDate').value,
                type: document.getElementById('finType').value,
                category: document.getElementById('finCategory').value,
                amount: parseFloat(document.getElementById('finAmount').value),
                description: document.getElementById('finDesc').value
            };
            if (!updates.date || !updates.amount || updates.amount <= 0) { alert('请填写完整的日期和金额'); return; }
            if (editingId) {
                updateRecord('finance', editingId, updates);
            } else {
                addFinanceRecord(updates);
            }
            break;
        }
        case 'study': {
            const record = {
                date: document.getElementById('stuDate').value,
                subject: document.getElementById('stuSubject').value,
                duration: parseFloat(document.getElementById('stuDuration').value),
                note: document.getElementById('stuNote').value
            };
            if (!record.date || !record.duration || record.duration <= 0) { alert('请填写完整的日期和时长'); return; }
            if (editingId) {
                updateRecord('study', editingId, record);
            } else {
                addStudyRecord(record);
            }
            break;
        }
        case 'health': {
            const exerciseType = document.getElementById('hlthType').value;
            const duration = parseInt(document.getElementById('hlthDuration').value);
            const calories = calcCalories(exerciseType, duration);
            document.getElementById('hlthCalories').value = calories;
            const record = {
                date: document.getElementById('hlthDate').value,
                exerciseType: exerciseType,
                duration: duration,
                calories: calories,
                note: document.getElementById('hlthNote').value
            };
            if (!record.date || !record.duration) { alert('请填写完整的日期和时长'); return; }
            if (editingId) {
                updateRecord('health', editingId, record);
            } else {
                addHealthRecord(record);
            }
            break;
        }
        case 'weight': {
            const record = {
                date: document.getElementById('wtDate').value,
                weight: parseFloat(document.getElementById('wtWeight').value),
                height: parseFloat(document.getElementById('wtHeight').value)
            };
            if (!record.date || !record.weight) { alert('请填写完整'); return; }
            addWeightRecord(record);
            break;
        }
        case 'sleep': {
            const record = {
                date: document.getElementById('slDate').value,
                hours: parseFloat(document.getElementById('slHours').value),
                quality: document.getElementById('slQuality').value
            };
            if (!record.date || !record.hours) { alert('请填写完整'); return; }
            addSleepRecord(record);
            break;
        }
        case 'budget': {
            updateSettings({
                budget: parseFloat(document.getElementById('setBudget').value) || 5000,
                studyGoal: parseFloat(document.getElementById('setStudyGoal').value) || 40,
                exerciseGoal: parseFloat(document.getElementById('setExerciseGoal').value) || 15
            });
            break;
        }
    }
    closeModal();
    refreshAll();
}

// ========================================
// 快捷记账
// ========================================

function quickAddExpense() {
    const overlay = document.getElementById('quickAddOverlay');
    overlay.classList.add('show');
}

function submitQuickExpense() {
    const amount = parseFloat(document.getElementById('quickAmount').value);
    const category = document.getElementById('quickCategory').value;
    if (!amount || amount <= 0) { alert('请输入金额'); return; }

    addFinanceRecord({
        date: new Date().toISOString().split('T')[0],
        type: 'expense',
        category: category,
        amount: amount,
        description: document.getElementById('quickDesc').value || category + '消费'
    });

    document.getElementById('quickAddOverlay').classList.remove('show');
    document.getElementById('quickAmount').value = '';
    document.getElementById('quickDesc').value = '';
    refreshAll();
}

// ========================================
// 习惯打卡页
// ========================================

const DefaultHabits = ['学习', '运动', '阅读', '早睡', '喝水8杯', '冥想'];

function renderHabitsPage() {
    const settings = getSettings();
    const habits = settings.habits || {};
    const today = new Date().toISOString().split('T')[0];
    const container = document.getElementById('habitsContainer');
    const allHabits = Object.keys(habits).length > 0 ? Object.keys(habits) : [];

    // 确保默认习惯存在
    DefaultHabits.forEach(h => {
        if (!allHabits.includes(h)) {
            allHabits.push(h);
            if (!habits[h]) habits[h] = [];
        }
    });

    container.innerHTML = allHabits.map(name => {
        const dates = habits[name] || [];
        const checked = dates.includes(today);
        const streak = getHabitStreak(name);
        const totalDays = dates.length;

        return `
            <div class="habit-card ${checked ? 'checked' : ''}">
                <div class="habit-info">
                    <span class="habit-name">${name}</span>
                    <div class="habit-stats">
                        <span class="habit-streak">🔥 ${streak}天连续</span>
                        <span class="habit-total">📅 共${totalDays}天</span>
                    </div>
                </div>
                <button class="habit-check-btn ${checked ? 'checked' : ''}" data-habit="${name}" data-date="${today}">
                    ${checked ? '✅' : '○'}
                </button>
                <div class="habit-heatmap" id="habitHeat_${name.replace(/\s/g, '_')}"></div>
            </div>
        `;
    }).join('');

    // 绑定打卡按钮
    document.querySelectorAll('.habit-check-btn').forEach(btn => {
        btn.onclick = function () {
            const habit = this.dataset.habit;
            const date = this.dataset.date;
            const result = toggleHabit(habit, date);
            this.classList.toggle('checked', result);
            this.textContent = result ? '✅' : '○';
            this.closest('.habit-card').classList.toggle('checked', result);
            // 更新连续天数
            const newStreak = getHabitStreak(habit);
            this.closest('.habit-card').querySelector('.habit-streak').textContent = `🔥 ${newStreak}天连续`;
            // 刷新热力图
            setTimeout(() => renderHabitsHeatmap('habitHeat_' + habit.replace(/\s/g, '_'), habit), 100);
        };
    });

    // 渲染热力图
    setTimeout(() => {
        allHabits.forEach(h => {
            renderHabitsHeatmap('habitHeat_' + h.replace(/\s/g, '_'), h);
        });
    }, 200);
}

// ========================================
// 成就页
// ========================================

function renderAchievementsPage() {
    const achievements = getAchievements();
    const container = document.getElementById('achievementsContainer');

    if (achievements.length === 0) {
        container.innerHTML = '<div class="empty-state">🏅<br>还没有解锁成就<br><span>继续记录数据来解锁吧！</span></div>';
        return;
    }

    container.innerHTML = achievements.map(a => `
        <div class="achievement-card">
            <div class="achievement-icon">${a.icon}</div>
            <div class="achievement-info">
                <div class="achievement-name">${a.name}</div>
                <div class="achievement-desc">${a.desc}</div>
            </div>
        </div>
    `).join('');
}

// ========================================
// 报告页
// ========================================

function renderReportPage() {
    const report = generateReport('month');
    document.getElementById('reportContent').innerHTML = report.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    document.getElementById('reportDate').textContent = '生成时间：' + new Date().toLocaleDateString('zh-CN');
}

// ========================================
// 对比页
// ========================================

function updateComparePage() {
    const month1 = document.getElementById('compareMonth1').value;
    const month2 = document.getElementById('compareMonth2').value;
    if (month1 && month2) {
        renderCompareCharts(month1, month2);
    }
}

// ========================================
// 设置页
// ========================================

function updateSettingsPage() {
    const settings = getSettings();
    document.getElementById('setBudgetInput').value = settings.budget || 5000;
    document.getElementById('setStudyGoalInput').value = settings.studyGoal || 40;
    document.getElementById('setExerciseGoalInput').value = settings.exerciseGoal || 15;

    // 更新云同步状态
    if (typeof getSyncConfig === 'function' && typeof getSyncStatus === 'function') {
        const syncConfig = getSyncConfig();
        const syncStatus = getSyncStatus();
        const statusEl = document.getElementById('syncStatus');
        const tokenInput = document.getElementById('syncTokenInput');
        const enableBtn = document.getElementById('enableSyncBtn');
        const disableBtn = document.getElementById('disableSyncBtn');
        const manualSyncBtn = document.getElementById('manualSyncBtn');

        if (statusEl) {
            if (syncStatus.status === 'disabled') {
                statusEl.innerHTML = '<span style="color:#94A3B8;">⚪ 云同步未启用</span>';
            } else if (syncStatus.status === 'never') {
                statusEl.innerHTML = '<span style="color:#F59E0B;">🟡 已启用，等待首次同步...</span>';
            } else {
                statusEl.innerHTML = '<span style="color:#10B981;">🟢 已同步 (' + syncStatus.text + ')</span>';
            }
        }

        if (tokenInput && enableBtn && disableBtn) {
            if (syncConfig.enabled) {
                tokenInput.style.display = 'none';
                enableBtn.style.display = 'none';
                disableBtn.style.display = 'inline-block';
                if (manualSyncBtn) manualSyncBtn.style.display = 'inline-block';
            } else {
                tokenInput.style.display = 'inline-block';
                enableBtn.style.display = 'inline-block';
                disableBtn.style.display = 'none';
                if (manualSyncBtn) manualSyncBtn.style.display = 'none';
            }
        }
    }
}

function enableCloudSync() {
    const token = document.getElementById('syncTokenInput').value.trim();
    if (!token) {
        alert('请输入 GitHub Token');
        return;
    }
    enableSync(token).then(result => {
        alert(result.message);
        if (result.success) {
            // 启用后立即上传当前数据
            uploadToCloud();
            updateSettingsPage();
        }
    });
}

function disableCloudSync() {
    if (confirm('确定要禁用云同步吗？')) {
        disableSync();
        updateSettingsPage();
        alert('云同步已禁用');
    }
}

function manualCloudSync() {
    manualSync().then(result => {
        alert(result.message);
        if (result.success) {
            refreshAll();
        }
        updateSettingsPage();
    });
}

// ========================================
// 主题切换
// ========================================

function toggleTheme() {
    const settings = getSettings();
    const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: newTheme });
    applyTheme(newTheme);
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.getElementById('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
}

// ========================================
// 全局刷新
// ========================================

function refreshAll() {
    const activePage = document.querySelector('.page.active');
    if (!activePage) return;
    const pageName = activePage.id.replace('page-', '');
    renderPageCharts(pageName);
}

// ========================================
// 通知功能
// ========================================

function checkNotifications() {
    const settings = getSettings();
    const today = new Date().toISOString().split('T')[0];

    // 预算提醒
    const budget = getBudgetRemaining();
    if (budget.percent >= 80 && budget.percent < 100) {
        showNotification('预算提醒', `本月预算已使用 ${budget.percent}%，剩余 ¥${budget.remaining.toFixed(2)}`);
    } else if (budget.percent >= 100) {
        showNotification('⚠️ 预算超支', `本月已超支 ¥${Math.abs(budget.remaining).toFixed(2)}！`);
    }

    // 学习打卡提醒（晚上8点后未打卡）
    const hour = new Date().getHours();
    if (hour >= 20 && settings.habits && settings.habits['学习']) {
        if (!settings.habits['学习'].includes(today)) {
            showNotification('学习提醒', '今天还没有学习打卡哦，别忘了！📚');
        }
    }
}

function showNotification(title, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📊</text></svg>' });
    }
}

// ========================================
// 事件绑定
// ========================================

function initApp() {
    const user = getCurrentUser();
    if (!user) return;

    // 应用主题
    const settings = getSettings();
    applyTheme(settings.theme || 'light');

    // 侧边栏用户信息
    const initial = user.username.charAt(0).toUpperCase();
    document.getElementById('sidebarAvatar').textContent = initial;
    document.getElementById('sidebarUsername').textContent = user.username;

    // 日期显示
    updateDateDisplay();
    setInterval(updateDateDisplay, 60000);

    // 导航点击
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function (e) {
            e.preventDefault();
            const page = this.dataset.page;
            navigateTo(page);

            // 移动端关闭侧边栏
            if (window.innerWidth <= 768) {
                document.getElementById('sidebar').classList.remove('open');
            }
        });
    });

    // 移动端菜单按钮
    document.getElementById('menuToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });

    // 主题切换
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // 刷新按钮
    document.getElementById('refreshBtn').addEventListener('click', () => {
        refreshAll();
        const btn = document.getElementById('refreshBtn');
        btn.style.transform = 'rotate(360deg)';
        btn.style.transition = 'transform 0.5s ease';
        setTimeout(() => { btn.style.transform = ''; btn.style.transition = ''; }, 500);
    });

    // 添加记录按钮
    document.getElementById('addFinanceBtn').addEventListener('click', () => openModal('finance'));
    document.getElementById('addStudyBtn').addEventListener('click', () => openModal('study'));
    document.getElementById('addHealthBtn').addEventListener('click', () => openModal('health'));
    document.getElementById('addWeightBtn').addEventListener('click', () => openModal('weight'));
    document.getElementById('addSleepBtn').addEventListener('click', () => openModal('sleep'));
    document.getElementById('editBudgetBtn').addEventListener('click', () => openModal('budget'));

    // 快捷记账
    document.getElementById('quickAddBtn').addEventListener('click', quickAddExpense);
    const closeQuickAdd = () => { document.getElementById('quickAddOverlay').classList.remove('show'); };
    document.getElementById('quickAddClose2').addEventListener('click', closeQuickAdd);
    document.getElementById('quickAddCancel').addEventListener('click', closeQuickAdd);
    document.getElementById('quickAddSubmit').addEventListener('click', submitQuickExpense);
    document.getElementById('quickAddOverlay').addEventListener('click', function (e) {
        if (e.target === this) this.classList.remove('show');
    });

    // 弹窗
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalCancel').addEventListener('click', closeModal);
    document.getElementById('modalSubmit').addEventListener('click', submitModal);
    document.getElementById('modalOverlay').addEventListener('click', function (e) {
        if (e.target === this) closeModal();
    });

    // 财务过滤与搜索
    document.getElementById('financeFilterType').addEventListener('change', function () {
        const search = document.getElementById('financeSearch').value;
        renderFinanceTable(this.value, search);
    });
    document.getElementById('financeSearch').addEventListener('input', function () {
        const filter = document.getElementById('financeFilterType').value;
        renderFinanceTable(filter, this.value);
    });
    document.getElementById('healthSearch').addEventListener('input', function () {
        renderHealthTable(this.value);
    });
    const studySearchEl = document.getElementById('studySearch');
    if (studySearchEl) {
        studySearchEl.addEventListener('input', function () {
            renderStudyTable(this.value);
        });
    }

    // 设置页 - 预算目标保存
    document.getElementById('saveBudgetSettings').addEventListener('click', () => {
        updateSettings({
            budget: parseFloat(document.getElementById('setBudgetInput').value) || 5000,
            studyGoal: parseFloat(document.getElementById('setStudyGoalInput').value) || 40,
            exerciseGoal: parseFloat(document.getElementById('setExerciseGoalInput').value) || 15
        });
        alert('设置已保存！');
        refreshAll();
    });

    // 设置页 - 云同步
    const enableSyncBtn = document.getElementById('enableSyncBtn');
    const disableSyncBtn = document.getElementById('disableSyncBtn');
    const manualSyncBtn = document.getElementById('manualSyncBtn');
    if (enableSyncBtn) enableSyncBtn.addEventListener('click', enableCloudSync);
    if (disableSyncBtn) disableSyncBtn.addEventListener('click', disableCloudSync);
    if (manualSyncBtn) manualSyncBtn.addEventListener('click', manualCloudSync);

    // 设置页 - 初始化演示数据
    document.getElementById('initDemoData').addEventListener('click', () => {
        initDemoData();
        refreshAll();
        alert('演示数据已生成！共包含6个月的财务、学习、健康数据。');
    });

    // 设置页 - 清除数据
    document.getElementById('clearAllData').addEventListener('click', () => {
        if (confirm('确定要清除所有数据吗？此操作不可恢复！')) {
            clearAllData();
            refreshAll();
            alert('数据已清除');
        }
    });

    // 设置页 - 导出数据
    document.getElementById('exportData').addEventListener('click', () => {
        const data = loadData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dashboard-data-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });

    // 设置页 - 导出 Excel
    document.getElementById('exportExcel').addEventListener('click', exportToExcel);

    // 设置页 - 导入数据
    document.getElementById('importDataBtn').addEventListener('click', () => {
        document.getElementById('importFile').click();
    });
    document.getElementById('importFile').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
            try {
                const data = JSON.parse(ev.target.result);
                if (data.finance && data.study && data.health) {
                    saveData(data);
                    refreshAll();
                    alert('数据导入成功！');
                } else {
                    alert('数据格式不正确，请检查文件。');
                }
            } catch (err) {
                alert('JSON 解析失败，请检查文件格式。');
            }
        };
        reader.readAsText(file);
    });

    // 对比页
    document.getElementById('compareMonth1').addEventListener('change', updateComparePage);
    document.getElementById('compareMonth2').addEventListener('change', updateComparePage);

    // 报告页 - 复制
    document.getElementById('copyReport').addEventListener('click', () => {
        const text = document.getElementById('reportContent').innerText;
        navigator.clipboard.writeText(text).then(() => {
            alert('报告已复制到剪贴板！');
        });
    });

    // 退出登录
    document.getElementById('logoutBtn').addEventListener('click', () => {
        if (confirm('确定要退出登录吗？')) {
            logout();
        }
    });

    // 窗口大小改变时调整图表
    window.addEventListener('resize', () => {
        resizeAllCharts();
    });

    // 键盘快捷键
    window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeModal();
            document.getElementById('quickAddOverlay').classList.remove('show');
        }
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case '1': e.preventDefault(); navigateTo('overview'); break;
                case '2': e.preventDefault(); navigateTo('finance'); break;
                case '3': e.preventDefault(); navigateTo('study'); break;
                case '4': e.preventDefault(); navigateTo('health'); break;
                case '5': e.preventDefault(); navigateTo('habits'); break;
                case '6': e.preventDefault(); navigateTo('achievements'); break;
                case '7': e.preventDefault(); navigateTo('report'); break;
                case '8': e.preventDefault(); navigateTo('compare'); break;
                case '9': e.preventDefault(); navigateTo('settings'); break;
                case 'n': e.preventDefault(); openModal('finance'); break;
            }
        }
    });

    // 请求通知权限
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    // 每小时检查一次通知
    setInterval(checkNotifications, 3600000);
    // 初次加载时检查
    setTimeout(checkNotifications, 3000);

    // 登录后从云端同步数据
    if (typeof syncOnLogin === 'function') {
        syncOnLogin().then(synced => {
            if (synced) {
                console.log('[App] 已从云端同步数据');
                refreshAll();
            }
        });
    }

    // 初始渲染
    navigateTo('overview');
}

function updateDateDisplay() {
    const now = new Date();
    document.getElementById('currentDate').textContent =
        `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${['日', '一', '二', '三', '四', '五', '六'][now.getDay()]}曜日`;
}

// ========================================
// Excel 导出
// ========================================

function exportToExcel() {
    const data = loadData();
    let csv = '\uFEFF'; // BOM for Chinese

    // 财务数据
    csv += '=== 财务记录 ===\n';
    csv += '日期,类型,分类,描述,金额\n';
    data.finance.forEach(r => {
        csv += `${r.date},${r.type==='expense'?'支出':'收入'},${r.category},${r.description},${r.amount}\n`;
    });

    csv += '\n=== 学习记录 ===\n';
    csv += '日期,科目,时长(小时),备注\n';
    data.study.forEach(r => {
        csv += `${r.date},${r.subject},${r.duration},${r.note}\n`;
    });

    csv += '\n=== 运动记录 ===\n';
    csv += '日期,运动类型,时长(分钟),卡路里,备注\n';
    data.health.forEach(r => {
        csv += `${r.date},${r.exerciseType},${r.duration},${r.calories},${r.note}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

// ========================================
// 认证页面事件
// ========================================

function initAuth() {
    document.getElementById('showRegister').addEventListener('click', function (e) {
        e.preventDefault();
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('registerForm').style.display = 'block';
        document.getElementById('loginError').textContent = '';
        document.getElementById('registerError').textContent = '';
    });

    document.getElementById('showLogin').addEventListener('click', function (e) {
        e.preventDefault();
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('loginForm').style.display = 'block';
        document.getElementById('loginError').textContent = '';
        document.getElementById('registerError').textContent = '';
    });

    document.getElementById('loginForm').addEventListener('submit', function (e) {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        const result = login(username, password);
        if (result.success) {
            showApp();
        } else {
            document.getElementById('loginError').textContent = result.message;
        }
    });

    document.getElementById('registerForm').addEventListener('submit', function (e) {
        e.preventDefault();
        const username = document.getElementById('regUsername').value.trim();
        const password = document.getElementById('regPassword').value;
        const password2 = document.getElementById('regPassword2').value;
        if (password !== password2) {
            document.getElementById('registerError').textContent = '两次密码不一致';
            return;
        }
        const result = register(username, password);
        if (result.success) {
            showApp();
        } else {
            document.getElementById('registerError').textContent = result.message;
        }
    });
}

function showApp() {
    document.getElementById('authOverlay').style.display = 'none';
    document.getElementById('appContainer').style.display = 'flex';
    initApp();
}

// 启动应用
document.addEventListener('DOMContentLoaded', function () {
    initAuth();
    const user = getCurrentUser();
    if (user) {
        showApp();
    }
});
