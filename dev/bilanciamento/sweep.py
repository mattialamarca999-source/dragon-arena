from gira import *
for n,f,r in [('oggi','sim0.js',{}),('ogni 90s','sim.js',{'supEvery':90}),('ogni 60s','sim.js',{'supEvery':60}),('ogni 45s','sim.js',{'supEvery':45}),('ogni 30s','sim.js',{'supEvery':30})]:
    show(n,*run(3000,f,r),True)
