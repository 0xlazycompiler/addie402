# PRD — Addie402

**Versi:** 2.0 · 23 Desember 2026
**Status:** Menunggu review dan persetujuan Agustia. Build ditahan sampai PRD ini disetujui.
**Konteks:** Wasit Labs — Workshop "Build a Mini Agent" (x402 di Stellar), build 22–24 Desember 2026
**Tagline:** *Addie adds it, pays for it, done.*
**Nama:** **Addie402**, dari *add to cart* — tombol yang selama ini hanya bisa ditekan manusia. Nama dikunci Agustia pada 23 Desember 2026.

---

## 1. Ringkasan produk

Addie402 memberi toko online biasa sebuah **jalur checkout khusus pelanggan AI**.

Toko online yang ada sekarang dirancang untuk manusia: ada foto produk, tombol *add to cart*, halaman checkout, dan formulir pembayaran. Agent AI yang disuruh "belikan kebutuhan kos, maksimal sekian" tidak bisa memakai jalur itu dengan aman dan terukur.

Di Addie402:

1. Agent membaca katalog toko dalam format mesin (JSON).
2. Agent meminta *quote* harga keranjang secara gratis.
3. Agent membandingkan beberapa toko dan menolak toko yang melebihi budget atau kehabisan stok.
4. Agent checkout di toko termurah yang masuk budget.
5. Checkout ditagih lewat protokol **x402** di Stellar, persis sebesar total keranjang.
6. Setelah pembayaran terverifikasi, pesanan masuk ke buku pesanan toko seperti pesanan biasa, stok berkurang, dan agent menerima struk.

Di sisi pembeli, Addie402 menyediakan **buyer agent ber-budget**: agent diberi daftar belanja dan batas budget, lalu membuktikan ia bisa memilih toko termurah, menolak yang over-budget, dan membayar sendiri tanpa manusia menekan tombol checkout.

### Inspirasi pola

Addie402 mengadaptasi pola **x402 Shopify Commerce**, proyek pemenang Solana x402 Hackathon: toko biasa diberi jalur khusus agar pelanggan AI bisa melihat katalog, membayar USDC via x402, dan pesanannya masuk ke backend toko seperti pesanan normal.

Addie402 mempertahankan pola itu — katalog, quote, checkout berbayar, dashboard pesanan — dan memindahkannya ke Stellar untuk Wasit, ditambah buyer agent ber-budget yang membandingkan antar-toko.

**Batasan klaim yang wajib jujur:** Addie402 tidak terintegrasi dengan Shopify atau toko sungguhan. Katalognya data demo, pesanannya in-memory. Kredit inspirasi ini ditulis di README dan report issue.

---

## 2. Masalah

### 2.1 Toko online tidak bisa dibelanjai agent

Antarmuka toko dirancang untuk mata dan klik manusia. Agent tidak punya jalur resmi untuk melihat produk, harga, dan stok dalam format yang bisa ia baca, apalagi menyelesaikan pembayaran.

### 2.2 Pembayaran agent butuh bukti dan batas

Pemilik toko butuh bukti pembayaran yang terverifikasi sebelum pesanan dibuat. Pemilik agent butuh jaminan agent tidak belanja melebihi budget yang ditetapkan. Tanpa mekanisme pembayaran per transaksi yang jelas, dua kebutuhan ini tidak terpenuhi.

### 2.3 Harga checkout tidak tetap

Berbeda dengan endpoint API bertarif tetap, total belanja bergantung pada isi keranjang. Sistem pembayaran harus bisa menagih **persis sebesar total keranjang** — bukan tarif flat, bukan perkiraan.

### 2.4 Penolakan tidak boleh menagih

Keranjang yang invalid — SKU tidak dikenal, stok kurang, body rusak — harus ditolak **tanpa pembayaran ter-settle**. Agent tidak boleh kehilangan uang untuk pesanan yang tidak pernah dibuat.

---

## 3. Pengguna

