# Elimu — Mfumo wa Elimu (Wanafunzi, Quiz, Matokeo)

Mfumo mdogo wa elimu unaofanya kazi kwenye kivinjari na simu (PWA — unaweza kusakinishwa kama app).

**Teknolojia:** React + Vite (frontend) · Supabase (database + login) · GitHub (code) · Vercel/Netlify (kuweka mtandaoni, bure)

## Unachopata

| Kazi | Nani anaweza |
|---|---|
| Kujisajili / kuingia / kubadili nenosiri | Wote |
| Kusimamia wanafunzi (hariri, futa, weka kwenye darasa) | Msimamizi, Mwalimu |
| Kubadili wadhifa (mwanafunzi / mwalimu / msimamizi) | Msimamizi |
| Madarasa (tengeneza, badili jina, futa) | Msimamizi, Mwalimu |
| Kutengeneza quiz na maswali, kuchapisha / kuficha | Msimamizi, Mwalimu |
| Kufanya quiz (kipima muda, alama zinahesabiwa na server) | Mwanafunzi |
| Kuona matokeo, wastani, kupakua CSV | Walimu (wote), Mwanafunzi (yake) |

**Muhimu:** Mtu wa **kwanza** kujisajili kwenye mfumo anakuwa **Msimamizi** (admin) moja kwa moja. Wengine wote wanaanza kama wanafunzi.
Majibu sahihi hayaonekani kwa wanafunzi kabisa — yanasahihishwa ndani ya Supabase.

---

## Hatua 0 — Mahitaji

1. **Node.js** (toleo 18 au zaidi) — pakua: https://nodejs.org (chukua LTS)
2. **Git** — https://git-scm.com
3. Akaunti ya **GitHub** — https://github.com
4. Akaunti ya **Supabase** — https://supabase.com (bure)
5. Kihariri cha code, mfano **VS Code**

Angalia kama vimesakinishwa (kwenye terminal):

```bash
node -v
npm -v
git --version
```

---

## Hatua 1 — Weka Supabase (database)

1. Ingia https://supabase.com → **New project**. Chagua jina, weka **Database Password** (ihifadhi), chagua region iliyo karibu, kisha **Create new project**. Subiri kama dakika 2.
2. Kwenye menyu ya kushoto bofya **SQL Editor** → **New query**.
3. Fungua faili `supabase/schema.sql` kwenye mradi huu, **nakili yote**, bandika kwenye SQL Editor, kisha bofya **Run**. Inapaswa kusema *Success*.
   Hii inatengeneza majedwali yote, usalama (RLS) na kazi za kusahihisha quiz.
4. Chukua funguo: **Project Settings** (ikoni ya gia) → **API**. Nakili:
   - **Project URL**
   - **anon public** key
5. (Hiari, kwa majaribio ya haraka) **Authentication → Providers → Email** → zima **Confirm email** ili usihitaji kuthibitisha barua pepe kila ukijisajili. Kwa matumizi halisi ya shule, iache IMEWASHWA.

> **Usitumie kamwe** `service_role` key kwenye mradi huu. Tumia `anon public` tu.

---

## Hatua 2 — Endesha kwenye kompyuta yako (localhost)

Fungua folda ya mradi kwenye terminal (kwenye VS Code: **Terminal → New Terminal**).

1. Tengeneza faili la siri la mazingira — nakili `.env.example` kuwa `.env`:

   ```bash
   # Mac / Linux / Git Bash
   cp .env.example .env
   # Windows (Command Prompt)
   copy .env.example .env
   ```

2. Fungua `.env` na ubandike funguo ulizochukua Supabase:

   ```
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

3. Sakinisha vifurushi (mara moja tu):

   ```bash
   npm install
   ```

4. Anzisha seva ya maendeleo:

   ```bash
   npm run dev
   ```

5. Fungua **http://localhost:5173** kwenye kivinjari. Bofya **Jisajili** — wewe ndiye Msimamizi wa kwanza.

Kuacha seva bonyeza `Ctrl + C`.

### Kujaribu kwenye simu yako (mtandao mmoja wa WiFi)

`npm run dev` inaonyesha pia anwani ya `Network:` (mfano `http://192.168.1.10:5173`). Ifungue kwenye simu iliyo kwenye WiFi ile ile.

---

## Hatua 3 — Kuhariri muonekano (User Interface)

Seva ya `npm run dev` husasisha ukurasa **papo hapo** kila ukihifadhi faili (Ctrl + S).

| Unataka kubadili | Faili |
|---|---|
| Rangi, fonti, ukubwa, muonekano wote | `src/styles.css` (angalia `:root` juu kwa rangi kuu) |
| Menyu na kichwa cha juu | `src/components/Layout.jsx` |
| Ukurasa wa kuingia / kujisajili | `src/pages/Login.jsx` |
| Ukurasa wa nyumbani (takwimu) | `src/pages/Dashboard.jsx` |
| Wanafunzi | `src/pages/Students.jsx` |
| Madarasa | `src/pages/Classes.jsx` |
| Orodha ya quiz / kutengeneza quiz | `src/pages/Quizzes.jsx`, `src/pages/QuizEditor.jsx` |
| Skrini ya kufanya quiz | `src/pages/TakeQuiz.jsx` |
| Matokeo | `src/pages/Results.jsx` |
| Wasifu | `src/pages/Profile.jsx` |
| Njia (routes) za kurasa | `src/App.jsx` |

Mfano: kubadili rangi kuu ya kijani, hariri mstari huu kwenye `src/styles.css`:

```css
--green: #0f5b4a;
```

Maandishi yote ya Kiswahili yako ndani ya faili za `.jsx` — tafuta neno na ulibadilishe.

---

## Hatua 4 — Pandisha kwenye GitHub

