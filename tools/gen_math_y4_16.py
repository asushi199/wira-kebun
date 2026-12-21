# Generates question bank for Matematik Tahun 4, SK 1.6 Operasi asas dalam lingkungan 100 000
import json, random, sys
random.seed(2026)
TOPIC = "1.6 Operasi asas dalam lingkungan 100 000"
def f(n):  # 23456 -> "23 456"
    s = str(n); out = ""
    while len(s) > 3: out = " " + s[-3:] + out; s = s[:-3]
    return s + out
def col(nums, op, res):
    w = max(len(f(x)) for x in nums + [res]) + 2
    lines = []
    for i, x in enumerate(nums):
        p = (op if i == len(nums) - 1 else " ")
        lines.append(p + f(x).rjust(w - 1))
    lines.append("-" * w); lines.append(" " + f(res).rjust(w - 1))
    return "\n".join(lines)
def nocarry_add(nums):
    s = [str(x)[::-1] for x in nums]; L = max(map(len, s)); d = []
    for i in range(L): d.append(sum(int(x[i]) if i < len(x) else 0 for x in s) % 10)
    return int("".join(map(str, d[::-1])))
def noborrow_sub(a, b):
    sa, sb = str(a)[::-1], str(b)[::-1]; d = []
    for i in range(len(sa)): d.append(abs(int(sa[i]) - (int(sb[i]) if i < len(sb) else 0)))
    return int("".join(map(str, d[::-1])))
def choices(ans, extra=()):
    pool = [e for e in extra if e != ans and e > 0]
    for dlt in (10, 100, 1000, 1, 10000):
        for sg in (1, -1):
            c = ans + sg * dlt
            if c > 0 and c <= 100000: pool.append(c)
    random.shuffle(pool)
    # prefer "smart" distractors first
    picked = []
    for e in list(extra) + pool:
        if e != ans and e > 0 and e not in picked: picked.append(e)
        if len(picked) == 3: break
    opts = [ans] + picked; random.shuffle(opts)
    return [f(o) for o in opts]
Q = []
def add(std, q, ans, expl, extra=()):
    Q.append({"id": f"m4-{std}-{len(Q)+1:03d}", "subject": "Matematik", "year": 4, "topic": TOPIC,
              "standard": std, "question": q, "answer": f(ans), "choices": choices(ans, extra),
              "explanation": expl})
# 1.6.1 tambah hingga empat nombor
for i in range(60):
    k = [2, 2, 3, 3, 4][i % 5]
    while True:
        nums = [random.randint(100 if j else 1000, 45000 if k == 2 else 30000) for j in range(k)]
        nums[0] = random.randint(10000, 60000)
        s = sum(nums)
        if s <= 100000 and nocarry_add(nums) != s: break
    add("1.6.1", " + ".join(f(x) for x in nums) + " = ?", s,
        "Susun ikut nilai tempat, tambah dari sa.\nIngat mengumpul semula.\n" + col(nums, "+", s), [nocarry_add(nums)])
# 1.6.2 tolak dua nombor
for i in range(60):
    while True:
        a = random.randint(20000, 99999); b = random.randint(1000, a - 1000)
        if noborrow_sub(a, b) != a - b: break
    add("1.6.2", f"{f(a)} − {f(b)} = ?", a - b,
        "Tolak dari sa. Jika tidak cukup, kumpul semula dari nilai tempat di sebelah kiri.\n" + col([a, b], "−", a - b), [noborrow_sub(a, b)])
# 1.6.3 tolak dua nombor berturut dari satu nombor
for i in range(60):
    a = random.choice([random.randint(50000, 99999), random.randrange(50000, 100001, 1000)])
    b = random.randint(5000, a // 2); c = random.randint(500, a - b - 500)
    r1 = a - b; r = r1 - c
    add("1.6.3", f"{f(a)} − {f(b)} − {f(c)} = ?", r,
        f"Langkah 1: {f(a)} − {f(b)} = {f(r1)}\nLangkah 2: {f(r1)} − {f(c)} = {f(r)}", [a - b + c, a - c])
# 1.6.4 darab
for i in range(60):
    t = i % 4
    if t == 0:   # 4-5 digit x 1 digit
        m = random.randint(2, 9); a = random.randint(1000, 100000 // m)
        e = col([a, m], "×", a * m); note = "Darab setiap digit dengan " + str(m) + ", ingat mengumpul semula.\n"
    elif t == 1: # x 2 digit
        m = random.randint(11, 99); a = random.randint(100, 100000 // m)
        e = f"{f(a)} × {m} = ({f(a)} × {m//10*10}) + ({f(a)} × {m%10})\n= {f(a*(m//10*10))} + {f(a*(m%10))}\n= {f(a*m)}"; note = "Pecahkan pendarab ikut nilai tempat.\n"
    elif t == 2: # x 100
        m = 100; a = random.randint(10, 1000)
        e = f"{f(a)} × 100 = {f(a*100)}"; note = "Darab 100: tambah dua sifar di hujung nombor.\n"
    else:        # x 1000
        m = 1000; a = random.randint(2, 100)
        e = f"{f(a)} × 1 000 = {f(a*1000)}"; note = "Darab 1 000: tambah tiga sifar di hujung nombor.\n"
    ans = a * m
    add("1.6.4", f"{f(a)} × {f(m)} = ?", ans, note + e, [a * (m // 10) + a * (m % 10) if 10 < m < 100 else (a * m // 10 if m >= 100 else a * (m + 1)), ans * 10 if ans * 10 <= 100000 else ans - a])
# 1.6.5 bahagi (tanpa baki dalam versi ini)
for i in range(60):
    t = i % 4
    if t == 0: d = random.randint(2, 9)
    elif t == 1: d = random.randint(11, 99)
    elif t == 2: d = 100
    else: d = 1000
    hi = 100000 // d
    q = random.randint(max(2, 1000 // d + 1) if d < 100 else 2, hi if d >= 100 else min(hi, 9999))
    n = q * d
    if d == 100: note = "Bahagi 100: buang dua sifar di hujung nombor.\n"
    elif d == 1000: note = "Bahagi 1 000: buang tiga sifar di hujung nombor.\n"
    else: note = "Bahagi dari nilai tempat terbesar.\n"
    add("1.6.5", f"{f(n)} ÷ {f(d)} = ?", q, note + f"Semak dengan darab: {f(q)} × {f(d)} = {f(n)}", [q * 10, q + 1, q - 1 if q > 1 else q + 10])
json.dump(Q, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(Q))
