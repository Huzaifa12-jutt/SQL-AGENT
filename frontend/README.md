# Frontend - AI SQL Agent

> Modern, responsive HTML/CSS/JavaScript frontend for Netlify deployment

## Structure

```
frontend/
├── public/
│   ├── index.html          # Main HTML file
│   ├── css/
│   │   └── style.css       # Complete styling (dark theme, responsive)
│   └── js/
│       ├── config.js       # API configuration (auto-detects environment)
│       └── script.js       # Main application logic
├── package.json            # NPM metadata
├── netlify.toml            # Netlify deployment config
├── .env.example            # Example environment variables
└── README.md               # This file
```

## Deployment

### Locally

```bash
cd frontend

# Option 1: Python
python -m http.server 8000

# Option 2: Node.js
npx http-server public -p 8000 -o

# Option 3: npm
npm start
```

Access: `http://localhost:8000`

### Netlify

#### Method 1: Automatic (GitHub Integration)

1. Fork/push to GitHub
2. Create Netlify site from GitHub
3. Set build settings:
   - Base directory: `frontend`
   - Build command: `echo 'Static site'`
   - Publish directory: `public`
4. Add environment variable in Netlify:
   - Key: `REACT_APP_API_URL`
   - Value: `https://your-backend-url.com` (from Hugging Face/Docker)
5. Deploy!

#### Method 2: Manual (Netlify CLI)

```bash
npm install -g netlify-cli
netlify login
netlify deploy --prod --dir=public
```

#### Method 3: Drag & Drop

1. Zip `public/` folder
2. Visit [Netlify Drop](https://app.netlify.com/drop)
3. Drag and drop the zip file
4. Site deployed instantly!

## Environment Variables

```
REACT_APP_API_URL=https://your-backend-url.com
```

The frontend automatically detects:
- **Local development**: Uses `http://localhost:5000`
- **Production**: Uses `REACT_APP_API_URL` environment variable
- **Fallback**: Uses same origin if variable not set

## Features

✅ Modern dark theme with glassmorphism
✅ Real-time chat interface
✅ Database upload & management
✅ Table explorer
✅ Query backup & restore
✅ Activity logging
✅ Responsive design (mobile-friendly)
✅ Keyboard shortcuts (Ctrl+K to focus chat)
✅ Drag & drop file upload
✅ Toast notifications
✅ Loading spinners
✅ Zero dependencies (vanilla JS)

## API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/status` | App status |
| GET | `/api/health` | Health check |
| POST | `/api/upload-database` | Upload DB |
| GET | `/api/databases` | List DBs |
| POST | `/api/select-database/<name>` | Switch DB |
| GET | `/api/download-database` | Download DB |
| GET | `/api/tables` | List tables |
| GET | `/api/table/<name>` | Get table data |
| POST | `/api/query` | Execute query |
| POST | `/api/backup` | Create backup |
| GET | `/api/backups` | List backups |
| POST | `/api/restore/<name>` | Restore backup |
| DELETE | `/api/backup/<name>` | Delete backup |
| POST | `/api/clear-all` | Clear data |
| GET | `/api/logs` | View logs |

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Android)

## Performance

- **Size**: ~60 KB (HTML + CSS + JS)
- **Load time**: < 1 second
- **No dependencies**: Pure vanilla JavaScript
- **Optimized**: Minifiable CSS/JS

## Security

- Content Security Policy headers
- XSS protection
- CORS handling
- No sensitive data in code
- Environment variables for secrets

## Notes

- Frontend is completely static (can be served from CDN)
- API URL is configurable per environment
- Auto-detects local vs production API
- Works offline for basic UI
- All API calls are async and error-handled

## Deployment Checklist

- [ ] Update `REACT_APP_API_URL` in environment
- [ ] Test locally first
- [ ] Deploy backend (get URL)
- [ ] Update frontend env var with backend URL
- [ ] Deploy frontend
- [ ] Test end-to-end functionality
- [ ] Check browser console for errors
- [ ] Verify CORS is working

## Troubleshooting

**"Cannot connect to backend"**
- Check backend is running/deployed
- Verify `REACT_APP_API_URL` is set correctly
- Check browser console for CORS errors
- Ensure backend has CORS enabled

**"Upload not working"**
- Check file size (max 50MB)
- Check file type (.db, .sqlite, .sqlite3)
- Check backend permissions
- Look for error in console

**"Styling looks weird"**
- Clear browser cache
- Check CSS file was served
- Verify no CSS errors in console
- Try different browser
