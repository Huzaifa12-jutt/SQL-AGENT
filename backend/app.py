"""
AI SQL Agent - Backend Flask API
Run this file to start the server on http://192.168.1.6:5000

Usage:
    python app.py
"""

import os
import sys
import sqlite3
import shutil
import json
from datetime import datetime
from pathlib import Path
from werkzeug.utils import secure_filename
import pandas as pd
from flask import Flask, render_template, request, jsonify, send_file
from flask_cors import CORS
import io

# Import from local backend files
from agent import ask_ai
from config import MODEL_NAME

# ==================== FLASK APP SETUP ====================

app = Flask(__name__)
CORS(app, origins="*")

# Configuration
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
DATABASE_FOLDER = os.path.join(BASE_DIR, 'databases')
BACKUP_FOLDER = os.path.join(BASE_DIR, 'backup')
LOG_FOLDER = os.path.join(BASE_DIR, 'logs')

ALLOWED_EXTENSIONS = {'db', 'sqlite', 'sqlite3'}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB

# Create folders if they don't exist
for folder in [UPLOAD_FOLDER, DATABASE_FOLDER, BACKUP_FOLDER, LOG_FOLDER]:
    os.makedirs(folder, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_FILE_SIZE

# Global state
current_db = None
query_count = 0
message_count = 0

# ==================== HELPER FUNCTIONS ====================

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_db_tables(db_path):
    """Get list of tables from database"""
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        conn.close()
        return tables
    except Exception as e:
        return []

def get_table_info(db_path, table_name):
    """Get table info (row count, columns)"""
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
        row_count = cursor.fetchone()[0]
        
        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = [row[1] for row in cursor.fetchall()]
        
        conn.close()
        return {
            'name': table_name,
            'rows': row_count,
            'columns': columns,
            'column_count': len(columns)
        }
    except Exception as e:
        return None

def get_table_data(db_path, table_name, limit=100):
    """Get table data"""
    try:
        conn = sqlite3.connect(db_path)
        df = pd.read_sql_query(f"SELECT * FROM {table_name} LIMIT {limit}", conn)
        conn.close()
        return df.to_dict('records')
    except Exception as e:
        return []

def log_action(action, details):
    """Log actions to file"""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    log_file = os.path.join(LOG_FOLDER, 'activity.log')
    with open(log_file, 'a') as f:
        f.write(f"[{timestamp}] {action}: {details}\n")

# ==================== ROUTES: STATUS & INFO ====================

@app.route('/api/status', methods=['GET'])
def get_status():
    """Get app status"""
    global current_db
    
    status = {
        'model': MODEL_NAME,
        'database': 'Not Connected' if not current_db else os.path.basename(current_db),
        'tables': 0,
        'queries': query_count,
        'messages': message_count,
        'timestamp': datetime.now().isoformat(),
        'version': '1.0.0'
    }
    
    if current_db and os.path.exists(current_db):
        tables = get_db_tables(current_db)
        status['tables'] = len(tables)
    
    return jsonify(status)

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'timestamp': datetime.now().isoformat()})

# ==================== ROUTES: DATABASE ====================

