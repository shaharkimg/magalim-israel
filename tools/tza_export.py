"""Render an aerial (tza) image for Israeli cadastral parcels.

For each parcel in PARCELS ("gush/helka,gush/helka,...") it writes:
  out/tza_<gush>_<helka>.png        aerial + parcel outline
  out/tza_<gush>_<helka>_yeud.png   the same, with mavat land-use shaded over it
  out/zoning_<gush>_<helka>.json    the land-use records the parcel falls in

Sources: parcel geometry from govmap open data (PARCEL_ALL), imagery from Esri
World Imagery, land-use from the planning administration's Xplan service.
Runs on a GitHub Actions runner, which has open internet access.
"""
import io
import json
import math
import os
import re
import ssl
import time
import traceback

import requests
from requests.adapters import HTTPAdapter
from urllib3.poolmanager import PoolManager
from PIL import Image, ImageDraw
from pyproj import Transformer

OUT = "out"
os.makedirs(OUT, exist_ok=True)
PARCELS = os.environ.get("PARCELS", "2547/10,8561/13")
MIGRASH = os.environ.get("MIGRASH", "")
LOTS = os.environ.get("LOTS", "")  # "plan_number:num,num"
POINT_ITM = os.environ.get("POINT_ITM", "")
PAD = float(os.environ.get("PAD_M", "260"))
SIZE = 1500
XPLAN = ("https://ags.iplan.gov.il/arcgisiplan/rest/services/"
         "PlanningPublic/Xplan/MapServer")
YEUD_LAYER = 4
APPROVED = 3010  # station code for an approved (statutory) plan

diag = []


def log(*a):
    s = " ".join(str(x) for x in a)
    print(s[:3000], flush=True)
    diag.append(s)


class LegacyTLS(HTTPAdapter):
    """ags.iplan.gov.il still negotiates legacy TLS."""

    def init_poolmanager(self, connections, maxsize, block=False, **kw):
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        ctx.minimum_version = ssl.TLSVersion.TLSv1
        try:
            ctx.options |= 0x4
            ctx.set_ciphers("DEFAULT@SECLEVEL=1")
        except Exception:  # noqa: BLE001
            pass
        self.poolmanager = PoolManager(num_pools=connections, maxsize=maxsize,
                                       block=block, ssl_context=ctx, **kw)


S = requests.Session()
S.mount("https://", LegacyTLS())
S.headers.update({"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                                "AppleWebKit/537.36 (KHTML, like Gecko) "
                                "Chrome/124.0.0.0 Safari/537.36",
                  "Accept": "*/*"})

to_wgs = Transformer.from_crs("EPSG:2039", "EPSG:4326", always_xy=True)
to_itm = Transformer.from_crs("EPSG:4326", "EPSG:2039", always_xy=True)


def get(url, params=None, quiet=False):
    try:
        r = S.get(url, params=params, timeout=90)
        if not quiet:
            log("GET", r.status_code, len(r.content), r.url[:190])
        return r
    except Exception as e:  # noqa: BLE001
        log("ERR", type(e).__name__, str(e)[:180], url[:160])
        return None


def _log_block_parcels(gush, limit=400):
    """When an exact parcel misses, list the block's parcels with their areas.

    Lets a wrong helka in the CRM be spotted by matching the known plot size.
    """
    f = ("<Filter><PropertyIsEqualTo><PropertyName>blocknumber</PropertyName>"
         f"<Literal>{gush}</Literal></PropertyIsEqualTo></Filter>")
    r = get("https://open.govmap.gov.il/geoserver/opendata/wfs",
            {"service": "WFS", "version": "2.0.0", "request": "GetFeature",
             "typeNames": "opendata:parcel_all",
             "outputFormat": "application/json", "srsName": "EPSG:2039",
             "count": str(limit), "filter": f}, quiet=True)
    if r is None or r.status_code != 200:
        log(f"   block {gush}: lookup failed, cannot list parcels")
        return
    try:
        feats = r.json().get("features") or []
    except Exception:  # noqa: BLE001
        log(f"   block {gush}: unreadable response")
        return
    if not feats:
        log(f"   block {gush} returned no parcels at all - "
            "the block number itself is probably wrong")
        return
    rows = []
    for ft in feats:
        p = ft.get("properties", {})
        rows.append((p.get("parcelnumber"), p.get("legal_area")))
    rows.sort(key=lambda t: (t[0] is None, t[0]))
    log(f"   block {gush} has {len(rows)} parcels; number/legal_area:")
    log("   " + ", ".join(f"{n}:{a}" for n, a in rows[:limit]))