1. Ingia GitHub → bofya **+** → **New repository**. Jina mfano `elimu-app`. Chagua **Private** (au Public), **usiweke** README/.gitignore (tayari vipo). Bofya **Create repository**.
2. Kwenye terminal ndani ya folda ya mradi:

   ```bash
   git init
   git add .
   git commit -m "Elimu app - toleo la kwanza"
   git branch -M main
   git remote add origin https://github.com/JINA-LAKO/elimu-app.git
   git push -u origin main
   ```

   Badilisha `JINA-LAKO` na jina lako la GitHub. Ikiomba nenosiri, tumia **Personal Access Token** (GitHub → Settings → Developer settings → Personal access tokens) au `gh auth login`.

3. Faili `.env` **halipandi** GitHub (limewekwa kwenye `.gitignore`) — funguo zako ni salama.

### Kila ukifanya mabadiliko baadaye

```bash
git add .
git commit -m "Maelezo ya mabadiliko"
git push
```

---

## Hatua 5 — Weka mtandaoni (ili itumike na wengine)

Kwa **Vercel** (bure):

1. https://vercel.com → ingia kwa GitHub → **Add New → Project** → chagua repo `elimu-app` → **Import**.
2. Framework itatambulika kama **Vite**. Kabla ya **Deploy**, fungua **Environment Variables** na ongeza:
   - `VITE_SUPABASE_URL` = (Project URL yako)
   - `VITE_SUPABASE_ANON_KEY` = (anon key yako)
3. Bofya **Deploy**. Utapata anwani kama `https://elimu-app.vercel.app`.
4. Rudi Supabase → **Authentication → URL Configuration** → weka **Site URL** kuwa anwani hiyo ya Vercel (ili viungo vya barua pepe vifanye kazi).

Baada ya hapo kila `git push` kwenda `main` huchapisha toleo jipya moja kwa moja.

(Netlify pia inafanya kazi: Build command `npm run build`, Publish directory `dist`. Ongeza faili `public/_redirects` lenye mstari `/*  /index.html  200`.)

---

## Hatua 6 — Ikoni na kuisakinisha kama app ya simu

Mfumo tayari ni **PWA**. Ukiufungua kwenye Chrome (Android) au Safari (iPhone) ukiwa mtandaoni (Vercel), chagua **Add to Home screen / Sakinisha app**.

### Kuweka ikoni yako mwenyewe baadaye

Badilisha faili hizi kwenye folda `public/icons/` (majina yabaki yale yale):

| Faili | Ukubwa |
|---|---|
| `icon-192.png` | 192 × 192 px |
| `icon-512.png` | 512 × 512 px |
| `icon-maskable-512.png` | 512 × 512 px — weka nembo katikati, acha nafasi ya pembeni (~20%) kwa sababu Android hukata pembe |
| `icon.svg` | Ikoni ya kivinjari na kichwa cha app |

Kutengeneza ikoni zote kutoka picha moja: https://realfavicongenerator.net au https://maskable.app/editor

Jina la app likibadilishwa: hariri `public/manifest.webmanifest` (`name`, `short_name`, `theme_color`) na `index.html` (`<title>`).

Ukihitaji app halisi ya Play Store baadaye, mradi huu unaweza kufungwa kwa **Capacitor** (`npm i @capacitor/core @capacitor/cli`) au kutumia **PWABuilder** (https://pwabuilder.com) kwa kuweka anwani ya Vercel.

---

## Muundo wa mradi

```
elimu-app/
├─ supabase/schema.sql      <- database + usalama (endesha Supabase)
├─ public/                  <- ikoni, manifest, service worker
├─ src/
│  ├─ main.jsx, App.jsx     <- kuanzia + njia za kurasa
│  ├─ auth.jsx              <- login/wasifu wa mtumiaji
│  ├─ supabaseClient.js     <- muunganiko wa Supabase
│  ├─ styles.css            <- mtindo wote
│  ├─ components/Layout.jsx
│  └─ pages/                <- kurasa zote
├─ .env.example             <- kiolezo cha funguo
├─ package.json
└─ vercel.json
```

## Matatizo ya kawaida

| Tatizo | Suluhisho |
|---|---|
| Skrini inasema "Supabase haijawekwa" | Hakikisha `.env` ipo kwenye folda kuu, majina ya vigeu yanaanza na `VITE_`, kisha zima na uwashe `npm run dev` |
| "Barua pepe au nenosiri si sahihi" mara baada ya kujisajili | Uthibitisho wa barua pepe umewashwa — thibitisha kupitia barua pepe, au uzime (Hatua 1, #5) |
| Hakuna wanafunzi wanaonekana kwa mwalimu | Mtumiaji huyo lazima awe amejisajili; angalia kichujio cha "Wanafunzi/Walimu/Wote" |
| Mwanafunzi haoni quiz | Quiz lazima iwe **Imechapishwa**, na kama imewekwa darasa, mwanafunzi awekwe kwenye darasa hilo (ukurasa wa Wanafunzi) |
| `permission denied` / `row-level security` | `schema.sql` haikuendeshwa vizuri — iendeshe tena yote |
| Nimefanya mtu awe mwalimu/msimamizi vipi? | Ingia kama Msimamizi → Wanafunzi → chagua "Wote" → bofya mtu → badili **Wadhifa** |
| Naona toleo la zamani baada ya `git push` kwenye simu | PWA huhifadhi cache; funga app kabisa na uifungue tena, au ondoa na usakinishe upya |

## Mawazo ya kuongeza baadaye

Mahudhurio, kazi za nyumbani (assignments), kupakia notisi/PDF (Supabase Storage), ujumbe kwa wazazi, maswali ya aina nyingi (jaza nafasi, insha), ripoti za PDF.
