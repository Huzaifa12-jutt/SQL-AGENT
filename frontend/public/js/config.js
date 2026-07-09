// ============================================================
// AI SQL Agent - API Configuration
// ============================================================

const HF_BACKEND_URL = "http://192.168.1.6:5000";

function getApiUrl() {
    if (window.__BACKEND_URL__ && window.__BACKEND_URL__ !== "__BACKEND_URL__") {
        return window.__BACKEND_URL__;
    }
    const saved = localStorage.getItem("backend_api_url");
    if (saved) return saved;
    const hostname = window.location.hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
        return "http://localhost:5000";
    }
    if (hostname.startsWith("192.168.") || hostname.startsWith("10.")) {
        return `http://${hostname.replace(/:\d+$/, "")}:5000`;
    }
    return HF_BACKEND_URL;
}

// ============================================================
// FIX: Check if already defined before declaring
// ============================================================
if (typeof window.API_BASE_URL === 'undefined') {
    window.API_BASE_URL = getApiUrl();
}

// Also set as var for script.js compatibility
var API_BASE_URL = window.API_BASE_URL;

console.log("🔗 API Base URL:", API_BASE_URL);
console.log("📍 Hostname:", window.location.hostname);

// ============================================================
// API ENDPOINTS
// ============================================================
const API = {
    // Auth
    login:           `${API_BASE_URL}/api/auth/login`,
    register:        `${API_BASE_URL}/api/auth/register`,
    logout:          `${API_BASE_URL}/api/auth/logout`,
    me:              `${API_BASE_URL}/api/auth/me`,

    // Status
    health:          `${API_BASE_URL}/api/health`,
    status:          `${API_BASE_URL}/api/status`,

    // Database
    uploadDatabase:  `${API_BASE_URL}/api/upload-database`,
    listDatabases:   `${API_BASE_URL}/api/databases`,
    selectDatabase:  (n) => `${API_BASE_URL}/api/select-database/${encodeURIComponent(n)}`,
    deleteDatabase:  (n) => `${API_BASE_URL}/api/delete-database/${encodeURIComponent(n)}`,
    downloadDatabase:`${API_BASE_URL}/api/download-database`,

    // Tables
    listTables:      `${API_BASE_URL}/api/tables`,
    getTable:        (n) => `${API_BASE_URL}/api/table/${encodeURIComponent(n)}`,

    // Query
    executeQuery:    `${API_BASE_URL}/api/query`,

    // Backups
    createBackup:    `${API_BASE_URL}/api/backup`,
    listBackups:     `${API_BASE_URL}/api/backups`,
    restoreBackup:   (n) => `${API_BASE_URL}/api/restore/${encodeURIComponent(n)}`,
    deleteBackup:    (n) => `${API_BASE_URL}/api/backup/${encodeURIComponent(n)}`,

    // Management
    clearAll:        `${API_BASE_URL}/api/clear-all`,
    getLogs:         `${API_BASE_URL}/api/logs`,
};

// ============================================================
// FIREBASE ID TOKEN
// ============================================================

async function getFirebaseIdToken(forceRefresh = false) {
    if (typeof auth === 'undefined') {
        console.warn("⚠️ Firebase auth not initialized");
        return null;
    }
    const user = auth.currentUser;
    if (!user) return null;
    try {
        return await user.getIdToken(forceRefresh);
    } catch (e) {
        console.error("Failed to get Firebase ID token:", e);
        return null;
    }
}

// ============================================================
// API CALL FUNCTION
// ============================================================

async function apiCall(url, options = {}) {
    const token = await getFirebaseIdToken();
    const headers = {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

    if (options.body instanceof FormData) {
        delete headers["Content-Type"];
    }

    let res = await fetch(url, { ...options, headers });

    if (res.status === 401 && token) {
        const freshToken = await getFirebaseIdToken(true);
        if (freshToken && freshToken !== token) {
            const retryHeaders = { ...headers, Authorization: `Bearer ${freshToken}` };
            res = await fetch(url, { ...options, headers: retryHeaders });
        }
    }

    if (res.status === 401) {
        const err = await res.json().catch(() => ({ error: "Unauthorized" }));
        if (err.auth_required) {
            window.location.replace("./login.html");
            throw new Error("Session expired. Please login again.");
        }
        throw new Error(err.error || "Unauthorized");
    }

    if (!res.ok) {
        const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(err.error || `HTTP ${res.status}`);
    }

    const ct = res.headers.get("content-type") || "";
    return ct.includes("application/json") ? res.json() : res;
}

console.log("✅ config.js loaded successfully!");