| Pengguna | Kebutuhan |
| --- | --- |
| **Buyer agent** (AI dengan wallet Stellar) | Melihat katalog, membandingkan harga antar-toko, checkout dalam batas budget, menerima struk |
| **Pemilik toko** | Membuka katalognya untuk pelanggan AI, menerima pembayaran terverifikasi, melihat pesanan masuk di dashboard |
| **Pemilik agent / manusia** | Menetapkan daftar belanja dan budget; yakin agent tidak akan melebihi budget |
| **Juri / peserta Wasit** | Melihat demo mini agent x402 yang utuh: agent membandingkan, menolak yang melanggar aturan, membayar, dan buktinya on-chain |

---

## 4. Tujuan dan bukan tujuan

### 4.1 Tujuan MVP Wasit

- Agent bisa membaca katalog 3 toko demo dan meminta quote secara gratis.
- Checkout berbayar x402 dengan **harga dinamis = total keranjang**.
- Buyer agent membandingkan toko, menolak yang over-budget/out-of-stock, dan checkout di yang termurah.
- Pesanan tercatat dan terlihat di dashboard toko; stok berkurang setelah checkout sukses.
- Keranjang invalid ditolak **tanpa ditagih** (kasus reject Wasit X402-11).
- Lolos cek Wasit: read-only X402-01–05 dan paid testnet X402-01–11.
- Submission lengkap sebelum deadline 24 Desember 2026: repo GitHub publik, link UX session, link Wasit report issue.

### 4.2 Bukan tujuan (di luar MVP)

- Integrasi Shopify / toko sungguhan, pengiriman barang, pajak, refund.
- Persistensi database — pesanan dan stok in-memory; restart server = reset toko.
- Multi-currency / multi-scheme — hanya USDC, skema exact, Stellar testnet (mainnet hanya manual dan opsional).
- Akun pengguna, login, atau panel admin toko yang sesungguhnya.
- Harga realistis — harga demo dalam sen USD, satu keranjang dibatasi maksimal $1,00 agar run workshop aman.

---

## 5. User stories

1. Sebagai buyer agent, aku bisa mengambil daftar toko dan katalognya dalam JSON agar aku tahu produk, harga, dan stok tanpa membaca halaman web.
2. Sebagai buyer agent, aku bisa meminta quote keranjang secara gratis agar aku bisa membandingkan toko sebelum membayar apa pun.
3. Sebagai buyer agent dengan budget $0,08, aku menolak toko yang totalnya $0,09 dan memilih toko termurah yang masuk budget.
4. Sebagai buyer agent, saat checkout aku menerima challenge 402 sebesar persis total keranjangku, membayarnya, dan menerima struk berisi nomor pesanan.
5. Sebagai pemilik toko, aku melihat pesanan dari agent muncul di dashboard dengan status paid dan stok yang berkurang.
6. Sebagai pemilik agent, kalau budget terlalu kecil untuk semua toko, agent menolak checkout dan tidak ada pembayaran apa pun yang terjadi.
7. Sebagai sistem, keranjang berisi SKU tidak dikenal / melebihi stok / body rusak ditolak dengan 4xx setelah verifikasi pembayaran, dan pembayaran itu tidak pernah di-settle.

---

## 6. Alur utama (demo)

Daftar belanja default: notebook, pen, instant noodles, bottled water. Budget default: **$0,08**.

| Toko | Total keranjang default | Keputusan agent |
| --- | ---: | --- |
| Campus Corner | $0,08 | Masuk budget |
| **Dorm Depot** | **$0,07** | **Dipilih — termurah** |
| Study Supply Co. | $0,09 | Ditolak — over budget |

Alur demo 60–90 detik:

1. Tunjukkan dashboard: 3 toko, katalog, stok, nol pesanan.
2. Jalankan buyer agent: ia mencetak perbandingan harga tiga toko dan menandai Study Supply Co. over budget.
3. Agent checkout di Dorm Depot: menerima challenge 402 sebesar $0,07, membayar USDC testnet via x402.
4. Struk muncul: nomor pesanan + transaksi settlement.
5. Refresh dashboard: pesanan paid tercatat, stok berkurang.
6. (Opsional) Jalankan agent dengan budget $0,06: semua toko over budget, agent menolak checkout, tidak ada pembayaran.

---

## 7. Kebutuhan fungsional

### 7.1 Katalog demo

