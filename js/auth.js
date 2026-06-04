/* ========================================
   个人数据仪表盘 - 用户认证模块
   注册/登录/登出，基于 localStorage
   ======================================== */

const AUTH_KEY = 'dashboard_users';
const SESSION_KEY = 'dashboard_session';

/**
 * 获取所有用户数据
 */
function getUsers() {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return {};
    try {
        return JSON.parse(raw);
    } catch (e) {
        return {};
    }
}

/**
 * 保存用户数据
 */
function saveUsers(users) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(users));
}

/**
 * 获取当前登录用户
 */
function getCurrentUser() {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

/**
 * 保存登录状态
 */
function saveSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
        username: user.username,
        loginTime: Date.now()
    }));
}

/**
 * 清除登录状态
 */
function clearSession() {
    localStorage.removeItem(SESSION_KEY);
}

/**
 * 注册
 */
function register(username, password) {
    const users = getUsers();

    // 校验用户名
    if (!username || username.length < 3 || username.length > 20) {
        return { success: false, message: '用户名需要3-20位' };
    }
    if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
        return { success: false, message: '用户名只能包含字母、数字、下划线和中文' };
    }

    // 校验密码
    if (!password || password.length < 6) {
        return { success: false, message: '密码至少6位' };
    }

    // 检查是否已存在
    if (users[username]) {
        return { success: false, message: '用户名已存在' };
    }

    // 简单哈希存储（生产环境应使用 bcrypt 等）
    const hashedPassword = simpleHash(password);

    users[username] = {
        password: hashedPassword,
        createdAt: new Date().toISOString()
    };

    saveUsers(users);

    // 注册后自动登录
    saveSession({ username });

    return { success: true, message: '注册成功' };
}

/**
 * 登录
 */
function login(username, password) {
    const users = getUsers();

    if (!username || !password) {
        return { success: false, message: '请输入用户名和密码' };
    }

    const user = users[username];
    if (!user) {
        return { success: false, message: '用户名不存在' };
    }

    const hashedPassword = simpleHash(password);
    if (user.password !== hashedPassword) {
        return { success: false, message: '密码错误' };
    }

    saveSession({ username });

    return { success: true, message: '登录成功' };
}

/**
 * 退出登录
 */
function logout() {
    clearSession();
    // 重载页面回到登录界面
    location.reload();
}

/**
 * 简单密码哈希（SHA-256 简化版，仅用于本地演示）
 */
function simpleHash(str) {
    let hash = 0;
    const prime = 31;
    const mod = 2147483647;

    for (let i = 0; i < str.length; i++) {
        hash = ((hash * prime) + str.charCodeAt(i)) % mod;
    }

    // 加入盐值
    const salt = 'dashboard_salt_2024';
    let result = '';
    for (let i = 0; i < salt.length; i++) {
        result += String.fromCharCode(((hash + salt.charCodeAt(i) * 7) % 93) + 33);
    }

    return result;
}
