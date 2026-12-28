import base64,subprocess,re
subprocess.run(['node','bake.js'],check=True)
s=open('page.html').read()
for tag,f in [('/*SCENE*/','scene.js'),('/*MESH*/','mesh.js'),('/*LIGHTJS*/','light.js'),('/*FURN*/','furniture.js'),('/*ENGINE*/','engine.js'),('/*PROBES*/null','probes.json')]:
    assert s.count(tag)==1; s=s.replace(tag,open(f).read())
s=s.replace('/*LIGHT*/','data:image/png;base64,'+base64.b64encode(open('light.png','rb').read()).decode())
s=s.replace('/*LIGHT2*/','data:image/png;base64,'+base64.b64encode(open('light2.png','rb').read()).decode())
open('Flierveld43_3D.html','w').write(s); print(len(s)//1024,'kB')
