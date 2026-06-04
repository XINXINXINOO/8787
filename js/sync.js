/* ========================================
   个人数据仪表盘 - 云同步模块
   使用 GitHub Gist API 实现跨设备数据同步
   ======================================== */

const SYNC_CONFIG_KEY = 'dashboard_sync_config';

/**
 * 获取同步配置
 */
function getSyncConfig() {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return { enabled: false, token: '', gistId: '' };
    try {
        return JSON.parse(raw);
    } catch (e) {
        return { enabled: false, token: '', gistId: '' };
    }
}

/**
 * 保存同步配置
 */
function saveSyncConfig(config) {
    localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
}

/**
 * 启用云同步
 * @param {string} token - GitHub Personal Access Token (需要 gist 权限)
 */
async function enableSync(token) {
    if (!token || token.length < 10) {
        return { success: false, message: '请输入有效的 GitHub Token' };
    }

    // 验证 Token 是否有效
    try {
        const userResp = await fetch('https://api.github.com/user', {
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });

        if (!userResp.ok) {
            return { success: false, message: 'Token 无效，请检查后重试' };
        }

        const user = await userResp.json();
        const config = getSyncConfig();

        // 检查是否已有 Gist
        if (config.gistId) {
            // 验证 Gist 是否仍存在
            const gistResp = await fetch(`https://api.github.com/gists/${config.gistId}`, {
                headers: {
                    'Authorization': `token ${token}`,
                    'Accept': 'application/vnd.github.v3+json'
                }
            });
            if (gistResp.ok) {
                config.enabled = true;
                config.token = token;
                saveSyncConfig(config);
                return { success: true, message: `云同步已启用 (用户: ${user.login})` };
            }
        }

        // 创建新的 Gist 用于存储数据
        const createResp = await fetch('https://api.github.com/gists', {
            method: 'POST',
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                description: '个人数据仪表盘 - 数据同步 (请勿手动编辑)',
                public: false,
                files: {
                    'dashboard-data.json': {
                        content: JSON.stringify({ finance: [], study: [], health: [], settings: {} })
                    }
                }
            })
        });

        if (!createResp.ok) {
            const err = await createResp.json();
            return { success: false, message: '创建同步存储失败: ' + (err.message || '未知错误') };
        }

        const gist = await createResp.json();

        config.enabled = true;
        config.token = token;
        config.gistId = gist.id;
        saveSyncConfig(config);

        return { success: true, message: `云同步已启用 (用户: ${user.login})，Gist 已创建` };
    } catch (err) {
        return { success: false, message: '网络错误: ' + err.message };
    }
}

/**
 * 禁用云同步
 */
function disableSync() {
    const config = getSyncConfig();
    config.enabled = false;
    config.token = '';
    saveSyncConfig(config);
    return { success: true, message: '云同步已禁用' };
}

/**
 * 上传数据到 GitHub Gist（在数据变更后调用）
 */
async function uploadToCloud() {
    const config = getSyncConfig();
    if (!config.enabled || !config.token || !config.gistId) return;

    try {
        const user = getCurrentUser();
        if (!user) return;

        // 收集所有数据
        const dataKey = getUserStorageKey();
        const raw = localStorage.getItem(dataKey);
        const data = raw ? JSON.parse(raw) : { finance: [], study: [], health: [], settings: {} };

        const resp = await fetch(`https://api.github.com/gists/${config.gistId}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `token ${config.token}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                files: {
                    [`dashboard-data-${user.username}.json`]: {
                        content: JSON.stringify(data, null, 2)
                    }
                }
            })
        });

        if (resp.ok) {
            // 更新最后同步时间
            config.lastSync = new Date().toISOString();
            saveSyncConfig(config);
            console.log('[Sync] 数据已上传到云端');
        } else {
            const err = await resp.json();
            console.error('[Sync] 上传失败:', err.message);
        }
    } catch (err) {
        console.error('[Sync] 上传错误:', err.message);
    }
}

/**
 * 从 GitHub Gist 下载数据
 */