@app.route('/api/upload-database', methods=['POST'])
def upload_database():
    """Upload database"""
    global current_db
    
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file type. Only .db, .sqlite, .sqlite3 allowed'}), 400
        
        filename = secure_filename(file.filename)
        if not filename:
            filename = 'database.db'
        
        filepath = os.path.join(DATABASE_FOLDER, filename)
        file.save(filepath)
        
        try:
            conn = sqlite3.connect(filepath)
            conn.execute('SELECT 1')
            conn.close()
        except:
            os.remove(filepath)
            return jsonify({'error': 'Invalid SQLite database file'}), 400
        
        current_db = filepath
        tables = get_db_tables(filepath)
        
        log_action('DATABASE_UPLOAD', f"Uploaded {filename}")
        
        return jsonify({
            'success': True,
            'message': f'Database uploaded: {filename}',
            'database': filename,
            'tables': tables,
            'table_count': len(tables)
        })
    
    except Exception as e:
        log_action('ERROR', f"Upload failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/databases', methods=['GET'])
def list_databases():
    """List databases"""
    try:
        if not os.path.exists(DATABASE_FOLDER):
            return jsonify({'databases': [], 'current': None})
        
        files = os.listdir(DATABASE_FOLDER)
        databases = []
        
        for file in files:
            filepath = os.path.join(DATABASE_FOLDER, file)
            if os.path.isfile(filepath):
                size = os.path.getsize(filepath)
                mtime = datetime.fromtimestamp(os.path.getmtime(filepath))
                databases.append({
                    'name': file,
                    'size': f"{size/1024:.2f} KB",
                    'modified': mtime.strftime("%Y-%m-%d %H:%M:%S")
                })
        
        return jsonify({
            'databases': databases,
            'current': os.path.basename(current_db) if current_db else None
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/select-database/<filename>', methods=['POST'])
def select_database(filename):
    """Select database"""
    global current_db
    
    try:
        filepath = os.path.join(DATABASE_FOLDER, secure_filename(filename))
        
        if not os.path.exists(filepath):
            return jsonify({'error': 'Database not found'}), 404
        
        conn = sqlite3.connect(filepath)
        conn.execute('SELECT 1')
        conn.close()
        
        current_db = filepath
        tables = get_db_tables(filepath)
        
        log_action('DATABASE_SELECT', filename)
        
        return jsonify({
            'success': True,
            'database': filename,
            'tables': tables,
            'table_count': len(tables)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download-database', methods=['GET'])
def download_database():
    """Download database"""
    global current_db
    
    try:
        if not current_db or not os.path.exists(current_db):
            return jsonify({'error': 'No database selected'}), 400
        
        log_action('DATABASE_DOWNLOAD', os.path.basename(current_db))
        
        return send_file(
            current_db,
            as_attachment=True,
            download_name=os.path.basename(current_db),
            mimetype='application/octet-stream'
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ==================== ROUTES: TABLES ====================

@app.route('/api/tables', methods=['GET'])
def get_tables():
    """Get all tables"""
    global current_db
    
    try:
        if not current_db or not os.path.exists(current_db):
            return jsonify({'error': 'No database selected'}), 400
        
        tables = get_db_tables(current_db)
        table_info = []
        
        for table in tables:
            info = get_table_info(current_db, table)
            if info:
                table_info.append(info)
        
        return jsonify({'tables': table_info, 'total': len(table_info)})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/table/<table_name>', methods=['GET'])
def get_table(table_name):
    """Get table data"""
    global current_db
    
    try:
        if not current_db or not os.path.exists(current_db):
            return jsonify({'error': 'No database selected'}), 400
        
        table_name = secure_filename(table_name)
        info = get_table_info(current_db, table_name)
        data = get_table_data(current_db, table_name)
        
        return jsonify({
            'table': table_name,
            'info': info,
            'data': data,
            'row_count': len(data)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ==================== ROUTES: QUERIES ====================

@app.route('/api/query', methods=['POST'])
def process_query():
    """Process query with AI"""
    global current_db, query_count, message_count
    
    try:
        data = request.get_json()
        question = data.get('question', '').strip()
        
        if not question:
            return jsonify({'error': 'Question cannot be empty'}), 400
        
        if not current_db or not os.path.exists(current_db):
            return jsonify({'error': 'No database selected'}), 400
        
        answer, sql, result_df = ask_ai(question)
        
        query_count += 1
        message_count += 1
        
        result_data = None
        if isinstance(result_df, pd.DataFrame) and not result_df.empty:
            result_data = result_df.to_dict('records')
        
        sql_upper = sql.upper().strip()
        if sql_upper.startswith("SELECT"):
            operation = "SELECT"
        elif sql_upper.startswith("INSERT"):
            operation = "INSERT"
        elif sql_upper.startswith("UPDATE"):
            operation = "UPDATE"
        elif sql_upper.startswith("DELETE"):
            operation = "DELETE"
        else:
            operation = "UNKNOWN"
        
        log_action('QUERY_EXECUTED', f"Question: {question[:50]}... | Operation: {operation}")
        
        return jsonify({
            'success': True,
            'answer': answer,
            'sql': sql,
            'data': result_data,
            'operation': operation,
            'row_count': len(result_data) if result_data else 0,
            'database': os.path.basename(current_db),
            'timestamp': datetime.now().isoformat()
        })
    
    except Exception as e:
        log_action('ERROR', f"Query failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== ROUTES: BACKUP ====================

@app.route('/api/backup', methods=['POST'])
def create_backup():
    """Create backup"""
    global current_db
    
    try:
        if not current_db or not os.path.exists(current_db):
            return jsonify({'error': 'No database selected'}), 400
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        original_name = os.path.splitext(os.path.basename(current_db))[0]
        backup_filename = f"{original_name}_backup_{timestamp}.db"
        backup_path = os.path.join(BACKUP_FOLDER, backup_filename)
        
        shutil.copy2(current_db, backup_path)
        
        log_action('BACKUP_CREATED', backup_filename)
        
        return jsonify({
            'success': True,
            'message': f'Backup created: {backup_filename}',
            'backup': backup_filename,
            'timestamp': timestamp
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/backups', methods=['GET'])
def list_backups():
    """List backups"""
    try:
        if not os.path.exists(BACKUP_FOLDER):
            return jsonify({'backups': [], 'total': 0})
        
        files = os.listdir(BACKUP_FOLDER)
        backups = []
        
        for file in files:
            filepath = os.path.join(BACKUP_FOLDER, file)
            if os.path.isfile(filepath):
                size = os.path.getsize(filepath)
                mtime = datetime.fromtimestamp(os.path.getmtime(filepath))
                backups.append({
                    'name': file,
                    'size': f"{size/1024:.2f} KB",
                    'created': mtime.strftime("%Y-%m-%d %H:%M:%S")
                })
        
        backups.sort(key=lambda x: x['created'], reverse=True)
        
        return jsonify({'backups': backups, 'total': len(backups)})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/restore/<backup_name>', methods=['POST'])
def restore_backup(backup_name):
    """Restore backup"""
    global current_db
    
    try:
        backup_path = os.path.join(BACKUP_FOLDER, secure_filename(backup_name))
        
        if not os.path.exists(backup_path):
            return jsonify({'error': 'Backup not found'}), 404
        
        if current_db and os.path.exists(current_db):
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            safe_backup = os.path.join(BACKUP_FOLDER, f"pre_restore_backup_{timestamp}.db")
            shutil.copy2(current_db, safe_backup)
        
        restore_path = os.path.join(DATABASE_FOLDER, os.path.basename(backup_path).replace('_backup', ''))
        shutil.copy2(backup_path, restore_path)
        current_db = restore_path
        
        tables = get_db_tables(restore_path)
        
        log_action('BACKUP_RESTORED', backup_name)
        
        return jsonify({
            'success': True,
            'message': f'Backup restored successfully',
            'database': os.path.basename(restore_path),
            'tables': tables
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/backup/<backup_name>', methods=['DELETE'])
def delete_backup(backup_name):
    """Delete backup"""
    try:
        backup_path = os.path.join(BACKUP_FOLDER, secure_filename(backup_name))
        
        if not os.path.exists(backup_path):
            return jsonify({'error': 'Backup not found'}), 404
        
        os.remove(backup_path)
        
        log_action('BACKUP_DELETED', backup_name)
        
        return jsonify({'success': True, 'message': f'Backup deleted'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ==================== ROUTES: MANAGEMENT ====================

@app.route('/api/clear-all', methods=['POST'])
def clear_all():
    """Clear all data"""
    global current_db
    
    try:
        for folder in [UPLOAD_FOLDER, DATABASE_FOLDER]:
            if os.path.exists(folder):
                for file in os.listdir(folder):
                    filepath = os.path.join(folder, file)
                    if os.path.isfile(filepath):
                        os.remove(filepath)
        
        current_db = None
        
        log_action('CLEAR_ALL', 'Cleared all data')
        
        return jsonify({
            'success': True,
            'message': 'All data cleared (backups preserved)'
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/logs', methods=['GET'])
def get_logs():
    """Get logs"""
    try:
        log_file = os.path.join(LOG_FOLDER, 'activity.log')
        
        if not os.path.exists(log_file):
            return jsonify({'logs': [], 'total': 0})
        
        with open(log_file, 'r') as f:
            logs = f.readlines()
        
        logs = logs[-100:]
        logs.reverse()
        
        return jsonify({'logs': logs, 'total': len(logs)})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ==================== ERROR HANDLERS ====================

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({'error': 'Server error'}), 500

# ==================== MAIN ====================

if __name__ == '__main__':
    print("=" * 70)
    print("🚀 AI SQL Agent - Backend API Server")
    print("=" * 70)
    print(f"Model: {MODEL_NAME}")
    print(f"Database Folder: {DATABASE_FOLDER}")
    print(f"Backup Folder: {BACKUP_FOLDER}")
    print(f"Log Folder: {LOG_FOLDER}")
    print("=" * 70)
    print("")
    print("✅ Server starting on: http://192.168.1.6:5000")
    print("")
    print("📝 Endpoints:")
    print("  - Health Check: http://192.168.1.6:5000/api/health")
    print("  - Status: http://192.168.1.6:5000/api/status")
    print("")
    print("Press Ctrl+C to stop the server")
    print("=" * 70)
    
    # Run on 0.0.0.0 so it's accessible from other IPs
    app.run(debug=True, host='0.0.0.0', port=5000)
