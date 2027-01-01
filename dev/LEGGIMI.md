# Dragon Arena: file di lavoro

Secondo gioco nel mondo di Dragon War: **3 contro 3 contro i bot, modalità «Ruba le uova»** (stile Brawl Stars), 18 cattivi delle fiabe.
Il gioco pubblicato sta nella cartella `/arena/` del sito di Dragon War (GitHub Pages, repository `mattialamarca999-source/Dragon-war`).
Su Claude c'è anche l'artifact «Dragon Arena» (cartella «Dragon Arena» nel menu a tendina): https://claude.ai/artifact/3HBD3nKGtcJBVN65cJVq8m

> **25 dicembre 2026: Arena ha un repository suo**, `mattialamarca999-source/dragon-arena` → https://mattialamarca999-source.github.io/dragon-arena/ . Il gioco pubblicato sta nella cartella principale, i sorgenti in `dev/`. I progressi (`dwa_save`) restano, perché l'indirizzo di base è lo stesso. La vecchia cartella `/Dragon-war/arena/` resta finché il sito nuovo non è attivo, poi diventa un rinvio. `build.py` scrive ancora i percorsi vecchi (`../audio`, `../fonts`): da adattare alla prossima pubblicazione.
>
> **27 dicembre 2026:** Mattia ha bocciato anche la seconda versione cartone e chiede una grafica più realistica. Prova in `dev/realistico/`: Lupo scolpito in 3D (`lupo.c`, pelo volumetrico, `./lupo stile W H file.ppm 2`) in tre stili: A film d'animazione, B realistico, C dipinto (`tavola.py`, `tav.html`). Aspetta la sua scelta prima di fare gli altri 17. Le prove cartone in `dev/toon/` restano solo come archivio.
>
> **Pubblicare:** il sito esce dal ramo `gh-pages` (acceso il 25 dicembre 2026). Dopo ogni commit su `main`: `git push origin main main:gh-pages`, poi controllare che la pubblicazione risulti `success`.
>
> **In corso (aspetta l'OK di Mattia, niente è ancora nel gioco):** grafica cartone con mosse continue (`dev/toon/toon.js`, anteprima `film.html` + `film.js`; stile scelto: contorno nero sottile (4,2), mosse approvate; disegnati tutti e 18 ma il 27 dicembre Mattia li ha trovati troppo banali, uguali e piatti: seconda versione con sfumature, luce di bordo, iridi e dettagli propri (`dev/toon/v2.py` parte da `toon_v1.js` e scrive `toon.js`; fatti Lupo, Goblin, Orco, Strega, Dracula, Drago Nero, aspettano OK; mancano 12). Pesano quasi 3 volte tanto a disegnarli dal vivo: in partita vanno preparati prima come fotogrammi); Super che sale da sola in 60 s e vita che torna a scatti ogni secondo dopo 3 s (`dev/bilanciamento/sim.js`), statistiche ritoccate in `nuovi2.json`.

## Come si mette in piedi (chat nuova)

```sh
git clone https://github.com/mattialamarca999-source/Dragon-war.git /home/claude/dw-repo
mkdir -p /home/claude/arena && cp -r /home/claude/dw-repo/dev/arena/. /home/claude/arena/
cd /home/claude/arena && python3 build.py /home/claude/dw-repo/src/game.html   # ng.js (i disegni) si prende da Dragon War
mkdir -p site && ln -sfn /home/claude/arena/out site/arena && ln -sfn /home/claude/dw-repo/audio site/audio && ln -sfn /home/claude/dw-repo/fonts site/fonts
(cd site && python3 -m http.server 8840 &)      # le prove usano http://localhost:8840/arena/
(cd out && python3 -m http.server 8850 &)       # screens.js, touch.js, kb.js usano la porta 8850
```

Le prove usano Playwright con Chrome in `/usr/bin/google-chrome` (percorso di playwright-core scritto in cima agli script in `tools/`).

## Come è fatto

- `src/sim.js`: il motore puro (gira anche in node): mappa «bosco» 19×31 specchiata, A*, bot (facile/normale/difficile), i 18 cattivi (`HE`), regole (`RULES`: uovo ogni 7 s, 10 uova + 15 s per vincere, 180 s, rinascita 3 s).
- `src/game.js`: schermate, audio, comandi (joystick, tocco rapido, tastiera), disegno della partita, schermata iniziale «il Cenacolo».
- `src/ng_pre.js` + il modulo NG preso da Dragon War = `ng.js` (i disegni dei cattivi, uguali nei due giochi).
- `build.py` scrive `out/` (= cartella `/arena/` del sito) e `art/` (versione per l'artifact di Claude, percorsi assoluti a GitHub Pages).
- Salvataggio: chiave `dwa_save` (separata da Dragon War). `arena/sw.js` ha la sua cache `dw-arena-<hash>`.

### Grafica della partita (dicembre 2026)
- Ciclo di luce: `CYCLE` in `game.js` = giorno da 0 s, ora d'oro da 40 s, notte da 85 s, passaggi di 10 s (`FADE`). `?tema=giorno|oro|notte` blocca una luce sola (per le prove).
- Tre palette in `THEMES` (luce sempre da in alto a sinistra, ombre verso il basso a destra, viola all'ora d'oro). Ogni luce ha il suo sfondo disegnato una volta (`buildBg(nome)`), le altre si preparano durante il 3-2-1.
- Passaggio di luce: `mixBg` aggiorna lo sfondo misto una striscia per fotogramma (niente doppio sfondo a ogni fotogramma).
- Notte: bordi dello schermo offuscati (`vigDraw`, solo le fasce dei bordi, intensità a 8 gradini), aloni di luce sotto i cattivi (più grande il tuo), lucciole, funghi luminosi.
- Telecamera allineata ai pixel dello sfondo.
- `__DWA.DBG` (noVig, noPool, noFly, freeze) serve solo alle prove di fluidità.

### Schermata iniziale «il Cenacolo» (palette «Tramonto»)
I cattivi a tavola come nell'Ultima Cena, il drago con gli occhiali al centro (mascotte, non personaggio), il cattivo scelto sempre al posto 5 accanto al drago. Ogni figura è un livello mosso dal CSS (scheda video), le luci vive solo nella loro zona.

### Logo dell'app
Drago al tramonto, scelto da Mattia il 24 dicembre 2026. `tools/logo.py` scrive i due SVG (icona normale e «maskable» con margine per i telefoni che la tagliano a cerchio), poi si esportano in PNG a 192 e 512 in `src/`. Se l'icona cambia, alzare `?v=2` in manifest, `index.html`, `sw.js` e `build.py`.

## Prove (prima di ogni pubblicazione)

- Bilanciamento: `node tools/backtest.js 6000` (tutti i cattivi fra ~47% e ~53%, lati ~50/50, 0 bot bloccati). Serve solo se cambia `sim.js`.
- Fluidità partita: `node tools/perfciclo.js 4 10,35,60,80,120` (processore 4 volte più lento; con `NOVSYNC=1` misura il costo vero, con `NOFREEZE=1` la partita gira). A velocità normale: `node tools/perfciclo.js 1`.
- Fluidità menu: `WAIT=3000 node tools/homefps.js 4`.
- Schermo intero e centratura su misure diverse: `node tools/schermo.js`.
- **Centro su telefoni col foro della fotocamera** (sempre, prima di pubblicare): `node tools/centro.js`, 42 controlli su 7 schermi, devono fallirne 0.
- Menu quando lo schermo cambia misura (barra di Chrome, schermo intero, rotazione): `node tools/blocco.js 6` (il blocco più lungo dopo il tocco deve restare sotto ~0,3 s) e `node tools/casi.js`.
- Comandi e schermate: `node tools/screens.js`, `node tools/touch.js`, `node tools/kb.js`.
- Salvataggi: `node tools/arenasave.js` (Arena) e, se si tocca Dragon War, `tools/savetest.js` di Dragon War.
- Foto: `node tools/temashot.js ciclo@10,ciclo@60,ciclo@120` (stessa scena in ogni luce), `node tools/matchshot.js`, `node tools/shot.js`.

Misure del 23 dicembre 2026 (telefono in orizzontale 844×390):
- velocità normale: 60 fps in tutte le luci, 0% di fotogrammi lenti;
- processore 4× più lento, partita che gira: fotogramma mediano 33 ms in giorno, passaggi e notte, come la versione di prima nella stessa prova; nel passaggio alla notte un po' più fotogrammi lenti (~38%).

## Regole del progetto (di Mattia)

- Sempre in **italiano**; domande con opzioni a **risposta multipla da cliccare**.
- Passo a passo: **mostrare prima** (foto, bozze) e aspettare l'OK. Cambiare solo quello che viene chiesto.
- **Niente allucinazioni**: mai dire che una cosa è ottimizzata o sistemata senza averla misurata.
- Prima di pubblicare: prove di bilanciamento e fluidità; i progressi dei giocatori vanno sempre salvati.
- Pubblicazione: artifact su Claude (aggiornarlo senza chiedere) + GitHub; nella domanda di conferma l'opzione «Sì, pubblica (anche GitHub)». Su GitHub: copiare `out/` in `arena/` e `src`, `build.py`, `tools` in `dev/arena/`, poi commit e push.
- Checklist legale «base di tutto» per ogni app (privacy, termini, ecc.). Privacy e termini del sito hanno già il paragrafo Dragon Arena.
- Musiche e risorse solo CC0 / pubblico dominio.
- Ogni consegna finisce con «Da studiare» e «Prompt utile».

## A che punto siamo (24 dicembre 2026)

- Online su GitHub: 18 cattivi + schermata «il Cenacolo» (commit 8599610).
- **Pronto ma non ancora su GitHub**: il ciclo giorno → ora d'oro → notte nella partita. È già nell'artifact di Claude; Mattia lo vuole provare prima di pubblicarlo.
- **Approvato, da fare**: in Dragon War, una banda viola e oro «Dragon Arena · 3 contro 3 · NUOVO» sotto il tasto «Gioca» del menu, che apre `/arena/` (prova: `tools/mock_dw_tasto.js` con `tools/dwmenu.js`). In Dragon War va fatto con uno script `port_*.py` aggiunto a `port_all.sh` (il gioco si ricostruisce da capo), poi `tools/savetest.js` di Dragon War.
- Idee scelte ma non iniziate: mappe e modalità nuove, progressione e premi, online con gli amici.

## Pupazzi (27 dicembre): stile stop motion scelto da Mattia, in prova solo nell'artifact
- Lupo "pulito" (richiesta: via quasi tutti i particolari, restano vestiti e benda). Catena: `realistico/fai2.py` → `fai3.py` (figurina da gioco) → `fai4.py` (pezzi del campo); si compilano con `gcc -O3 -march=native -ffast-math X.c -lm -lpthread`; `gioco.sh` disegna i fotogrammi, `monta.py` fa i fogli.
- `pupazzi/pup.js` è la base comune (fer, cor, att, sup, col): un cattivo nuovo = un foglio + una riga in `pup-dati.js`; chi non ha il foglio usa il disegno vecchio. `innesta.py` mette tutto in `src/game.js`.
- In prova anche: Super da sola in 60 s, vita a scatti, `nuovi2.json`. Sul sito pubblico niente è cambiato.

## Terza persona (27 dicembre): gioco in 3D vero, in prova solo nell'artifact
- Scelte di Mattia: telecamera alle spalle da vicino di base, regolabile dalle impostazioni fino a vista dall'alto; telecamera col dito o che gira da sola; mira assistita accesa o spenta.
- `terza/src/g3.js` = motore WebGL2 senza librerie (pupazzo con 18 ossa, pelo a strati, ombre, campo, giorno/oro/notte). `terza/terza.js` = telecamera, mira e scritte sopra il 3D; `terza/innesta3.py` li mette in game.js. La partita resta sim.js.
- Il modello 3D nasce dallo scultore: `realistico/fai7.py` → `esporta.c` → `lupo.bin` (vicino) e `lupoL.bin` (lontano). Un cattivo nuovo = la sua scultura esportata + le sue mosse (chiavi in MOSSE).
- In prova sono tutti Lupi (`PROVA3` in innesta3.py): da togliere quando gli altri hanno il modello.

## Pubblicazione (27 dicembre, versione in 3D sul sito)
- I sorgenti completi sono in `dev/src` (già con dentro pupazzi, terza persona, giorno/notte, Super da sola in 60 s, vita a scatti). `python3 dev/pubblica.py` li porta alla radice; poi `git push origin main main:gh-pages`. `build.py`, `pupazzi/innesta.py` e `terza/innesta3.py` restano solo come storia.
- Impostazioni > Partita: 3D (per ora tutti Lupi) oppure dall'alto con tutti i 18 cattivi (`save.set.tre`).
- Prove: `tools/aggiorna.js` (dal vecchio al nuovo coi progressi), `terza/comandi3.js` (comandi e partita intera).

## Tavolata e 18 cattivi in 3D (30 dicembre): sul sito
- REGOLA DI MATTIA: quello che ha già approvato non si toglie, non si sostituisce e non si cambia di propria iniziativa. «Fallo in questo stile» = la stessa cosa, rifatta in quello stile. Per ogni cambiamento si chiede prima. Ogni aggiornamento va anche su GitHub (gh-pages), nello stesso momento dell'artifact.
- La schermata iniziale è la tavolata originale (stessi `SEATS`, stessa sala, drago in mezzo) in 3D: `home3Tick`, `POSE3`, `MODO3S` in game.js; `costruisciSala`, `api.tavolata`, `api.posa` in g3.js. Senza 3D resta quella disegnata.
- In partita 3D si vedono tutti e 18 i cattivi. Lupo in g3-dati.js, drago in g3-drago.js, gli altri 17 in g3-catt.js (compressi, si aprono con DecompressionStream).
- Per cambiare un cattivo: `realistico/catt/` (`base.h` attrezzi, `cattivi.c` i 17 cattivi), poi `bash fai.sh 1.3` (lavora in /home/claude/real/catt).
- `pubblica.py` mette tutti i file nella lista del service worker: il gioco si apre senza rete.
- Prove: `tools/tavola3.js` (foto), `tools/partita3.js` (18 cattivi, partite intere), `tools/menu3.js` (menu, misure, senza 3D), `terza/comandi3.js` (dita), `tools/aggiorna.js` (progressi dopo l'aggiornamento), `tools/vecchioindirizzo.js` (chi apre ancora /Dragon-war/arena/).
- Il vecchio indirizzo /Dragon-war/arena/ passa da solo a /dragon-arena/ (stessa memoria, stessi progressi).

## Luci di scena (30 dicembre, chiesto da Mattia: «luci, sfondi e colori devono mettere in risalto i personaggi»)
- Regola: i cattivi sono sempre la cosa più chiara e nitida; lo sfondo è più scuro, meno acceso e (nel menu) sfocato. Scena e oggetti non cambiano.
- Menu: la sala si disegna una volta sola in piccolo (`telaFondo`), poi `P.sfondo` la sfoca e la scurisce, con l'alone caldo dietro al drago; tavolo e lunetta restano nitidi (`SALA.fondo`).
- Partita: `uCampo` (in `nebbia`) abbassa il campo; `LP` è la luce propria dei cattivi (di notte più forte), `uRim` il filo di luce sui contorni; `gio` va da 1 (giorno) a 0 (notte).
- Menu nitido: `home3Tick` lo disegna coi pixel veri del telefono (`NIT`, fino a 2,8 per punto) a 30 volte al secondo e scende da solo di un gradino se è lento, mai sotto 1,7. Non usa più la qualità della partita (`VIS.q`), che lo sgranava.
- Atmosfera della partita (fine di `api.disegna`): `fascio` fasci di luce, `aria` pulviscolo di giorno e lucciole di notte con la macchia di luce per terra, `bordo` bordi scuri, `fronde` luce tra le foglie, bruma bassa in `nebbia`. A qualità minima ne disegna la metà.
- Pelo coi bordi morbidi (`SAMPLE_ALPHA_TO_COVERAGE`), stoffe e ali levigate da `realistico/catt/liscia.py`; il drago si rifà con `./drago drago.bin .82` e `b64drago.py`.

## Crescita dei cattivi (1 gennaio 2027): sul sito
- Bozze approvate da Mattia (`bozze/crescita3d.html`). Scelte sue: chi giocava già tiene tutti e 18 i cattivi dal livello 1; chi è nuovo parte con Lupo, Orco, Uncino; i Rubini si vincono solo giocando; il livello dei bot sale coi trofei.
- `src/crescita.js`: tutte le regole (costi, frammenti, uova, bottega, premi, traguardi, livello dei bot), senza schermo. Livello in partita: `levels` in `createArena`, `RULES.perLevel` = 4% su vita, danni e Super. A livello 1 le partite sono identiche a prima.
- Bot: 1 livello ogni 60 trofei, mai più di un livello sopra il cattivo usato. Traguardo: 10 Rubini ogni 25 trofei nuovi (sul record).
- Salvataggio (stessa chiave `dwa_save`): `miei, liv, fr, oro, ru, senza, rec, trag, uovoG, bott`. `CR.prepara` lo completa e lo ripulisce.
- Ritratti in `src/fig/` fatti dai modelli 3D: `tools/figure3.js`, poi `tools/ritaglia.py`.
- Prove: `tools/livelli.js` (quanto pesa un livello), `tools/carriera.js` (carriere simulate e probabilità delle uova), `tools/crescita3.js` (schermate e salvataggio).
- Misure: un livello di differenza vale circa 2 punti sulle vittorie. Giocatore medio: Lupo al 5 in 21 partite, al 10 in 186; tutti i comuni in 71, tutti e 18 in 259.

## Telecamera lontana e comando morbido (1 gennaio 2027, chiesto da Mattia)
- `api.camera`: distanza di base 8,8 (prima 3,05) e un po' più alta; cursore «Distanza» da metà a 1,6 volte. `save.set.vis = 2` segna chi ha già avuto la distanza riportata al centro.
- `DAVANTI` in g3.js: alberi e tronchi tra la telecamera e il tuo cattivo spariscono; nebbia e toni si misurano dal personaggio (`uLon`), non dalla telecamera.
- Comando: il dito sposta il traguardo `VIS.yT`, `giraTick` ci arriva morbido; se giri veloce scivola un attimo dopo lo stacco, se giri piano si ferma lì; partendo dal tasto d'attacco non scivola. Misura: `tools/giro.js`.