def parcel_rings(gush, helka):
    # GovMap lowercased the layer name (opendata:PARCEL_ALL now 404s) and its
    # WAF blocks CQL_FILTER with an HTML error page. The OGC `filter` param on
    # blocknumber/parcelnumber still works. See out/parcel_layers.txt probe.
    ogc_filter = ("<Filter><And>"
                  f"<PropertyIsEqualTo><PropertyName>blocknumber</PropertyName>"
                  f"<Literal>{gush}</Literal></PropertyIsEqualTo>"
                  f"<PropertyIsEqualTo><PropertyName>parcelnumber</PropertyName>"
                  f"<Literal>{helka}</Literal></PropertyIsEqualTo>"
                  "</And></Filter>")
    r = get("https://open.govmap.gov.il/geoserver/opendata/wfs",
            {"service": "WFS", "version": "2.0.0", "request": "GetFeature",
             "typeNames": "opendata:parcel_all",
             "outputFormat": "application/json", "srsName": "EPSG:2039",
             "count": "5", "filter": ogc_filter})
    if r is None or r.status_code != 200:
        return None
    try:
        feats = r.json().get("features") or []
    except Exception:  # noqa: BLE001
        return None
    if not feats:
        log("no parcel found for", gush, helka)
        _log_block_parcels(gush)
        return None
    props = feats[0].get("properties", {})
    log("   parcel attributes:", json.dumps(props, ensure_ascii=False)[:600])
    geom = feats[0]["geometry"]
    coords = geom["coordinates"]
    rings = ([r0 for poly in coords for r0 in poly]
             if geom["type"] == "MultiPolygon" else coords)
    return [[(float(p[0]), float(p[1])) for p in ring] for ring in rings]


def blank(img):
    """True when the tile server returned its grey 'no data' filler."""
    import numpy as np

    a = np.asarray(img.convert("RGB").resize((200, 200))).astype(int)
    spread = a.max(axis=2) - a.min(axis=2)
    grey = (spread < 12) & (a[..., 0] > 180) & (a[..., 0] < 225)
    return grey.mean() > 0.5


def aerial(lon0, lat0, lon1, lat1, span_m):
    """Fetch imagery, backing off to coarser levels where none is published."""
    for target_mpp in (span_m / SIZE, 0.5, 1.0, 2.0):
        px = max(400, min(SIZE, int(span_m / max(target_mpp, 0.05))))
        for attempt in range(2):
            r = get("https://server.arcgisonline.com/ArcGIS/rest/services/"
                    "World_Imagery/MapServer/export",
                    {"bbox": f"{lon0},{lat0},{lon1},{lat1}", "bboxSR": "4326",
                     "imageSR": "3857", "size": f"{px},{px}", "format": "png24",
                     "transparent": "false", "f": "image"})
            if r is not None and r.status_code == 200 and r.content[:4] == b"\x89PNG":
                img = Image.open(io.BytesIO(r.content)).convert("RGB")
                if not blank(img):
                    log(f"   imagery at {span_m / px:.2f} m/px")
                    return img.resize((SIZE, SIZE), Image.LANCZOS)
                log(f"   no imagery published at {span_m / px:.2f} m/px")
                break
            time.sleep(3 * (attempt + 1))
    log("export failed; stitching tiles instead")
    return aerial_tiles(lon0, lat0, lon1, lat1)


