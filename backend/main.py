import math, sqlite3, secrets, time, os
from datetime import date, timedelta
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from typing import Literal
from .rag import FAQ, chat

app = FastAPI(title="Skyppy Demo")
db = os.getenv("DB_PATH", "demo.db")


def connect():
    return sqlite3.connect(db, timeout=5)


with connect() as c:
    c.execute(
        "CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY,created REAL,price INTEGER,tier TEXT,eta TEXT,cancelled INTEGER DEFAULT 0)"
    )
    c.execute(
        "CREATE TABLE IF NOT EXISTS tickets (id TEXT PRIMARY KEY,created REAL,topic TEXT)"
    )
limits = {}


@app.middleware("http")
async def guard(req: Request, call_next):
    if req.method == "POST":
        size = req.headers.get("content-length", "")
        if not size.isdigit() or int(size) > 8192:
            return JSONResponse({}, 413)
        key = (req.client.host, int(time.time() / 60))
        if len(limits) > 2000:
            limits.clear()
        limits[key] = limits.get(key, 0) + 1
        if limits[key] > 90:
            return JSONResponse({}, 429)
    r = await call_next(req)
    r.headers.update(
        {
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "X-Content-Type-Options": "nosniff",
        }
    )
    return r


@app.get("/api/health")
def health():
    return {"ok": True, "mode": "local extractive", "faqs": len(FAQ)}


@app.get("/api/faqs")
def faqs():
    return FAQ


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=400, pattern=r"\S")
    previous: int | None = None


@app.post("/api/chat")
def ask(q: Question):
    return chat(q.question, q.previous)


class Parcel(BaseModel):
    weight: float = Field(gt=0, le=10)
    length: float = Field(gt=0, le=60)
    width: float = Field(gt=0, le=40)
    height: float = Field(gt=0, le=40)
    pickup: date

    @field_validator("pickup")
    @classmethod
    def valid(cls, v):
        if v < date.today():
            raise ValueError("Select today or later")
        return v


def arrival(start, n):
    while n:
        start += timedelta(days=1)
        if start.weekday() < 5:
            n -= 1
    return start.strftime("%d %b")


@app.post("/api/quotes")
def quotes(p: Parcel):
    extra = 30 * (math.ceil(p.weight) - 1)
    return {
        k: dict(
            base=b,
            extra=extra,
            total=b + extra,
            eta=arrival(p.pickup, a) + " – " + arrival(p.pickup, z),
        )
        for k, b, a, z in [("Standard", 99, 3, 5), ("Express", 169, 1, 2)]
    }


class Contact(BaseModel):
    name: str = Field(min_length=2, max_length=60, pattern=r"\S")
    phone: str = Field(pattern=r"^[6-9][0-9]{9}$")
    address: str = Field(min_length=6, max_length=180, pattern=r"\S")
    pin: str = Field(pattern=r"^[1-9][0-9]{5}$")


class Booking(Parcel):
    sender: Contact
    receiver: Contact
    slot: Literal["10 am – 1 pm", "2 pm – 5 pm"]
    category: Literal["Clothing", "Books", "Documents", "Household"]
    kind: Literal["Box", "Envelope"]
    fragile: bool
    tier: Literal["Standard", "Express"]
    payment: Literal["UPI", "Card"]


@app.post("/api/bookings")
def book(b: Booking):
    ref = secrets.token_hex(16)
    price = quotes(b)[b.tier]
    with connect() as c:
        c.execute(
            "INSERT INTO orders VALUES(?,?,?,?,?,0)",
            (ref, time.time(), price["total"], b.tier, price["eta"]),
        )
    return lookup(ref)


stages = [
    "Booking confirmed",
    "Pickup scheduled",
    "Parcel picked up",
    "In transit",
    "Out for delivery",
    "Delivered",
]


@app.get("/api/bookings/{ref}")
@app.get("/api/tracking/{ref}")
def lookup(ref: str):
    with connect() as c:
        r = c.execute("SELECT * FROM orders WHERE id=?", (ref,)).fetchone()
    if not r:
        raise HTTPException(
            404, "Tracking ID not found. Demo records reset on redeploy."
        )
    step = min(5, int((time.time() - r[1]) // 30))
    return dict(
        id=ref,
        total=r[2],
        tier=r[3],
        eta=r[4],
        step=step,
        stages=stages,
        last=r[1] + step * 30,
        next=r[1] + (step + 1) * 30 if step < 5 else None,
        cancelled=bool(r[5]),
    )


@app.post("/api/bookings/{ref}/cancel")
def cancel(ref: str):
    with connect() as c:
        if not c.execute(
            "UPDATE orders SET cancelled=1 WHERE id=? AND created>? AND cancelled=0",
            (ref, time.time() - 60),
        ).rowcount:
            raise HTTPException(409, "Cannot cancel this booking")
    return lookup(ref)


class Ticket(BaseModel):
    topic: Literal["Refund", "Tracking", "Other"]


@app.post("/api/support")
def support(t: Ticket):
    ref = secrets.token_hex(6)
    with connect() as c:
        c.execute("INSERT INTO tickets VALUES(?,?,?)", (ref, time.time(), t.topic))
    return {"id": ref}


dist = Path(__file__).resolve().parents[1] / "frontend/dist"
app.mount("/assets", StaticFiles(directory=dist / "assets", check_dir=False))


@app.get("/{path:path}")
def spa(path: str):
    if path.startswith("api/"):
        raise HTTPException(404)
    return FileResponse(dist / "index.html")
