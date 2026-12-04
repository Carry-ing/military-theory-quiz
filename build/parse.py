# -*- coding: utf-8 -*-
import re, json, html as H

SRC = r"D:/2026-12-04-19-38-05/军事理论复习归纳.html"
lines = open(SRC, encoding="utf-8").read().split("\n")

def strip_tags(s):
    s = re.sub(r"<[^>]+>", "", s)
    return H.unescape(s).strip()

def bold_parts(s):
    return [strip_tags(x) for x in re.findall(r"<strong>(.*?)</strong>", s)]

section = None
chapter = ""
choice, judge, material, discuss = [], [], [], []
cur_c = None
cur_m = None
cur_d = None
mat_mode = None      # "material" | "ask" | "points"
cur_ask = None

for raw in lines:
    line = raw.strip()
    if not line:
        continue
    if line.startswith("<h2>"):
        t = strip_tags(line)
        if "单选题" in t: section = "choice"
        elif "判断题" in t: section = "judge"
        elif "材料题" in t: section = "material"
        elif "论述题" in t: section = "discuss"
        else: section = "other"
        continue
    if line.startswith("<h3>"):
        t = strip_tags(line)
        if section == "choice" or section == "judge":
            chapter = re.sub(r"（\d+\s*题）", "", t).strip()
        elif section == "material":
            m = re.match(r"材料题\s*(\d+)　(.*)", t)
            cur_m = {"id": "M" + m.group(1), "title": m.group(2).strip(),
                     "chapter": "材料题", "material": [], "asks": []}
            material.append(cur_m); mat_mode = "material"; cur_ask = None
        elif section == "discuss":
            m = re.match(r"论述\s*(\d+)　(.*)", t)
            cur_d = {"id": "D" + m.group(1), "title": m.group(2).strip(),
                     "chapter": "论述题", "framework": "", "points": [], "bolds": []}
            discuss.append(cur_d)
        continue

    if section == "choice":
        m = re.match(r'<p class="q">(\d+)．(.*?)</p>', line)
        if m:
            cur_c = {"id": "C" + m.group(1), "no": int(m.group(1)),
                     "chapter": chapter, "stem": strip_tags(m.group(2)),
                     "options": [], "answer": "", "explain": ""}
            choice.append(cur_c); continue
        m = re.match(r'<p class="opt">(.*?)</p>', line)
        if m and cur_c is not None:
            inner = m.group(1)
            am = re.search(r'<span class="ans">【([A-D√×])】</span>', inner)
            if am: cur_c["answer"] = am.group(1)
            body = inner.split('<span')[0]
            marks = list(re.finditer(r'([A-D])．', body))
            for i, mk in enumerate(marks):
                s = mk.end(); e = marks[i+1].start() if i+1 < len(marks) else len(body)
                txt = body[s:e].strip("　 \u3000")
                if txt:
                    cur_c["options"].append({"k": mk.group(1), "t": strip_tags(txt)})
        continue

    if section == "judge":
        m = re.match(r'<p class="q">(\d+)．(.*?)<span class="tf">【(√|×)】</span></p>', line)
        if m:
            judge.append({"id": "J" + m.group(1), "no": int(m.group(1)),
                          "chapter": chapter, "stem": strip_tags(m.group(2)),
                          "answer": m.group(3) == "√", "explain": ""})
            continue
        m = re.match(r'<p class="ana">(.*?)</p>', line)
        if m and judge and judge[-1]["explain"] == "":
            judge[-1]["explain"] = strip_tags(m.group(1)).replace("解析：", "")
        continue

    if section == "material" and cur_m is not None:
        if '<div class="box">' in line:
            mat_mode = "material"; continue
        if line.startswith("</div>"):
            mat_mode = None; continue
        m = re.match(r'<p class="ask">(.*?)</p>', line)
        if m:
            cur_ask = {"q": strip_tags(m.group(1)), "points": [], "bolds": []}
            cur_m["asks"].append(cur_ask); mat_mode = "points"; continue
        m = re.match(r'<p class="lbl">(.*?)</p>', line)
        if m:
            mat_mode = "points"; continue
        m = re.match(r"<p>(.*?)</p>", line)
        if m:
            txt = m.group(1)
            plain = strip_tags(txt)
            if mat_mode == "material":
                cur_m["material"].append(plain)
            elif mat_mode == "points" and cur_ask is not None and plain:
                cur_ask["points"].append(plain)
                cur_ask["bolds"].append(bold_parts(txt))
        continue

    if section == "discuss" and cur_d is not None:
        m = re.match(r'<p class="lbl">(.*?)</p>', line)
        if m: continue
        m = re.match(r"<p>(.*?)</p>", line)
        if m:
            txt = m.group(1); plain = strip_tags(txt)
            if not plain: continue
            if re.match(r"^[①②③④⑤⑥⑦⑧⑨⑩]", plain):
                cur_d["points"].append(plain); cur_d["bolds"].append(bold_parts(txt))
            elif not cur_d["framework"]:
                cur_d["framework"] = plain
        continue

data = {"choice": choice, "judge": judge, "material": material, "discuss": discuss}
out = r"D:/2026-12-04-19-38-05/build/questions.json"
json.dump(data, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

print("单选", len(choice), "判断", len(judge), "材料", len(material), "论述", len(discuss))
print("单选缺答案/缺选项:", [c["id"] for c in choice if not c["answer"] or len(c["options"]) != 4])
print("判断缺解析:", sum(1 for j in judge if not j["explain"]))
print("材料问数:", [len(m["asks"]) for m in material], "每问点数:", [[len(a["points"]) for a in m["asks"]] for m in material])
print("论述点数:", [len(d["points"]) for d in discuss])
print("论述缺框架:", [d["id"] for d in discuss if not d["framework"]])
print("样例单选:", json.dumps(choice[0], ensure_ascii=False))
print("样例判断:", json.dumps(judge[0], ensure_ascii=False))
print("样例材料:", json.dumps(material[0]["asks"][0]["points"][:1], ensure_ascii=False))
print("样例论述:", json.dumps(discuss[0]["points"][:1], ensure_ascii=False))