- 3 toko kampus dengan produk tumpang tindih dan harga berbeda, agar perbandingan agent bermakna:
  - **Campus Corner**, **Dorm Depot**, **Study Supply Co.**
  - Produk: notebook, pen, sticky notes, instant noodles, bottled water, charger cable, highlighter, snack bar.
- Harga dalam sen USD (integer), stok per produk per toko.
- Batas keras: total satu keranjang maksimal **$1,00**.

### 7.2 Endpoint gratis

| Route | Fungsi |
| --- | --- |
| `GET /` | Dashboard HTML: toko, katalog + stok live, pesanan |
| `GET /health` | `{ ok: true, network }` — Wasit menunggu ini sebelum run |
| `GET /stores` | Daftar 3 toko |
| `GET /stores/:storeId/catalog` | Produk, harga, stok satu toko |
| `POST /quote` | Harga keranjang: line items, `totalCents`, `totalUsd`, ketersediaan. Invalid → 400 |
| `GET /orders`, `GET /orders/:orderId` | Buku pesanan (in-memory) |

### 7.3 Endpoint berbayar — checkout

| Route | Fungsi |
| --- | --- |
| `POST /checkout` | Bayar total keranjang via x402 (exact scheme, USDC Stellar) untuk membuat pesanan |

Body keranjang:

```json
{
  "storeId": "dorm-depot",
  "items": [
    { "sku": "notebook", "qty": 1 },
    { "sku": "pen", "qty": 1 }
  ],
  "agentId": "addie402-buyer",
  "idempotencyKey": "optional-retry-key"
}
```

Aturan checkout:

- **Harga dinamis:** challenge 402 ditagih persis sebesar total keranjang (mis. keranjang $0,07 → 700000 atomic USDC).
- **Sukses:** pesanan dibuat (`orderId`, toko, item, total, status `paid`, network, timestamp), stok berkurang, struk dikembalikan.
- **Penolakan tidak ditagih:** toko/SKU tidak dikenal, keranjang kosong, qty melebihi stok, body bukan JSON / terlalu besar (>16 KB) / content-type salah → tetap menerima challenge 402 yang valid (harga fallback $0,01 karena total asli tidak bisa dihitung), lalu handler menjawab 4xx **setelah** verifikasi pembayaran sehingga pembayaran tidak pernah di-settle. Ini kasus `reject` di `wasit.config.json` untuk cek X402-11.
- **Idempotency:** `idempotencyKey` sama + keranjang sama → pesanan asli dikembalikan, stok tidak berkurang dua kali. Key sama + keranjang beda → 409. Caveat jujur: retry yang membawa pembayaran baru tetap di-settle middleware x402 (semua respons <400 di-settle) walau tidak ada pesanan kedua; dokumentasikan, jangan sembunyikan.

### 7.4 Buyer agent

- CLI `npm run agent`, parameter daftar belanja dan budget (default: daftar demo, budget $0,08).
- Quote semua toko, cetak perbandingan harga, tandai over-budget/out-of-stock.
- Pilih toko termurah yang masuk budget; kalau tidak ada, **tolak checkout, tidak membayar apa pun** (exit code non-zero).
- Tanpa `STELLAR_PRIVATE_KEY`: berhenti di challenge 402 dan cetak yang akan dibayar (amount, payTo, network) — dry run aman.
- Dengan secret key testnet di environment: tanda tangan dan bayar via x402 client, cetak struk + transaksi settlement.
- Secret hanya dibaca dari environment, tidak pernah dicetak, dan dihapus dari environment proses setelah signer dibuat.

### 7.5 Dashboard toko

- Satu halaman HTML tanpa aset eksternal: daftar toko, katalog dengan stok live, daftar pesanan.
- Cukup untuk demo: sebelum checkout nol pesanan, sesudah checkout pesanan paid muncul dan stok turun.

---

## 8. Kebutuhan non-fungsional

