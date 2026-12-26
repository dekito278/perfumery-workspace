# Where the heart of the flower stands on the screen in every frame of bloom.py, for the smoke that leaves it.
from bloom import *
import json
from bpy_extras.object_utils import world_to_camera_view as wc
s,at=build(1); f=[o for o in s.objects if o.name=='fl'][0]; o=[]
for i in range(B): at(i/(B-1)); bpy.context.view_layer.update(); p=f.matrix_world@Vector((0,0,.30)); c=wc(s,s.camera,p); o.append((round(c.x*RW,1),round((1-c.y)*RH,1)))
json.dump(o,open('spot'+SUF+'.json','w')); print(o[90],o[110],o[130],o[149])
