# English Year 4 vocabulary bank (spelling + meaning), BM prompts.
import json, random, sys
random.seed(44)
THEMES = {
 "Free time": [("hobby","hobi"),("football","bola sepak"),("swimming","berenang"),("reading","membaca"),("drawing","melukis"),("cycling","berbasikal"),("music","muzik"),("guitar","gitar"),("puzzle","teka-teki"),("kite","layang-layang"),("weekend","hujung minggu"),("park","taman"),("dance","menari"),("sing","menyanyi"),("picnic","berkelah"),("game","permainan")],
 "Animals": [("tiger","harimau"),("elephant","gajah"),("monkey","monyet"),("turtle","penyu"),("crocodile","buaya"),("snake","ular"),("rabbit","arnab"),("parrot","burung kakak tua"),("butterfly","rama-rama"),("whale","ikan paus"),("frog","katak"),("spider","labah-labah"),("lion","singa"),("owl","burung hantu"),("horse","kuda"),("goat","kambing")],
 "Food": [("rice","nasi"),("bread","roti"),("egg","telur"),("chicken","ayam"),("fish","ikan"),("vegetable","sayur"),("fruit","buah"),("banana","pisang"),("milk","susu"),("water","air"),("breakfast","sarapan"),("dinner","makan malam"),("sugar","gula"),("healthy","sihat"),("onion","bawang"),("noodles","mi")],
 "Places": [("school","sekolah"),("library","perpustakaan"),("market","pasar"),("bakery","kedai roti"),("mosque","masjid"),("temple","kuil"),("church","gereja"),("cinema","panggung wayang"),("museum","muzium"),("airport","lapangan terbang"),("bridge","jambatan"),("street","jalan"),("village","kampung"),("shop","kedai"),("beach","pantai"),("river","sungai")],
 "Jobs": [("teacher","guru"),("doctor","doktor"),("nurse","jururawat"),("farmer","petani"),("cook","tukang masak"),("driver","pemandu"),("pilot","juruterbang"),("firefighter","ahli bomba"),("dentist","doktor gigi"),("baker","pembuat roti"),("postman","posmen"),("fisherman","nelayan"),("sweep","menyapu"),("wash","membasuh"),("help","membantu"),("work","bekerja")],
 "Body and health": [("head","kepala"),("hand","tangan"),("foot","kaki"),("knee","lutut"),("tooth","gigi"),("stomach","perut"),("ear","telinga"),("nose","hidung"),("shoulder","bahu"),("fever","demam"),("cough","batuk"),("medicine","ubat"),("headache","sakit kepala"),("toothache","sakit gigi"),("tired","penat"),("hungry","lapar")],
 "Days and weather": [("sunny","cerah"),("rainy","hujan"),("cloudy","mendung"),("windy","berangin"),("hot","panas"),("Monday","Isnin"),("Tuesday","Selasa"),("Wednesday","Rabu"),("Thursday","Khamis"),("Friday","Jumaat"),("Saturday","Sabtu"),("Sunday","Ahad"),("morning","pagi"),("evening","petang"),("yesterday","semalam"),("tomorrow","esok")],
 "Getting around": [("bicycle","basikal"),("car","kereta"),("train","kereta api"),("ship","kapal"),("aeroplane","kapal terbang"),("motorcycle","motosikal"),("left","kiri"),("right","kanan"),("straight","lurus"),("ticket","tiket"),("road","jalan raya"),("corner","selekoh"),("near","dekat"),("far","jauh"),("walk","berjalan kaki"),("map","peta")],
}
BMT = {"Free time":"Masa lapang","Animals":"Haiwan","Food":"Makanan","Places":"Tempat","Jobs":"Pekerjaan","Body and health":"Badan dan kesihatan","Days and weather":"Hari dan cuaca","Getting around":"Pengangkutan dan arah"}
ALL = {w.lower() for t in THEMES.values() for w, _ in t} | {"kit","sake","pak","car","cat","hat","her","ant","bat","fox","dog","pen","ten","tin","sing","sin","win","hand","band","lift","nut","not","note","ship","shop","sheep","hop","heat","heed","rid","ride","bred","fist","foo","toot","nose","noses","cook","coo","ear","eat","era","are","tired","tried","hot","hit","hat","far","fur","fat","map","mop","mat","near","neat","new","right","rite","rice","race","dinner","diner","lion","loin","line","horse","house","goat","gout","rain","road","rod","rode","walk","wall","milk","mile","wash","was","work","word","worm","help","hello","head","heed","feed","fed","food","foot","fit","hind","wok","sip","let","for","care","fare","cor","han","sig","hep","mik","fot","hea","nos","het"}
V = "aeiou"
def misspell(w):
    out = set(); L = w
    for _ in range(200):
        s = list(L); r = random.random(); i = random.randrange(len(s))
        if r < .22 and len(s) > 3:                      # swap neighbours
            j = min(i + 1, len(s) - 1); s[i], s[j] = s[j], s[i]
        elif r < .44 and s[i].lower() in V:             # vowel change
            s[i] = random.choice([v for v in V if v != s[i].lower()])
        elif r < .6 and len(s) > 3:                     # drop letter
            del s[i]
        elif r < .76:                                   # double letter / undouble
            if i + 1 < len(s) and s[i] == s[i+1]: del s[i]
            else: s.insert(i, s[i])
        elif r < .88:
            m = {"c":"k","k":"c","s":"c","y":"i","i":"y","ph":"f"}
            if s[i] in m: s[i] = m[s[i]]
            else: continue
        else:
            if w.endswith("e"): s = s[:-1]
            else: s.append("e")
        c = "".join(s)
        if c != w and c.lower() not in ALL and c[0].lower() == w[0].lower() and not (c[1].lower() == c[0].lower() and w[1].lower() != w[0].lower()) and len(c) >= 3: out.add(c)
        if len(out) >= 3: break
    out = list(out)[:3]
    for extra in (w + "s", w[0] + "a" + w[1:], w + w[-1] + "e"):
        if len(out) >= 3: break
        if extra.lower() not in ALL and extra not in out: out.append(extra)
    return out
def hint(w): return w[0] + " " + " ".join("_" for _ in w[1:])
def spell(w): return "-".join(w.upper())
Q = []
for theme, words in THEMES.items():
    meanings = [m for _, m in words]
    for w, m in words:
        base = {"subject": "Bahasa Inggeris", "year": 4, "topic": BMT[theme], "standard": "Kosa kata"}
        wrong = misspell(w)
        expl = f"{w} = {m}\nEjaan: {spell(w)} ({len(w)} huruf)"
        opts = [w] + wrong; random.shuffle(opts)
        Q.append({**base, "id": f"en4-s-{len(Q)+1:03d}", "input": "text",
                  "question": f"Eja dalam bahasa Inggeris: {m}", "question_mcq": f"Pilih ejaan yang betul: {m}", "hint": hint(w),
                  "answer": w, "choices": opts, "explanation": expl})
        d = random.sample([x for x in meanings if x != m], 3); o2 = [m] + d; random.shuffle(o2)
        Q.append({**base, "id": f"en4-m-{len(Q)+1:03d}", "input": "choice",
                  "question": f"Apakah maksud \"{w}\"?", "answer": m, "choices": o2, "explanation": expl})
json.dump(Q, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(Q), "items")
