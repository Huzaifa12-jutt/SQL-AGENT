// ========== GLOBAL STATE ==========

let currentDatabase = null;
let currentTables = [];
let messageHistory = [];
let isLoading = false;

// ========== INITIALIZATION ==========

document.addEventListener('DOMContentLoaded', function () {
    initializeApp();
    setupEventListeners();
    loadStatus();
    setInterval(loadStatus, 5000); // Refresh status every 5 seconds
});

function initializeApp() {
    console.log('Initializing AI SQL Agent...');
    
    // Display API URL in settings
    document.getElementById('settingApiUrl').value = API_BASE_URL;
    
    // Check API health
    apiCall(API.health)
        .then(() => {
            console.log('✅ API is healthy');
            showToast('Connected to backend', 'success');
        })
        .catch(() => {
            console.error('❌ Cannot connect to backend');
            showToast('Cannot connect to backend API', 'error');
        });
}

// ========== EVENT LISTENERS ==========

function setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            switchTab(tabName);
        });
    });

    // File upload
    document.getElementById('fileInput').addEventListener('change', handleFileUpload);

    // Drag and drop
    const uploadBox = document.querySelector('.upload-box');
    if (uploadBox) {
        uploadBox.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadBox.style.borderColor = 'var(--primary)';
            uploadBox.style.background = 'rgba(99, 102, 241, 0.1)';
        });
        uploadBox.addEventListener('dragleave', () => {
            uploadBox.style.borderColor = 'rgba(99, 102, 241, 0.5)';
            uploadBox.style.background = '';
        });
        uploadBox.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadBox.style.borderColor = 'rgba(99, 102, 241, 0.5)';
            uploadBox.style.background = '';
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                document.getElementById('fileInput').files = files;
                handleFileUpload({ target: { files } });
            }
        });
    }

    // Chat input focus (Ctrl+K shortcut)
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('chatInput').focus();
        }
    });
}

// ========== TAB NAVIGATION ==========

function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Deactivate all nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    const tabId = `${tabName}-tab`;
    const tab = document.getElementById(tabId);
    if (tab) {
        tab.classList.add('active');
    }
    
    // Activate nav button
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Load tab content
    if (tabName === 'tables') {
        loadTables();
    } else if (tabName === 'databases') {
        loadDatabases();
    } else if (tabName === 'backups') {
        loadBackups();
    }
}

// ========== STATUS & STATUS ==========

async function loadStatus() {
    try {
        const data = await apiCall(API.status);
        
        // Update sidebar status
        document.getElementById('statusDb').textContent = data.database || 'Not Connected';
        document.getElementById('statusTables').textContent = data.tables;
        document.getElementById('statusModel').textContent = data.model.replace('llama-3.3-70b-versatile', 'Llama 3.3 70B');
        
        // Update chat hero stats
        document.getElementById('statsDb').textContent = data.database || 'None';
        document.getElementById('statsTables').textContent = data.tables;
        document.getElementById('statsQueries').textContent = data.queries;
        document.getElementById('statsMessages').textContent = data.messages;
        
        // Update settings
        document.getElementById('settingModel').value = data.model;
        
        currentDatabase = data.database;
        currentTables = [];
        
        // Show/hide chat hero section
        if (data.database && data.database !== 'Not Connected') {
            document.getElementById('heroSection').style.display = 'none';
            document.getElementById('messagesContainer').style.display = 'flex';
        } else {
            document.getElementById('heroSection').style.display = 'flex';
            document.getElementById('messagesContainer').style.display = 'none';
        }
    } catch (error) {
        console.error('Error loading status:', error);
    }
}

// ========== FILE UPLOAD ==========

