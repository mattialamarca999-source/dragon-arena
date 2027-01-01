#!/usr/bin/env python3
"""Porta il gioco da dev/src alla radice del deposito (= il sito). Poi: git push origin main main:gh-pages
I file con ?v= cambiano indirizzo a ogni versione, così il telefono non tiene quelli vecchi; il nome della cache cambia da solo."""
import os,re,shutil,hashlib,glob
D=os.path.dirname(os.path.abspath(__file__));S=D+'/src/';R=os.path.dirname(D)+'/'
for f in glob.glob(S+'*.js')+glob.glob(S+'*.webp')+glob.glob(S+'*.png')+[S+'manifest.webmanifest']:
    if os.path.basename(f) not in ('sw.js','ng_pre.js'): shutil.copy(f,R)
shutil.copytree(S+'fig',R+'fig',dirs_exist_ok=True)   # i ritratti dei cattivi
h=lambda f:hashlib.sha1(open(R+f,'rb').read()).hexdigest()[:10]
a=open(S+'index.html',encoding='utf-8').read();a=re.sub(r'<script src="([\w-]+\.js)"></script>',lambda m:f'<script src="{m[1]}?v={h(m[1])}"></script>',a);open(R+'index.html','w',encoding='utf-8').write(a)
tot=hashlib.sha1((a+''.join(h(os.path.basename(f)) for f in sorted(glob.glob(S+'*.webp')))+''.join(h('fig/'+os.path.basename(f)) for f in sorted(glob.glob(S+'fig/*')))).encode()).hexdigest()[:10]
s=open(S+'sw.js',encoding='utf-8').read();mio=re.findall(r'<script src="([^"]+)"',a)+sorted(os.path.basename(f) for f in glob.glob(S+'*.webp'))+sorted('fig/'+os.path.basename(f) for f in glob.glob(S+'fig/*.webp'));s=s.replace("'./fonts/nunito.woff']","'./fonts/nunito.woff', "+', '.join("'./"+x+"'" for x in mio)+']',1)   # tutto il gioco si salva subito: senza rete si apre anche dopo la prima volta
open(R+'sw.js','w',encoding='utf-8').write(re.sub(r"dragon-arena-[0-9a-f_A-Z]+'",f"dragon-arena-{tot}'",s,count=1));print('pronto',tot)