def aerial_tiles(lon0, lat0, lon1, lat1):
    """Stitch World Imagery XYZ tiles and crop to the bbox."""
    def deg2xy(lon, lat, z):
        n = 2 ** z
        x = (lon + 180.0) / 360.0 * n
        la = math.radians(lat)
        y = (1 - math.log(math.tan(la) + 1 / math.cos(la)) / math.pi) / 2 * n
        return x, y

    for z in (19, 18, 17):
        x0f, y0f = deg2xy(lon0, lat1, z)   # top-left
        x1f, y1f = deg2xy(lon1, lat0, z)   # bottom-right
        tx0, ty0, tx1, ty1 = (int(x0f), int(y0f), int(x1f), int(y1f))
        if (tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 90:
            continue
        canvas = Image.new("RGB", ((tx1 - tx0 + 1) * 256,
                                   (ty1 - ty0 + 1) * 256), (20, 20, 20))
        ok = True
        for tx in range(tx0, tx1 + 1):
            for ty in range(ty0, ty1 + 1):
                rr = get("https://server.arcgisonline.com/ArcGIS/rest/services/"
                         f"World_Imagery/MapServer/tile/{z}/{ty}/{tx}",
                         quiet=True)
                if rr is None or rr.status_code != 200:
                    ok = False
                    break
                canvas.paste(Image.open(io.BytesIO(rr.content)).convert("RGB"),
                             ((tx - tx0) * 256, (ty - ty0) * 256))
            if not ok:
                break
        if not ok:
            continue
        left = int((x0f - tx0) * 256)
        top = int((y0f - ty0) * 256)
        right = int((x1f - tx0) * 256)
        bottom = int((y1f - ty0) * 256)
        log("stitched tiles at zoom", z)
        return canvas.crop((left, top, right, bottom)).resize(
            (SIZE, SIZE), Image.LANCZOS)
    return None


def yeud_overlay(minx, miny, maxx, maxy, approved_only=True):
    params = {"bbox": f"{minx},{miny},{maxx},{maxy}", "bboxSR": "2039",
              "imageSR": "2039", "size": f"{SIZE},{SIZE}", "format": "png32",
              "transparent": "true", "layers": f"show:{YEUD_LAYER}",
              "dpi": "96", "f": "image"}
    if approved_only:
        params["layerDefs"] = json.dumps({str(YEUD_LAYER): f"station={APPROVED}"})
    r = get(XPLAN + "/export", params)
    if r is not None and r.status_code == 200 and r.content[:4] == b"\x89PNG":
        return Image.open(io.BytesIO(r.content)).convert("RGBA")
    if r is not None:
        log("   yeud export body:", r.text[:300])
    return None


def yeud_breakdown(rings, tag):
    """How much of the parcel each land-use designation covers, by plan."""
    from shapely.geometry import Polygon, shape
    from shapely.ops import unary_union

    parcel = unary_union([Polygon(r0).buffer(0) for r0 in rings])
    geom = {"rings": [[[x, y] for x, y in r0] for r0 in rings],
            "spatialReference": {"wkid": 2039}}
    try:
        r = S.post(f"{XPLAN}/{YEUD_LAYER}/query", timeout=120, data={
            "geometry": json.dumps(geom), "geometryType": "esriGeometryPolygon",
            "inSR": "2039", "outSR": "2039",
            "spatialRel": "esriSpatialRelIntersects", "outFields": "*",
            "returnGeometry": "true", "f": "geojson"})
        log("POST", r.status_code, len(r.content), "yeud intersect query")
    except Exception as e:  # noqa: BLE001
        log("ERR", type(e).__name__, str(e)[:160])
        return []
    if r.status_code != 200:
        log("   body:", r.text[:300])
        return []
    try:
        feats = r.json().get("features", [])
    except Exception:  # noqa: BLE001
        log("   body:", r.text[:300])
        return []

    rows = {}
    for f in feats:
        if not f.get("geometry"):
            continue
        try:
            g = shape(f["geometry"]).buffer(0)
        except Exception:  # noqa: BLE001
            continue
        inter = g.intersection(parcel)
        if inter.is_empty or inter.area < 1:
            continue
        p = f.get("properties", {})
        key = (p.get("pl_number"), p.get("pl_name"), p.get("station_desc"),
               p.get("mavat_name"))
        rows[key] = rows.get(key, 0.0) + inter.area

    out = [{"pl_number": k[0], "pl_name": k[1], "status": k[2],
            "yeud": k[3], "m2": round(v, 1),
            "dunam": round(v / 1000, 3),
            "pct_of_parcel": round(100 * v / parcel.area, 1)}
           for k, v in sorted(rows.items(), key=lambda kv: -kv[1])]
    log("   breakdown:", json.dumps(out, ensure_ascii=False)[:2500])
    with open(os.path.join(OUT, f"breakdown_{tag}.json"), "w",
              encoding="utf-8") as fh:
        json.dump({"parcel_m2": round(parcel.area, 1), "rows": out}, fh,
                  ensure_ascii=False, indent=1)
    return out


def yeud_records(minx, miny, maxx, maxy):
    r = get(f"{XPLAN}/{YEUD_LAYER}/query",
            {"geometry": f"{minx},{miny},{maxx},{maxy}",
             "geometryType": "esriGeometryEnvelope", "inSR": "2039",
             "spatialRel": "esriSpatialRelIntersects", "outFields": "*",
             "returnGeometry": "false", "f": "json"})
    if r is None or r.status_code != 200:
        return []
    try:
        return r.json().get("features", [])
    except Exception:  # noqa: BLE001
        log("   yeud query body:", r.text[:300])
        return []



LOTS_CANDIDATES = [
    "opendata:retzefmigrashim", "opendata:RETZEFMIGRASHIM",
    "opendata:retzef_migrashim", "opendata:plan_lots",
]
WFS = "https://www.govmap.gov.il/api/data/mapi/wfs"


def wfs_typenames():
    """Every feature type the GovMap WFS publishes (logged for discovery)."""
    r = get(WFS, {"service": "WFS", "version": "2.0.0",
                  "request": "GetCapabilities"}, quiet=True)
    if r is None or r.status_code != 200:
        log("   capabilities unavailable")
        return []
    names = sorted(set(re.findall(r"<Name>([^<:]+:[^<]+)</Name>", r.text)))
    log(f"   WFS publishes {len(names)} types:", json.dumps(names[:120]))
    return names


def _lot_layers():
    found = wfs_typenames()
    hits = [n for n in found
            if re.search(r"migrash|retzef|lot|tochnit|tabaot", n, re.I)]
    log("   lot-layer candidates:", json.dumps(hits) or "none")
    return hits or [n for n in LOTS_CANDIDATES if not found] or LOTS_CANDIDATES


def _rings_from_feature(feat):
    geom = feat["geometry"]
    coords = geom["coordinates"]
    rings = ([r0 for poly in coords for r0 in poly]
             if geom["type"] == "MultiPolygon" else coords)
    return [[(float(p[0]), float(p[1])) for p in ring] for ring in rings]


def migrash_rings(num):
    """Polygon of a plan lot (migrash) by its GovMap lot id.

    Unsettled land (nbtm and much of the Negev) has no gush/helka, so the
    only statutory outline is the tabaa lot. Tries an attribute filter on
    each candidate layer, then falls back to a bbox around POINT_ITM and
    matches the lot id among whatever the layer returns there.
    """
    want = str(num)
    for layer in _lot_layers():
        for field in ("mispar_migrash", "migrash_id", "lot_id", "objectid",
                      "ms_migrash", "migrash"):
            ogc = (f"<Filter><PropertyIsEqualTo><PropertyName>{field}"
                   f"</PropertyName><Literal>{want}</Literal>"
                   "</PropertyIsEqualTo></Filter>")
            r = get(WFS, {"service": "WFS", "version": "2.0.0",
                          "request": "GetFeature", "typeNames": layer,
                          "outputFormat": "application/json",
                          "srsName": "EPSG:2039", "count": "5",
                          "filter": ogc}, quiet=True)
            if r is None or r.status_code != 200:
                continue
            try:
                feats = r.json().get("features") or []
            except Exception:  # noqa: BLE001
                continue
            if feats:
                log(f"   lot {want} found on {layer} via {field}")
                log("   lot attributes:", json.dumps(
                    feats[0].get("properties", {}), ensure_ascii=False)[:700])
                return _rings_from_feature(feats[0])
    if not POINT_ITM:
        log("   lot", want, "not found by attribute and no POINT_ITM given")
        return None
    x, y = [float(v) for v in POINT_ITM.split(",")[:2]]
    log(f"   falling back to bbox around ITM {x},{y}")
    for layer in _lot_layers():
        d = 40.0
        r = get(WFS, {"service": "WFS", "version": "2.0.0",
                      "request": "GetFeature", "typeNames": layer,
                      "outputFormat": "application/json",
                      "srsName": "EPSG:2039", "count": "60",
                      "bbox": f"{x - d},{y - d},{x + d},{y + d},EPSG:2039"},
                quiet=True)
        if r is None or r.status_code != 200:
            continue
        try:
            feats = r.json().get("features") or []
        except Exception:  # noqa: BLE001
            continue
        if not feats:
            continue
        log(f"   {layer}: {len(feats)} feature(s) near point")
        log("   sample attributes:", json.dumps(
            feats[0].get("properties", {}), ensure_ascii=False)[:700])
        from shapely.geometry import Point, shape
        pt = Point(x, y)
        for f in feats:
            pr = {str(k).lower(): v for k, v in
                  (f.get("properties") or {}).items()}
            if want in {str(v) for v in pr.values()}:
                log(f"   matched lot {want} on {layer}")
                return _rings_from_feature(f)
        for f in feats:
            try:
                if shape(f["geometry"]).buffer(0).contains(pt):
                    log(f"   no id match; using the {layer} polygon "
                        "containing the point")
                    log("   its attributes:", json.dumps(
                        f.get("properties", {}), ensure_ascii=False)[:700])
                    return _rings_from_feature(f)
            except Exception:  # noqa: BLE001
                continue
    r = get(XPLAN, {"f": "json"}, quiet=True)
    if r is not None and r.status_code == 200:
        try:
            lyrs = [(l["id"], l["name"]) for l in r.json().get("layers", [])]
            log("   Xplan MapServer layers:",
                json.dumps(lyrs, ensure_ascii=False)[:1800])
        except Exception:  # noqa: BLE001
            pass
    log("   no lot polygon found for", want)
    return None


def lot_rings_xplan(plan, nums):
    """Outline of named tabaa lots from the national Xplan service.

    Unsettled land has no cadastral parcel, but the mavat land-use layer
    carries every lot under `num`, so a nahala shows up as e.g. 58A + 58B.
    A `where` clause is refused by the WAF, so this pulls the envelope
    around POINT_ITM (proven to work) and filters client-side.
    """
    if not POINT_ITM:
        log("   lot outline needs POINT_ITM to bound the search")
        return None
    x, y = [float(v) for v in POINT_ITM.split(",")[:2]]
    d = 500.0
    want = {n.strip().upper() for n in nums if n.strip()}
    r = get(f"{XPLAN}/{YEUD_LAYER}/query",
            {"geometry": f"{x - d},{y - d},{x + d},{y + d}",
             "geometryType": "esriGeometryEnvelope", "inSR": "2039",
             "outSR": "2039", "spatialRel": "esriSpatialRelIntersects",
             "outFields": "*", "returnGeometry": "true", "f": "geojson"})
    if r is None or r.status_code != 200:
        log("   lot envelope query failed")
        return None
    try:
        feats = r.json().get("features") or []
    except Exception:  # noqa: BLE001
        log("   lot query body:", r.text[:300] if r is not None else "")
        return None
    log(f"   {len(feats)} land-use feature(s) in the envelope")
    rings, total = [], 0.0
    for f in feats:
        pr = f.get("properties") or {}
        if str(pr.get("num", "")).strip().upper() not in want:
            continue
        if plan and str(pr.get("pl_number", "")).strip() != plan.strip():
            continue
        area = pr.get("shape_area") or 0
        total += area
        log(f"   lot {pr.get('num')}: {pr.get('mavat_name')} "
            f"{area:.1f} m2 = {area / 1000:.3f} dunam  [{pr.get('pl_number')}]")
        geom = f.get("geometry") or {}
        coords = geom.get("coordinates") or []
        polys = (coords if geom.get("type") == "MultiPolygon" else [coords])
        for poly in polys:
            for ring in poly:
                rings.append([(float(p[0]), float(p[1])) for p in ring])
    if not rings:
        log("   none of", sorted(want), "found in the envelope")
        return None
    log(f"   total {total:.1f} m2 = {total / 1000:.3f} dunam")
    return rings


def resolve_point(spec):
    """POINTS entry "a,b" -> "gush/helka" for the parcel containing that point.

    Accepts ITM/EPSG:2039 "x,y" (values > 100000) or WGS84 "lat,lon".
    """
    a, b = [float(v.strip()) for v in spec.split(",")[:2]]
    if abs(a) > 100000 or abs(b) > 100000:
        x, y = a, b
    else:
        x, y = to_itm.transform(b, a)  # spec is lat,lon -> transform(lon,lat)
    log(f"=== point {spec} -> ITM {x:.2f},{y:.2f} ===")
    d = 3.0
    r = get("https://open.govmap.gov.il/geoserver/opendata/wfs",
            {"service": "WFS", "version": "2.0.0", "request": "GetFeature",
             "typeNames": "opendata:parcel_all",
             "outputFormat": "application/json", "srsName": "EPSG:2039",
             "count": "25",
             "bbox": f"{x - d},{y - d},{x + d},{y + d},EPSG:2039"})
    if r is None or r.status_code != 200:
        log("   point lookup failed")
        return None
    try:
        feats = r.json().get("features") or []
    except Exception:  # noqa: BLE001
        return None
    log(f"   {len(feats)} candidate parcel(s) near point")
    if not feats:
        log("   no parcel at point", spec)
        return None
    from shapely.geometry import Point, shape
    pt = Point(x, y)
    hit = None
    for f in feats:
        try:
            if shape(f["geometry"]).buffer(0).contains(pt):
                hit = f
                break
        except Exception:  # noqa: BLE001
            continue
    if hit is None:
        hit = feats[0]
        log("   no polygon strictly contains the point; using nearest candidate")
    pr = hit.get("properties", {})
    # GovMap now returns lowercase property names; keep the old ones as a
    # fallback in case the layer reverts.
    def _p(*names):
        for n in names:
            if pr.get(n) is not None:
                return pr.get(n)
        return None

    g = _p("gush_num", "blocknumber", "GUSH_NUM")
    h = _p("parcel", "parcelnumber", "PARCEL")
    log(f"   point resolves to gush {g} helka {h}",
        _p("blockname", "LOCALITY_N"),
        "legal_area", _p("legal_area", "LEGAL_AREA"))
    return f"{g}/{h}"


SPECS = [p.strip() for p in PARCELS.split(",") if p.strip()]
SPECS += ["M" + m.strip() for m in MIGRASH.split(",") if m.strip()]
if LOTS.strip():
    SPECS.append("L" + LOTS.strip())
for _pt in [p.strip() for p in os.environ.get("POINTS", "").split(";") if p.strip()]:
    try:
        _res = resolve_point(_pt)
    except Exception as e:  # noqa: BLE001
        log("   point error", type(e).__name__, str(e)[:160])
        _res = None
    if _res and _res not in SPECS:
        SPECS.append(_res)


for spec in SPECS:
    try:
        if spec.upper().startswith("L") and ":" in spec:
            plan, numlist = spec[1:].split(":", 1)
            nums = [n for n in numlist.split(",") if n.strip()]
            tag = "lots_" + "_".join(n.strip() for n in nums)
            label = "Lots " + ", ".join(n.strip() for n in nums)
            log(f"=== lots {nums} in plan {plan} ===")
            rings = lot_rings_xplan(plan, nums)
        elif spec.upper().startswith("M"):
            lot = spec[1:]
            tag, label = f"m{lot}", f"Migrash {lot}"
            log(f"=== migrash {lot} ===")
            rings = migrash_rings(lot)
        else:
            gush, helka = [int(x) for x in re.split(r"[/\-]", spec)]
            tag, label = f"{gush}_{helka}", f"Gush {gush} / Helka {helka}"
            log(f"=== gush {gush} helka {helka} ===")
            rings = parcel_rings(gush, helka)
        point_only = False
        if not rings and spec.upper().startswith("M") and POINT_ITM:
            px, py = [float(v) for v in POINT_ITM.split(",")[:2]]
            rings = [[(px, py)]]
            point_only = True
            log("   no outline available - rendering the area around the "
                "point instead")
        if not rings:
            continue
        signed = 0.0
        for ring in rings:
            s = 0.0
            for i in range(len(ring) - 1):
                x1, y1 = ring[i]
                x2, y2 = ring[i + 1]
                s += x1 * y2 - x2 * y1
            signed += s / 2.0
        area_m2 = 0.0 if point_only else abs(signed)
        log(f"   area: {area_m2:.1f} m2 = {area_m2 / 1000:.3f} dunam")

        xs = [p[0] for r0 in rings for p in r0]
        ys = [p[1] for r0 in rings for p in r0]
        extra = 120.0 if point_only else 0.0
        minx, maxx = min(xs) - PAD - extra, max(xs) + PAD + extra
        miny, maxy = min(ys) - PAD - extra, max(ys) + PAD + extra
        w, h = maxx - minx, maxy - miny
        if w > h:
            c = (miny + maxy) / 2
            miny, maxy = c - w / 2, c + w / 2
        else:
            c = (minx + maxx) / 2
            minx, maxx = c - h / 2, c + h / 2
        lon0, lat0 = to_wgs.transform(minx, miny)
        lon1, lat1 = to_wgs.transform(maxx, maxy)

        with open(os.path.join(OUT, f"geo_{tag}.json"), "w",
                  encoding="utf-8") as fh:
            json.dump({"id": tag, "rings": rings,
                       "bbox_itm": [minx, miny, maxx, maxy], "size_px": SIZE,
                       "area_m2": area_m2}, fh)

        base = aerial(lon0, lat0, lon1, lat1, maxx - minx)
        if base is None:
            log("NO BASE IMAGERY")
            continue

        def to_px(x, y):
            return ((x - minx) / (maxx - minx) * SIZE,
                    (1 - (y - miny) / (maxy - miny)) * SIZE)

        def stamp(img, label, fill=False):
            d = ImageDraw.Draw(img, "RGBA")
            for ring in ([] if point_only else rings):
                pts = [to_px(x, y) for x, y in ring]
                if fill:
                    d.polygon(pts, fill=(255, 215, 0, 35))
                d.line(pts + [pts[0]], fill=(255, 215, 0, 255), width=6)
            d.rectangle([20, 20, 20 + 13 * len(label), 70], fill=(0, 0, 0, 170))
            d.text((34, 36), label, fill=(255, 255, 255, 255))
            return img

        plain = stamp(base.copy(), label)
        name = os.path.join(OUT, f"tza_{tag}.png")
        plain.save(name)
        log("wrote", name, os.path.getsize(name))

        ov_all = yeud_overlay(minx, miny, maxx, maxy, approved_only=False)
        if ov_all is not None:
            ov_all.save(os.path.join(OUT, f"overlay_{tag}.png"))

        ov = ov_all
        if ov is not None:
            ov.putalpha(ov.getchannel("A").point(lambda v: int(v * 0.5)))
            comp = base.copy().convert("RGBA")
            comp.alpha_composite(ov)
            comp = stamp(comp.convert("RGB"),
                         label + " - land use (mavat)")
            name2 = os.path.join(OUT, f"tza_{tag}_yeud.png")
            comp.save(name2)
            log("wrote", name2, os.path.getsize(name2))
        else:
            log("no land-use overlay")

        try:
            if point_only:
                raise RuntimeError("no outline - skipping area breakdown")
            yeud_breakdown(rings, tag)
        except Exception:  # noqa: BLE001
            log("breakdown failed:", traceback.format_exc()[:900])

        recs = yeud_records(minx, miny, maxx, maxy)
        log("land-use records in view:", len(recs))
        if recs:
            keys = list(recs[0]["attributes"].keys())
            log("   fields:", json.dumps(keys, ensure_ascii=False))
            seen = []
            for f in recs:
                a = f["attributes"]
                row = {k: a.get(k) for k in keys
                       if any(t in k.upper() for t in
                              ("YEUD", "NAME", "PL_", "STATION", "AREA",
                               "NUMBER", "DESC"))}
                if row not in seen:
                    seen.append(row)
            log("   distinct:", json.dumps(seen[:25], ensure_ascii=False))
            with open(os.path.join(OUT, f"zoning_{tag}.json"), "w",
                      encoding="utf-8") as fh:
                json.dump([f["attributes"] for f in recs], fh,
                          ensure_ascii=False, indent=1)
    except Exception:  # noqa: BLE001
        log("FAILED", spec, traceback.format_exc()[:1200])

open(os.path.join(OUT, "diag.txt"), "w", encoding="utf-8").write("\n".join(diag))
