<div align="center">
  <img src="static/images/shortify-logo.webp" alt="Shortify logo" width="240">
  <h1>Shortify</h1>
  <p><strong>Long links. Short stories.</strong></p>
  <p>A lightweight Flask app for creating short links, protecting them with passwords, setting an expiration, and sharing them with QR codes.</p>
  <p>
    <img alt="Python" src="https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white">
    <img alt="Flask" src="https://img.shields.io/badge/Flask-3.x-000000?logo=flask&logoColor=white">
    <img alt="SQLite" src="https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite&logoColor=white">
    <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?logo=javascript&logoColor=111111">
  </p>
</div>

## Overview

Shortify turns a long HTTP or HTTPS address into a compact link. Each link can optionally require a password or expire after a preset duration or a custom date and time. The result screen provides a QR preview and PNG download, plus copy, native share, WhatsApp, and Telegram actions.

The application is intentionally small: it has no login, accounts, URL history, analytics, click tracking, or admin dashboard. Link records are stored in a local SQLite database.

## Screenshots and preview

The official pixel-style logo appears above. The homepage and link generator are served by Flask from `templates/index.html`; generated-link details appear in that page after a successful API response. Separate UI screenshots are not included yet.

## Features

- **Short URLs:** Generate a random seven-character code for a validated HTTP or HTTPS destination.
- **Optional password protection:** Passwords are hashed with Werkzeug before storage. Protected links show a password form and redirect only after verification.
- **Link expiration:** Choose 5, 10, or 30 minutes; 1 or 24 hours; never; or a custom date and time. Expired links show a dedicated page and return HTTP 410.
- **QR codes:** Generate a QR code for the canonical short URL, preview it in the result card, and download it as a PNG.
- **Sharing:** Copy the short URL, use the Web Share API where supported, or open a prefilled WhatsApp or Telegram share link.
- **Theme and responsive layout:** Light and dark themes with a saved browser preference, responsive navigation, and a mobile-friendly layout.

## Technology

| Area | Technology |
| --- | --- |
| Backend | Python, Flask, Werkzeug password hashing |
| Storage | SQLite (`shortify.sqlite3`) |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| QR image | `qrcode` with its Pillow extra; Pillow renders PNGs |
| Production WSGI server | Gunicorn on Render/Linux |

There is no JSON-based URL storage. Python's standard library provides the other backend utilities.

## Project structure

```text
Shortify/
├── app.py
├── requirements.txt
├── README.md
├── .gitignore
├── templates/
│   ├── index.html
│   ├── password.html
│   ├── expired.html
│   └── 404.html
├── static/
│   ├── css/style.css
│   ├── js/script.js
│   ├── images/shortify-logo.webp
│   └── shortify-logo.png
└── qr_codes/                 # empty placeholder; QR PNGs are generated on request
```

The SQLite database and application logs are created locally and excluded from Git. The `static/qr_codes/` directory is also empty; QR images are produced dynamically by the Flask route.

## Requirements

- Python 3.9 or newer
- pip
- A modern browser

Gunicorn is included for the Linux production server. On Windows, run the Flask development server with `python app.py`.

## Install and run locally

```bash
git clone https://github.com/Aditi-gavhane5/Shortify.git
cd Shortify
python -m pip install -r requirements.txt
python app.py
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000). Flask listens on `0.0.0.0:5000` by default so another device on the same Wi-Fi can connect if the firewall permits it. The app selects a local private IPv4 address for generated links when `BASE_URL` is not set. To pin the base URL for local-network testing, configure `BASE_URL` before starting the app, for example in PowerShell:

```powershell
$env:BASE_URL = "http://192.168.0.189:5000"
python app.py
```

Use your laptop's current Wi-Fi IPv4 address in place of that example. Set `HOST=127.0.0.1` and `BASE_URL=http://127.0.0.1:5000` for laptop-only testing. Stop the server with Ctrl+C.

## Using Shortify

1. Paste a complete `http://` or `https://` address into the long URL field.
2. Optionally set a password, choose an expiration, and leave QR generation enabled if you want a code.
3. Select **Shorten URL**. The result card shows the generated link and QR preview when enabled.
4. Copy, share, scan, or download the QR PNG. If the link is protected, share its password separately.

## Render deployment

The repository root contains both `app.py` and `requirements.txt`, so leave Render's **Root Directory** blank. Create a Python web service with:

| Render setting | Value |
| --- | --- |
| Root Directory | *(blank; repository root)* |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `gunicorn app:app --bind 0.0.0.0:$PORT` |

`app:app` means the `app.py` module and its Flask instance named `app`. Render provides the `PORT` variable; the development server defaults to port `5000` locally. Shortify uses Render's `RENDER_EXTERNAL_URL` automatically for generated links and QR codes. An explicitly configured `BASE_URL` takes precedence.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Host interface used by `python app.py` |
| `PORT` | `5000` | Port used by the local Flask development server; Render's Gunicorn command binds to Render's `PORT` |
| `BASE_URL` | Render URL, or detected private IPv4 locally | Public origin embedded into short links and QR codes |
| `RENDER_EXTERNAL_URL` | Set by Render | Automatic public base URL when `BASE_URL` is unset |

`BASE_URL` must be an origin such as `https://shortify.example.com`, without a path, query, or fragment. Never use a private Wi-Fi or loopback URL for public sharing.

## Limitations

- SQLite lives on the service filesystem. Render's default filesystem is ephemeral, so stored links can be lost when an instance is replaced or restarted. Use persistent storage or a managed database before relying on a public deployment.
- The app has no account or link-management interface; anyone with a short link can use it, subject to its password and expiration settings.
- There is no click analytics, rate limiting, custom alias, or automated database cleanup.
- The Flask development server is for local development; use Gunicorn on Render.

## Possible next steps

- Move production link storage to a managed persistent database.
- Add rate limiting and abuse controls for public use.
- Add automated checks and deployment health monitoring.
- Capture and add a small set of genuine UI screenshots.

## Author

Created by **Aditi Gavhane** as a portfolio project.

---

<div align="center"><sub>Built with care · Long links. Short stories.</sub></div>
