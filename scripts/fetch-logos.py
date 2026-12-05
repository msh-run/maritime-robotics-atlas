"""Download each organization's favicon into public/logos/<id>.png (64x64) and list them in src/data/logos.json.
Order: the site's own apple-touch-icon or <link rel=icon>, then /favicon.ico, then Google's favicon cache."""
import io, json, os, re, sys
from urllib.parse import urljoin, urlparse
import requests
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "logos")
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/131 Safari/537.36"}
os.makedirs(OUT, exist_ok=True)

def get(u, **kw):
    try:
        r = requests.get(u, headers=UA, timeout=12, allow_redirects=True, **kw)
        return r if r.ok else None
    except Exception:
        return None

def to_png(data):
    try:
        if data[:5].lower().startswith(b"<?xml") or b"<svg" in data[:400].lower():
            import cairosvg
            data = cairosvg.svg2png(bytestring=data, output_width=128, output_height=128)
        im = Image.open(io.BytesIO(data))
        if getattr(im, "n_frames", 1) > 1 and im.format == "ICO":
            im = max((im.ico.getimage(s) for s in im.ico.sizes()), key=lambda x: x.size[0])
        im = im.convert("RGBA")
        if im.size[0] < 16:
            return None
        bb = im.getbbox()
        if not bb:
            return None
        return im
    except Exception:
        return None

# Hand-picked sources where the site's own icon is missing, blocked or not the organization's mark.
OVERRIDES = {
    "navy": ["https://www.secnav.navy.mil/siteFiles/NewPublic/images/favicon.ico"],
    "mib": ["https://www.secnav.navy.mil/siteFiles/NewPublic/images/favicon.ico"],
    "eb": ["https://www.gd.com/favicon.ico?favicon.3y31zlb14lp8t.ico"],
    "lmv": ["https://www.lockheedmartin.com/apple-touch-icon.png"],
    # only 16px icons exist; keep the role shape instead of a blurry mark
    "uscg": [], "siop": [],
    "hanwha_philly": ["https://hanwhaphillyshipyard.com/wp-content/uploads/2024/10/hps-site-icon-300x300.png"],
}

def trim(im):
    """Crop away transparent or near-white margins so small marks fill the circle."""
    a = im.getchannel("A")
    rgb = im.convert("RGB")
    px = rgb.load(); ap = a.load()
    w, h = im.size
    xs, ys = [], []
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if ap[x, y] > 24 and not (r > 245 and g > 245 and b > 245):
                xs.append(x); ys.append(y)
    if not xs:
        return im
    l, t, r_, b_ = min(xs), min(ys), max(xs) + 1, max(ys) + 1
    side = max(r_ - l, b_ - t)
    pad = round(side * 0.08)
    cx, cy = (l + r_) / 2, (t + b_) / 2
    half = side / 2 + pad
    box = (round(cx - half), round(cy - half), round(cx + half), round(cy + half))
    out = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0))
    out.paste(im, (-box[0], -box[1]), im)
    return out

def candidates(site, oid=None):
    if oid in OVERRIDES:
        return OVERRIDES[oid]
    r = get(site)
    out = []
    if r is not None and "html" in r.headers.get("content-type", ""):
        html = r.text[:200000]
        for m in re.finditer(r"<link\b[^>]*>", html, re.I):
            tag = m.group(0)
            rel = re.search(r'rel=["\']([^"\']+)', tag, re.I)
            href = re.search(r'href=["\']([^"\']+)', tag, re.I)
            if not rel or not href or "icon" not in rel.group(1).lower() or "mask" in rel.group(1).lower():
                continue
            size = re.search(r'sizes=["\'](\d+)', tag)
            score = (2 if "apple" in rel.group(1).lower() else 1) * 1000 + (int(size.group(1)) if size else 32)
            out.append((score, urljoin(r.url, href.group(1))))
        base = r.url
    else:
        base = site
    out.sort(reverse=True)
    urls = [u for _, u in out]
    p = urlparse(base)
    urls += [f"{p.scheme}://{p.netloc}/apple-touch-icon.png", f"{p.scheme}://{p.netloc}/favicon.ico"]
    urls.append(f"https://www.google.com/s2/favicons?domain={p.netloc}&sz=128")
    return urls

seed = json.load(open(os.path.join(ROOT, "src", "data", "seed.json")))
only = set(sys.argv[1:])
got = {}
existing = os.path.join(ROOT, "src", "data", "logos.json")
if os.path.exists(existing):
    got = json.load(open(existing))
for o in seed["orgs"]:
    if only and o["id"] not in only:
        continue
    site = o.get("website")
    if not site:
        continue
    for u in candidates(site, o["id"]):
        r = get(u)
        if r is None or len(r.content) < 100:
            continue
        im = to_png(r.content)
        if im is None:
            continue
        im = trim(im)
        im = im.resize((64, 64), Image.LANCZOS) if im.size[0] >= 32 else im.resize((64, 64), Image.NEAREST)
        canvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        canvas.paste(im, ((64 - im.size[0]) // 2, (64 - im.size[1]) // 2), im)
        canvas.save(os.path.join(OUT, f"{o['id']}.png"), optimize=True)
        got[o["id"]] = u
        print(f"{o['id']:16} {u}")
        break
    else:
        print(f"{o['id']:16} MISSING", file=sys.stderr)
json.dump(dict(sorted(got.items())), open(existing, "w"), indent=1)
