# Backend - AI SQL Agent API

> Production-ready Flask API for Hugging Face Spaces / Docker deployment

## Structure

```
backend/
├── app/
│   ├── app.py              # Main Flask application
│   ├── uploads/            # Temporary file uploads
│   ├── databases/          # Database files
│   ├── backup/             # Backup files
│   └── logs/               # Activity logs
├── requirements.txt        # Python dependencies
├── Dockerfile              # Docker configuration
├── .dockerignore           # Docker ignore file
├── .env.example            # Example environment variables
└── README.md               # This file
```

## Deployment

### Locally

```bash
cd backend
pip install -r requirements.txt
python app/app.py
```

Access: `http://localhost:5000/api/status`

### Docker

```bash
docker build -t ai-sql-agent-backend .
docker run -p 5000:5000 ai-sql-agent-backend
```

### Hugging Face Spaces

1. Create new Space (Docker type)
2. Upload files
3. Set GROQ_API_KEY in secrets
4. Deploy!

### Production

```bash
gunicorn -w 4 -b 0.0.0.0:5000 app.app:app
```

## API Endpoints

All endpoints return JSON:

### Status
- `GET /api/status` - App status
- `GET /api/health` - Health check

### Database
- `POST /api/upload-database` - Upload DB
- `GET /api/databases` - List DBs
- `POST /api/select-database/<name>` - Switch DB
- `GET /api/download-database` - Download DB

### Tables
- `GET /api/tables` - List tables
- `GET /api/table/<name>` - Get table data

### Queries
- `POST /api/query` - Execute query

### Backups
- `POST /api/backup` - Create backup
- `GET /api/backups` - List backups
- `POST /api/restore/<name>` - Restore
- `DELETE /api/backup/<name>` - Delete

### Management
- `POST /api/clear-all` - Clear data
- `GET /api/logs` - View logs

## Environment Variables

```
FLASK_ENV=production
GROQ_API_KEY=your_key_here
PORT=5000
```

## Dependencies

- Flask 2.3.3
- Flask-CORS 4.0.0
- pandas 2.0.3
- python-dotenv 1.0.0
- gunicorn 21.2.0

## Features

✅ Database management (upload, select, download)
✅ AI-powered queries (via Groq)
✅ Table explorer
✅ Backup & restore
✅ Activity logging
✅ CORS enabled
✅ Health checks
✅ Error handling
✅ Production-ready

## Notes

- Works with parent directory's agent.py
- SQLite databases only
- Max file size: 50MB
- All operations logged