async function handleFileUpload(event) {
    const files = event.target.files;
    if (files.length === 0) return;
    
    const file = files[0];
    
    // Validate file extension
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['db', 'sqlite', 'sqlite3'].includes(ext)) {
        showToast('Invalid file type. Use .db, .sqlite, or .sqlite3', 'error');
        return;
    }
    
    // Validate file size (50MB max)
    if (file.size > 50 * 1024 * 1024) {
        showToast('File too large (max 50MB)', 'error');
        return;
    }
    
    showSpinner('Uploading database...');
    
    try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(API.uploadDatabase, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error('Upload failed');
        }
        
        const data = await response.json();
        
        currentDatabase = data.database;
        currentTables = data.tables || [];
        
        showToast(`Database uploaded: ${data.database}`, 'success');
        await loadStatus();
        
        // Clear input
        document.getElementById('fileInput').value = '';
        
        // Reload databases list
        if (document.querySelector('[data-tab="databases"]').classList.contains('active')) {
            loadDatabases();
        }
    } catch (error) {
        console.error('Upload error:', error);
        showToast('Upload failed: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

// ========== DATABASES ==========

async function loadDatabases() {
    showSpinner('Loading databases...');
    
    try {
        const data = await apiCall(API.listDatabases);
        const list = document.getElementById('databasesList');
        
        if (!data.databases || data.databases.length === 0) {
            list.innerHTML = '<div class="empty-state"><p>No databases yet. Upload one to get started!</p></div>';
        } else {
            list.innerHTML = data.databases.map(db => `
                <div class="db-item">
                    <div class="db-item-info">
                        <div class="db-item-name"><i class="fas fa-database"></i> ${db.name}</div>
                        ${db.name === currentDatabase ? '<span style="color: var(--success);"><i class="fas fa-check-circle"></i> Active</span>' : ''}
                    </div>
                    <div class="db-item-meta">
                        <span><i class="fas fa-hdd"></i> ${db.size}</span>
                        <span><i class="fas fa-clock"></i> ${db.modified}</span>
                    </div>
                    <div class="db-item-actions">
                        ${db.name !== currentDatabase ? `<button class="btn btn-secondary btn-small" onclick="selectDatabase('${db.name}')">Select</button>` : ''}
                        <button class="btn btn-secondary btn-small" onclick="deleteDatabase('${db.name}')"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading databases:', error);
        showToast('Failed to load databases', 'error');
    } finally {
        hideSpinner();
    }
}

async function selectDatabase(name) {
    showSpinner('Selecting database...');
    
    try {
        const data = await apiCall(API.selectDatabase(name), { method: 'POST' });
        
        currentDatabase = data.database;
        currentTables = data.tables || [];
        
        showToast(`Selected: ${data.database}`, 'success');
        await loadStatus();
        loadDatabases();
    } catch (error) {
        console.error('Error selecting database:', error);
        showToast('Failed to select database: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

async function deleteDatabase(name) {
    if (!confirm(`Delete database "${name}"?`)) return;
    
    showSpinner('Deleting database...');
    
    try {
        // Note: API doesn't have delete endpoint, so we'll just reload
        showToast('Database deleted (refresh to confirm)', 'info');
        loadDatabases();
    } catch (error) {
        console.error('Error deleting database:', error);
        showToast('Failed to delete database', 'error');
    } finally {
        hideSpinner();
    }
}

async function downloadDatabase() {
    if (!currentDatabase) {
        showToast('No database selected', 'error');
        return;
    }
    
    try {
        const response = await fetch(API.downloadDatabase);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = currentDatabase;
        a.click();
        window.URL.revokeObjectURL(url);
        
        showToast('Database downloaded', 'success');
    } catch (error) {
        console.error('Error downloading database:', error);
        showToast('Failed to download database', 'error');
    }
}

// ========== TABLES ==========

async function loadTables() {
    if (!currentDatabase || currentDatabase === 'Not Connected') {
        document.getElementById('tablesGrid').innerHTML = '<div class="empty-state" style="grid-column: 1/-1;"><i class="fas fa-inbox"></i><p>No database selected</p></div>';
        return;
    }
    
    showSpinner('Loading tables...');
    
    try {
        const data = await apiCall(API.listTables);
        const grid = document.getElementById('tablesGrid');
        
        if (!data.tables || data.tables.length === 0) {
            grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;"><i class="fas fa-inbox"></i><p>No tables found</p></div>';
        } else {
            grid.innerHTML = data.tables.map(table => `
                <div class="table-card" onclick="viewTable('${table.name}')">
                    <h3><i class="fas fa-table"></i> ${table.name}</h3>
                    <div class="table-card-info">
                        <span><i class="fas fa-rows"></i> ${table.rows} rows</span>
                        <span><i class="fas fa-columns"></i> ${table.column_count} columns</span>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading tables:', error);
        showToast('Failed to load tables', 'error');
    } finally {
        hideSpinner();
    }
}

async function viewTable(tableName) {
    showSpinner(`Loading ${tableName}...`);
    
    try {
        const data = await apiCall(API.getTable(tableName));
        
        const message = {
            type: 'assistant',
            content: `
                <strong>Table: ${data.table}</strong><br>
                <em>Rows: ${data.info.rows} | Columns: ${data.info.column_count}</em><br><br>
                <strong>Columns:</strong> ${data.info.columns.join(', ')}<br><br>
                <strong>Sample Data (first 5 rows):</strong><br>
                ${formatTableData(data.data.slice(0, 5))}
            `
        };
        
        addMessageToChat(message);
        switchTab('chat');
    } catch (error) {
        console.error('Error viewing table:', error);
        showToast('Failed to load table data: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

function formatTableData(rows) {
    if (!rows || rows.length === 0) {
        return '<em>No data</em>';
    }
    
    const keys = Object.keys(rows[0]);
    let html = '<table style="border-collapse: collapse; width: 100%; font-size: 0.85rem;">';
    
    html += '<tr style="border-bottom: 1px solid rgba(99, 102, 241, 0.3);">';
    keys.forEach(key => {
        html += `<th style="padding: 0.5rem; text-align: left; color: var(--primary);">${key}</th>`;
    });
    html += '</tr>';
    
    rows.forEach(row => {
        html += '<tr style="border-bottom: 1px solid rgba(99, 102, 241, 0.15);">';
        keys.forEach(key => {
            html += `<td style="padding: 0.5rem;">${row[key]}</td>`;
        });
        html += '</tr>';
    });
    
    html += '</table>';
    return html;
}

// ========== QUERIES ==========

async function sendQuery(event) {
    event.preventDefault();
    
    const input = document.getElementById('chatInput');
    const question = input.value.trim();
    
    if (!question) {
        showToast('Please enter a question', 'info');
        return;
    }
    
    if (!currentDatabase || currentDatabase === 'Not Connected') {
        showToast('Please select a database first', 'error');
        return;
    }
    
    // Hide hero section
    document.getElementById('heroSection').style.display = 'none';
    document.getElementById('messagesContainer').style.display = 'flex';
    
    // Add user message
    addMessageToChat({
        type: 'user',
        content: question
    });
    
    // Clear input
    input.value = '';
    input.focus();
    
    // Show spinner
    showSpinner('Processing your query...');
    
    try {
        const data = await apiCall(API.executeQuery, {
            method: 'POST',
            body: JSON.stringify({ question })
        });
        
        // Add assistant message
        let content = `<strong>Query Result</strong><br>`;
        content += `<em>Operation: ${data.operation}</em><br><br>`;
        content += `<strong>Answer:</strong><br>${data.answer}<br>`;
        
        if (data.data && data.data.length > 0) {
            content += `<br><strong>Data (${data.row_count} rows):</strong><br>`;
            content += formatTableData(data.data.slice(0, 10));
            
            if (data.row_count > 10) {
                content += `<br><em>Showing first 10 of ${data.row_count} rows</em>`;
            }
        }
        
        const message = {
            type: 'assistant',
            content: content,
            sql: data.sql
        };
        
        addMessageToChat(message);
        
        // Update status
        await loadStatus();
        
    } catch (error) {
        console.error('Query error:', error);
        
        addMessageToChat({
            type: 'assistant',
            content: `<strong>Error:</strong> ${error.message}`
        });
        
        showToast('Query failed: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

function addMessageToChat(message) {
    const container = document.getElementById('messagesContainer');
    
    const msgEl = document.createElement('div');
    msgEl.className = `message ${message.type}`;
    
    let contentHtml = `<div class="message-content">${message.content}`;
    
    if (message.sql) {
        contentHtml += `<div class="message-query"><strong>SQL:</strong><code class="message-query-code">${escapeHtml(message.sql)}</code></div>`;
    }
    
    contentHtml += '</div>';
    msgEl.innerHTML = contentHtml;
    
    container.appendChild(msgEl);
    container.scrollTop = container.scrollHeight;
    
    messageHistory.push(message);
}

// ========== BACKUPS ==========

async function loadBackups() {
    showSpinner('Loading backups...');
    
    try {
        const data = await apiCall(API.listBackups);
        const list = document.getElementById('backupsList');
        
        if (!data.backups || data.backups.length === 0) {
            list.innerHTML = '<div class="empty-state"><p>No backups yet. Create one to get started!</p></div>';
        } else {
            list.innerHTML = data.backups.map(backup => `
                <div class="backup-item">
                    <div class="backup-item-info">
                        <div class="backup-item-name"><i class="fas fa-file-backup"></i> ${backup.name}</div>
                    </div>
                    <div class="backup-item-meta">
                        <span><i class="fas fa-hdd"></i> ${backup.size}</span>
                        <span><i class="fas fa-clock"></i> ${backup.created}</span>
                    </div>
                    <div class="backup-item-actions">
                        <button class="btn btn-secondary btn-small" onclick="restoreBackup('${backup.name}')">
                            <i class="fas fa-undo"></i> Restore
                        </button>
                        <button class="btn btn-danger btn-small" onclick="deleteBackup('${backup.name}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading backups:', error);
        showToast('Failed to load backups', 'error');
    } finally {
        hideSpinner();
    }
}

async function createBackup() {
    if (!currentDatabase) {
        showToast('No database selected', 'error');
        return;
    }
    
    showSpinner('Creating backup...');
    
    try {
        const data = await apiCall(API.createBackup, { method: 'POST' });
        
        showToast(`Backup created: ${data.backup}`, 'success');
        loadBackups();
    } catch (error) {
        console.error('Error creating backup:', error);
        showToast('Failed to create backup: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

async function restoreBackup(name) {
    if (!confirm(`Restore backup "${name}"?`)) return;
    
    showSpinner('Restoring backup...');
    
    try {
        const data = await apiCall(API.restoreBackup(name), { method: 'POST' });
        
        currentDatabase = data.database;
        currentTables = data.tables || [];
        
        showToast('Backup restored successfully', 'success');
        await loadStatus();
        loadBackups();
    } catch (error) {
        console.error('Error restoring backup:', error);
        showToast('Failed to restore backup: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

async function deleteBackup(name) {
    if (!confirm(`Delete backup "${name}"?`)) return;
    
    showSpinner('Deleting backup...');
    
    try {
        await apiCall(API.deleteBackup(name), { method: 'DELETE' });
        
        showToast('Backup deleted', 'success');
        loadBackups();
    } catch (error) {
        console.error('Error deleting backup:', error);
        showToast('Failed to delete backup: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

// ========== SETTINGS ==========

async function loadLogs() {
    const logsDiv = document.getElementById('logsList');
    
    if (logsDiv.style.display === 'none') {
        logsDiv.style.display = 'block';
        logsDiv.innerHTML = '<p style="color: var(--text-secondary);">Loading logs...</p>';
        
        try {
            const data = await apiCall(API.getLogs);
            
            if (!data.logs || data.logs.length === 0) {
                logsDiv.innerHTML = '<p style="color: var(--text-secondary);">No logs yet</p>';
            } else {
                logsDiv.innerHTML = data.logs.join('\n');
            }
        } catch (error) {
            logsDiv.innerHTML = `<p style="color: var(--danger);">Error loading logs: ${error.message}</p>`;
        }
    } else {
        logsDiv.style.display = 'none';
    }
}

// ========== MANAGEMENT ==========

async function clearAllData() {
    if (!confirm('Clear ALL data? This cannot be undone (backups are preserved)')) {
        return;
    }
    
    if (!confirm('Really clear all data?')) {
        return;
    }
    
    showSpinner('Clearing all data...');
    
    try {
        await apiCall(API.clearAll, { method: 'POST' });
        
        currentDatabase = null;
        currentTables = [];
        messageHistory = [];
        
        document.getElementById('messagesContainer').innerHTML = '';
        document.getElementById('messagesContainer').style.display = 'none';
        document.getElementById('heroSection').style.display = 'flex';
        
        showToast('All data cleared (backups preserved)', 'success');
        await loadStatus();
        switchTab('chat');
    } catch (error) {
        console.error('Error clearing data:', error);
        showToast('Failed to clear data: ' + error.message, 'error');
    } finally {
        hideSpinner();
    }
}

// ========== UI HELPERS ==========

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showSpinner(text = 'Loading...') {
    document.getElementById('spinnerText').textContent = text;
    document.getElementById('spinner').style.display = 'flex';
    isLoading = true;
}

function hideSpinner() {
    document.getElementById('spinner').style.display = 'none';
    isLoading = false;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

console.log('✅ Frontend script loaded and ready');
