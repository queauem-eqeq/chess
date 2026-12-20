"""Ajoute ?v=<version> à tous les fichiers chargés par le site (JS, CSS),
pour que chaque mise à jour s'affiche immédiatement, sans attendre le cache du navigateur.
Usage : python3 outils/version.py   (à lancer avant chaque publication)"""
import pathlib, re, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
V = time.strftime("%Y%m%d%H%M%S")

# imports relatifs : from "./x.js"  import("./views/x.js")  new URL("../x.js", import.meta.url)
JS_REF = re.compile(r'''(["'])(\.{1,2}/[^"'?]+\.js)(\?v=\d+)?\1''')
for f in ROOT.joinpath("js").rglob("*.js"):
    s = f.read_text(encoding="utf-8")
    n = JS_REF.sub(lambda m: f'{m[1]}{m[2]}?v={V}{m[1]}', s)
    if n != s: f.write_text(n, encoding="utf-8")

idx = ROOT / "index.html"
s = idx.read_text(encoding="utf-8")
s = re.sub(r'(href|src)="(css/app\.css|js/app\.js)(\?v=\d+)?"', lambda m: f'{m[1]}="{m[2]}?v={V}"', s)
idx.write_text(s, encoding="utf-8")
print("version", V)