async function downloadFromCloud() {
    const config = getSyncConfig();
    if (!config.enabled || !config.token || !config.gistId) return null;

    try {
        const user = getCurrentUser();
        if (!user) return null;

        const resp = await fetch(`https://api.github.com/gists/${config.gistId}`, {
            headers: {
                'Authorization': `token ${config.token}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });

        if (!resp.ok) {
            console.error('[Sync] 下载失败:', resp.status);
            return null;
        }

        const gist = await resp.json();
        const fileName = `dashboard-data-${user.username}.json`;
        const file = gist.files && gist.files[fileName];

        if (!file || !file.content) {
            console.log('[Sync] 云端暂无该用户数据');
            return null;
        }

        const cloudData = JSON.parse(file.content);

        // 合并策略：云端数据直接覆盖本地（以云端为准）
        const dataKey = getUserStorageKey();
        const localRaw = localStorage.getItem(dataKey);
        let localData = localRaw ? JSON.parse(localRaw) : {};

        // 智能合并：保留本地比云端更新的记录
        const merged = mergeData(cloudData, localData);

        localStorage.setItem(dataKey, JSON.stringify(merged));
        config.lastSync = new Date().toISOString();
        saveSyncConfig(config);

        console.log('[Sync] 数据已从云端下载并合并');
        return merged;
    } catch (err) {
        console.error('[Sync] 下载错误:', err.message);
        return null;
    }
}

/**
 * 智能合并云端和本地数据
 * 以云端为主，但保留本地独有记录
 */
function mergeData(cloudData, localData) {
    const merged = JSON.parse(JSON.stringify(cloudData));

    if (!localData || Object.keys(localData).length === 0) return merged;

    // 合并 finance
    if (localData.finance && localData.finance.length > 0) {
        const cloudIds = new Set((cloudData.finance || []).map(r => r.id));
        const localUnique = localData.finance.filter(r => !cloudIds.has(r.id));
        merged.finance = [...(merged.finance || []), ...localUnique];
    }

    // 合并 study
    if (localData.study && localData.study.length > 0) {
        const cloudIds = new Set((cloudData.study || []).map(r => r.id));
        const localUnique = localData.study.filter(r => !cloudIds.has(r.id));
        merged.study = [...(merged.study || []), ...localUnique];
    }

    // 合并 health
    if (localData.health && localData.health.length > 0) {
        const cloudIds = new Set((cloudData.health || []).map(r => r.id));
        const localUnique = localData.health.filter(r => !cloudIds.has(r.id));
        merged.health = [...(merged.health || []), ...localUnique];
    }

    // 合并 settings（以云端为主，但保留本地独有字段）
    if (localData.settings) {
        merged.settings = { ...localData.settings, ...(cloudData.settings || {}) };
    }

    return merged;
}

/**
 * 强制从云端拉取数据（登录时调用）
 */
async function syncOnLogin() {
    const config = getSyncConfig();
    if (!config.enabled) return false;

    const result = await downloadFromCloud();
    return !!result;
}

/**
 * 获取同步状态信息
 */
function getSyncStatus() {
    const config = getSyncConfig();
    if (!config.enabled) {
        return { status: 'disabled', text: '未启用' };
    }

    const lastSync = config.lastSync;
    if (!lastSync) {
        return { status: 'never', text: '已启用，尚未同步' };
    }

    const diff = Date.now() - new Date(lastSync).getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return { status: 'synced', text: '刚刚同步' };
    if (minutes < 60) return { status: 'synced', text: `${minutes} 分钟前同步` };
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return { status: 'synced', text: `${hours} 小时前同步` };
    const days = Math.floor(hours / 24);
    return { status: 'synced', text: `${days} 天前同步` };
}

/**
 * 手动触发同步
 */
async function manualSync() {
    const config = getSyncConfig();
    if (!config.enabled) {
        return { success: false, message: '请先在设置中启用云同步' };
    }

    try {
        // 先上传本地数据
        await uploadToCloud();
        // 再从云端下载合并
        await downloadFromCloud();
        return { success: true, message: '同步完成！' };
    } catch (err) {
        return { success: false, message: '同步失败: ' + err.message };
    }
}
