R(){ for i in $(seq 0 $(($3-1))); do ./lupo5 3 320 320 gi/$1$i.ppm 2 $2 $(python3 -c "print($i*$4/$3)") 3 0 1.6; done; }
R att 2 18 1; R cor 1 30 6.2831853; R sup 3 22 1; R fer 0 20 6.2831853; R col 4 6 .6; echo fatto > gi/fatto
