from datetime import datetime, timedelta, timezone
from io import BytesIO
import ipaddress
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import string
from urllib.parse import urlparse

import qrcode
from flask import Flask, abort, jsonify, redirect, render_template, request, send_file, url_for
from werkzeug.security import check_password_hash, generate_password_hash


ROOT = Path(__file__).resolve().parent
DATABASE = ROOT / "shortify.sqlite3"
ALPHABET = string.ascii_letters + string.digits
EXPIRATIONS = {
    "5m": timedelta(minutes=5),
    "10m": timedelta(minutes=10),
    "30m": timedelta(minutes=30),
    "1h": timedelta(hours=1),
    "24h": timedelta(hours=24),
}

app = Flask(__name__)

HOST = (os.environ.get("HOST") or "0.0.0.0").strip()
PORT = int(os.environ.get("PORT") or 5000)


def detect_lan_ipv4():
    """Return a non-loopback IPv4 address assigned to this laptop, if found."""
    try:
        addresses = socket.gethostbyname_ex(socket.gethostname())[2]
    except socket.gaierror:
        addresses = []

    for address in addresses:
        try:
            parsed_address = ipaddress.ip_address(address)
        except ValueError:
            continue
        if (
            parsed_address.version == 4
            and parsed_address.is_private
            and not parsed_address.is_loopback
            and not parsed_address.is_link_local
        ):
            return str(parsed_address)
    return None


BASE_URL = (
    os.environ.get("BASE_URL") or os.environ.get("RENDER_EXTERNAL_URL") or ""
).strip().rstrip("/")
if not BASE_URL:
    if HOST.lower() in ("localhost", "127.0.0.1"):
        BASE_URL = f"http://{HOST}:{PORT}"
    else:
        lan_ipv4 = detect_lan_ipv4()
        if lan_ipv4:
            BASE_URL = f"http://{lan_ipv4}:{PORT}"

if BASE_URL:
    parsed_base = urlparse(BASE_URL)
    if parsed_base.scheme not in ("http", "https") or not parsed_base.netloc:
        raise RuntimeError("BASE_URL must be a complete http:// or https:// URL.")
    if parsed_base.path not in ("", "/") or parsed_base.query or parsed_base.fragment:
        raise RuntimeError("BASE_URL must be an origin only, such as https://short.example.")


def connect_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with connect_db() as db:
        db.execute(
            """CREATE TABLE IF NOT EXISTS links (
                code TEXT PRIMARY KEY,
                destination TEXT NOT NULL,
                password_hash TEXT,
                expires_at TEXT,
                created_at TEXT NOT NULL
            )"""
        )


def valid_destination(value):
    if not value or any(character.isspace() for character in value):
        return False
    parsed = urlparse(value)
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


def read_link(code):
    with connect_db() as db:
        return db.execute("SELECT * FROM links WHERE code = ?", (code,)).fetchone()


def is_expired(link):
    if not link["expires_at"]:
        return False
    return datetime.fromisoformat(link["expires_at"]) <= datetime.now(timezone.utc)


def short_url_for(code):
    """Build one canonical URL for the API response, shares, and QR image."""
    if BASE_URL:
        return f"{BASE_URL}/{code}"
    return f"{request.host_url.rstrip('/')}{url_for('follow', code=code)}"


def make_expiration(data):
    choice = (data.get("expires") or "forever").strip()
    if choice in EXPIRATIONS:
        return datetime.now(timezone.utc) + EXPIRATIONS[choice]
    if choice == "forever":
        return None
    if choice != "custom":
        raise ValueError("Choose a valid expiration time.")

    value = (data.get("custom_expiry") or "").strip()
    try:
        expiry = datetime.fromisoformat(value)
    except ValueError as exc:
        raise ValueError("Choose a custom date and time in the future.") from exc
    if expiry.tzinfo is None:
        expiry = expiry.astimezone()
    expiry = expiry.astimezone(timezone.utc)
    if expiry <= datetime.now(timezone.utc):
        raise ValueError("Choose a custom date and time in the future.")
    return expiry


@app.get("/")
def home():
    return render_template("index.html")


@app.post("/api/shorten")
def shorten():
    data = request.get_json(silent=True) or request.form
    destination = (data.get("url") or "").strip()
    password = (data.get("password") or "").strip()
    generate_qr = str(data.get("generate_qr", "true")).lower() in ("true", "1", "yes", "on")

    if not valid_destination(destination):
        return jsonify(error="Enter a complete link beginning with http:// or https://."), 400
    if len(password) > 128:
        return jsonify(error="Passwords must be 128 characters or fewer."), 400
    try:
        expiry = make_expiration(data)
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

    for _ in range(5):
        code = "".join(secrets.choice(ALPHABET) for _ in range(7))
        try:
            with connect_db() as db:
                db.execute(
                    "INSERT INTO links (code, destination, password_hash, expires_at, created_at) "
                    "VALUES (?, ?, ?, ?, ?)",
                    (
                        code,
                        destination,
                        generate_password_hash(password) if password else None,
                        expiry.isoformat() if expiry else None,
                        datetime.now(timezone.utc).isoformat(),
                    ),
                )
            break
        except sqlite3.IntegrityError:
            continue
    else:
        return jsonify(error="A link could not be created. Please try again."), 500

    short_url = short_url_for(code)
    return jsonify(
        code=code,
        short_url=short_url,
        qr_url=url_for("qr_code", code=code) if generate_qr else None,
        has_qr=generate_qr,
        expires_at=expiry.isoformat() if expiry else None,
        has_password=bool(password),
    ), 201


@app.get("/qr/<code>.png")
def qr_code(code):
    link = read_link(code)
    if not link:
        abort(404)
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    qr.add_data(short_url_for(code))
    qr.make(fit=True)
    image = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    buffer.seek(0)
    return send_file(
        buffer,
        mimetype="image/png",
        download_name=f"shortify-{code}.png",
        as_attachment=request.args.get("download") == "1",
    )


@app.get("/<code>")
def follow(code):
    link = read_link(code)
    if not link:
        abort(404)
    if is_expired(link):
        return render_template("expired.html"), 410
    if link["password_hash"]:
        return render_template("password.html", code=code, error=None)
    return redirect(link["destination"])


@app.post("/unlock/<code>")
def unlock(code):
    link = read_link(code)
    if not link:
        abort(404)
    if is_expired(link):
        return render_template("expired.html"), 410
    if not link["password_hash"]:
        return redirect(link["destination"])
    password = request.form.get("password", "")
    if check_password_hash(link["password_hash"], password):
        return redirect(link["destination"])
    return render_template(
        "password.html", code=code, error="That password did not match. Please try again."
    ), 401


@app.errorhandler(404)
def not_found(_error):
    return render_template("404.html"), 404


initialize_database()


if __name__ == "__main__":
    print(f"Shortify URL/QR base: {BASE_URL or 'derived from the incoming request'}")
    app.run(
        host=HOST,
        port=PORT,
        debug=False,
    )
