# -*- coding: utf-8 -*-
import json, io, os
base = r"D:/2026-12-04-19-38-05/build"
tpl = open(os.path.join(base,"template.html"), encoding="utf-8").read()
css = open(os.path.join(base,"style.css"), encoding="utf-8").read()
js  = open(os.path.join(base,"app.js"), encoding="utf-8").read()
sc  = open(os.path.join(base,"scoring.js"), encoding="utf-8").read()
data = json.load(open(os.path.join(base,"questions.json"), encoding="utf-8"))

payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
out = tpl.replace("/*__CSS__*/", css).replace("/*__DATA__*/", payload).replace("/*__SCORING__*/", sc).replace("/*__APP__*/", js)

dest = r"D:/2026-12-04-19-38-05/军事理论刷题系统.html"
open(dest,"w",encoding="utf-8").write(out)
print("bytes", os.path.getsize(dest))
print("has placeholder:", "__CSS__" in out, "__DATA__" in out, "__APP__" in out)
print("script tags:", out.count("<script"), out.count("</script>"))