- **Keamanan key:** server tidak memegang Stellar secret key (facilitator yang settle dan membayar fee jaringan). Secret payer hanya di shell lokal / secret CI, tidak pernah masuk repo, chat, atau layar rekaman. Key testnet harus key khusus tes: secret Stellar yang sama mengontrol alamat yang sama di mainnet.
- **Batas uang:** harga demo sen, cap keranjang $1,00, `maxRunUsd` Wasit tetap 1. Run mainnet hanya manual dan opsional.
- **Kejujuran klaim:** kredit pola pemenang x402 Shopify Commerce; nyatakan katalog demo, pesanan in-memory, tanpa integrasi Shopify. Jangan klaim "pertama" atau "sudah dipakai toko sungguhan".
- **Offline-testable:** seluruh jalur uang dites melawan stand-in facilitator tanpa jaringan dan tanpa tanda tangan sungguhan.
- **Runtime:** Node ≥22, Express, `@x402/express` + `@x402/core` + `@x402/stellar`, Stellar SDK. Basis: template wasit-starter (MIT).

---

## 9. Arsitektur

```text
client/agent.mjs   buyer agent ber-budget: bandingkan toko, tolak over-budget, bayar x402
server.mjs         entrypoint: settings, cek facilitator, mount router
src/routes.mjs     etalase gratis + POST /checkout berbayar (harga dinamis = total keranjang)
src/shop.mjs       katalog demo, fungsi murni quoteCart / chooseCheapestStore, order book in-memory
src/settings.mjs   network, facilitator, payTo (dari starter, tidak diubah)
test/              tes offline vs stand-in facilitator + tes safety starter
```

Detail implementasi penting: body JSON diparse **sebelum** payment middleware karena harga dinamis membaca keranjang dari body. Parsing tidak pernah menolak request di awal — body rusak diingat dan dijawab 4xx oleh handler checkout setelah verifikasi pembayaran, sehingga tidak pernah di-settle. Pola ini mempertahankan perilaku X402-11 dari starter.

Network dipilih lewat `X402_NETWORK` (`stellar:testnet` default, `stellar:pubnet` mainnet). Alamat penerima dibaca dari `wasit.config.json` (`pinned.payTo`) agar seller dan Wasit selalu sepakat. Facilitator: OpenZeppelin Built on Stellar bila `OZ_API_KEY` terpasang; di testnet tanpa key memakai facilitator publik x402.org.

---

## 10. Kepatuhan Wasit

- Basis template resmi `wasit-labs/wasit-starter`; yang diubah hanya route layanan, config endpoint, dan tes route, sesuai panduan starter.
- `wasit.config.json`: endpoint `POST /checkout`, body valid = keranjang Dorm Depot notebook + pen (**$0,03**), reject = keranjang SKU tidak dikenal.
- Cek gratis read-only: X402-01–05 harus PASS.
- Cek berbayar testnet: X402-01–11 harus PASS; satu pembayaran settle sebesar $0,03; kasus reject terbukti tidak ditagih.
- Submission: link repo GitHub publik + link UX session + link Wasit report issue (template `hackathon-report.yml`).
- CI: workflow Wasit dari starter — cek gratis di pull request; cek berbayar testnet di push `main` bila secret `WASIT_TESTNET_PAYER` terpasang; mainnet read-only/paid hanya manual.
- Hadiah workshop Rp250.000 per builder (maks. 10 builder) diklaim setelah paid mainnet run dan feedback final disetujui — mainnet run hanya bila dipilih tim Wasit, bukan inisiatif sendiri.

---

## 11. Kriteria penerimaan

MVP dianggap selesai bila semua terpenuhi:

- [ ] `npm test` lolos offline, termasuk: amount 402 dinamis sama dengan total keranjang di testnet dan pubnet; checkout valid settle tepat sekali, pesanan muncul, stok berkurang; kasus penolakan terverifikasi tanpa settle; idempotency; logika pilihan agent; tes safety starter tidak dilemahkan.
- [ ] Dry run agent: perbandingan $0,08 / $0,07 / $0,09 dengan budget $0,08 → memilih Dorm Depot, berhenti di challenge $0,07 tanpa membayar. Budget $0,06 → semua over budget, agent menolak.
- [ ] Dua akun testnet (payer + penerima) terdanai XLM testnet dan punya trustline USDC testnet; payer punya test USDC dari faucet Circle; `pinned.payTo` terisi alamat penerima asli.
- [ ] Cek Wasit read-only X402-01–05 PASS dan paid testnet X402-01–11 PASS, output disimpan untuk report issue.
- [ ] UX session terekam 60–90 detik sesuai `docs/ux-session.md`, tanpa secret terlihat di frame mana pun.
- [ ] Repo publik `addie402` ter-push (tanpa secret, tanpa `ledgers/` dan file `.txt` run ikut ter-add), report issue terbuka dengan link repo + UX session + hasil cek.

