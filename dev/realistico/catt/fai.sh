cd /home/claude/real/catt; gcc -O3 -march=native -ffast-math -fopenmp -o cattivi cattivi.c -lm 2>&1 | grep -E "error|undefined" | head
for k in goblin orco barbablu uncino morgana tremotino mangiafuoco reginacattiva strega dracula medusa fantasma babajaga ciclope gigante dragonero reginanevi; do ./cattivi $k $k.bin ${1:-1.3} > $k.json; done; python3 pacco.py
