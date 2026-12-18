# Shortify

A small, independent Flask URL shortener with expiring links, optional password protection, QR downloads, and share links. It has no accounts, URL history page, analytics, or click tracking.

## Run locally

From this folder in PowerShell:

```powershell
python -m pip install -r requirements.txt
python app.py
```

If an older Shortify server is already running, stop it with Ctrl+C in its terminal first. Keep the new terminal open. Flask listens on all network interfaces at port `5000` and prints its selected URL/QR base at startup. Shortify discovers a private IPv4 address for the laptop and uses it as the default `BASE_URL`, so links and QR codes work from a phone on the same Wi-Fi. Find the current address with `ipconfig` under the active Wi-Fi adapter; the address can change when the laptop reconnects to Wi-Fi.

For this laptop, the supplied Wi-Fi address is `192.168.0.189`. To pin Shortify to it for this session, run:

```powershell
$env:HOST = "0.0.0.0"
$env:BASE_URL = "http://192.168.0.189:5000"
python app.py
```

If the laptop's Wi-Fi address changes, run `ipconfig` and update `BASE_URL`; the automatic startup detection uses the current private IPv4 if `BASE_URL` is unset.

Both devices must be on the same Wi-Fi. If Windows Firewall prompts, allow Python on **Private networks**. To change it later, open **Windows Security → Firewall & network protection → Allow an app through firewall**, select **Change settings**, and enable the Python entry for **Private** networks. Avoid enabling it for Public networks.

For laptop-only testing, stop Flask with Ctrl+C and set both `HOST` and `BASE_URL` to loopback before restarting:

```powershell
$env:HOST = "127.0.0.1"
$env:BASE_URL = "http://127.0.0.1:5000"
python app.py
```

To return to Wi-Fi testing in that PowerShell window, stop Flask and run `$env:HOST = "0.0.0.0"` and `$env:BASE_URL = ""` before `python app.py`; Shortify will detect the laptop's current IPv4 again.

For public sharing, set `BASE_URL` to the deployed HTTPS origin before starting Flask. A localhost or private Wi-Fi URL is not reachable outside that computer or network.

SQLite stores only the link records needed to resolve short codes. QR PNGs are rendered when requested and are not stored. The database file is created as `shortify.sqlite3` on first run. The QR option can be turned off per link; when enabled, its image encodes the same absolute short URL shown in the result card.