### Catatan status saat PRD v2.0 ditulis

Prototipe lokal sudah terlanjur dibangun sebelum PRD ini disetujui (tes offline 35/35 + template 5/5 lolos setelah rename Addie402). Atas instruksi Agustia, **build ditahan** — tidak ada setup wallet, cek berbayar, atau publish yang dilanjutkan sampai PRD v2.0 ini direview dan disetujui. Kriteria di atas tetap jadi patokan penerimaan, bukan klaim selesai.

---

## 12. Rencana kerja setelah PRD disetujui

| Urutan | Pekerjaan | Catatan |
| --- | --- | --- |
| 1 | Setup wallet testnet payer + penerima: Friendbot, trustline USDC, faucet test USDC, isi `payTo` | Payer sudah terdanai 10.000 XLM testnet; trustline belum mendarat; receiver belum terdanai (terverifikasi read-only 23 Des 2026) |
| 2 | Cek Wasit read-only, lalu paid testnet | Target X402-01–11 PASS |
| 3 | Rekam UX session 60–90 detik | Skrip di `docs/ux-session.md`; secret tidak boleh terlihat |
| 4 | Publish repo publik `addie402`, buka Wasit report issue | Butuh Agustia login GitHub sekali di mesin build |
| 5 | Submission sebelum deadline 24 Des 2026 | Tiga link wajib: repo, UX session, report issue |

---

## 13. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Faucet USDC testnet Circle butuh interaksi manual/captcha | Cek berbayar tertunda | Siapkan payer lebih awal; alamat publik payer sudah dibuat, tinggal klaim faucet |
| Kartu persetujuan setup wallet kedaluwarsa | Setup berhenti di tengah | Minta persetujuan ulang eksplisit sebelum retry; jangan retry diam-diam |
| GitHub di mesin build belum login | Repo/issue tidak bisa publish | Agustia login sekali; siapkan semua file agar publish tinggal push |
| Harga dinamis dianggap menyimpang dari starter bertarif tetap | Cek Wasit gagal | Dynamic price didukung `@x402/express`; kasus reject tetap challenge valid + 4xx pasca-verifikasi, dites offline |
| Secret key bocor ke repo/rekaman | Akun testnet (dan alamat mainnet yang sama) terkompromi | Key khusus tes, hanya di environment, tidak dicetak, `.gitignore` untuk `.env`, cek frame rekaman |
| Demo terlihat seperti toko sungguhan | Klaim menyesatkan | README dan PRD menyatakan katalog demo dan in-memory secara eksplisit |

---

## 14. Keputusan terbuka

1. **Persetujuan PRD v2.0 ini** — build hanya dilanjutkan setelah Agustia menyetujui, atau ada revisi dulu.
2. **UX session** — direkam Agustia sendiri mengikuti skrip, atau Phoenix menyiapkan rekaman terminal + dashboard untuk ia unggah? Link final wajib masuk submission.
3. **Mainnet run** — hanya bila tim Wasit memilih sebagai best builder dan mengirim dana; tidak dijalankan atas inisiatif sendiri.
4. **Setelah workshop** — apakah Addie402 dilanjutkan jadi integrasi katalog sungguhan (impor CSV/Shopify-like) atau berhenti sebagai portofolio? Di luar scope MVP.

---

## 15. Referensi

- Wasit Labs workshop: https://www.usewasit.dev/community/workshop-build-a-mini-agent
- Starter repo: https://github.com/wasit-labs/wasit-starter
- Template report issue: https://github.com/wasit-labs/wasit/issues/new?template=hackathon-report.yml
- Inspirasi pola: x402 Shopify Commerce, pemenang Solana x402 Hackathon (ringkasan pemenang: https://www.odaily.news/en/post/5207811)
- README proyek: `../README.md` · Skrip demo: `ux-session.md`
