"""Blender 4.5 --background --factory-startup --python-exit-code 1 --python scripts/north.py
Future City north campus. Source IDs in work/西北定位.md. Dimensions are visual estimates.
Local coordinates (east, south, up), single conversion to Blender. No linked bitmaps.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from masonry import *
# Zhengxin. South three-storey service counter and open terrace, taller rear court.
G=Grid(0,0)
A=Grid(-81,-258.25)
A.b(21,-8.4,0,42,10.2,12.18)
A.b(4.82,-1.87,0,9.64,2.86,12.18)
A.b(29.4,-1.87,0,25.2,2.86,12.18)
A.b(13.22,-1.89,8.0,7.16,2.9,4.18)
A.collision(4.82,-6.75,9.64,13.5,12.4)
A.collision(29.4,-6.75,25.2,13.5,12.4)
A.collision(13.22,-8.38,7.16,10.24,12.4)
A.b(.6,-.24,0,1.2,.48,12.18)
A.bays(1.2,9.64,0,2,3,4.06)
A.bays(16.8,42,0,6,3,4.06)
A.bays(9.64,16.8,8.0,2,1,4.18)
A.door(13.22,-3.12,.6,7.12,7.36,7)
A.b(13.22,-1.62,0,7.16,3.25,.6,'c7c4bb')
A.b(13.22,-1.56,7.94,7.16,3.12,.06,'a1a09b')
for k in range(7):A.b(10.15+1.023*k,-1.56,7.93,1.003,3.11,.021,'c3c1b9')
for x in (10.6,13.22,15.84):A.b(x,-1.1,7.87,.18,.18,.055,'fff8e8')
A.steps(13.22,0,7.16,5,.3)
A.b(17.81,3.4,-.34,1.98,6.8,.64,'b3b1ab',rise=-.60)
for x in (16.9,18.72):
    A.b(x,3.4,1.175,.067,6.8,.073,rail,'metal',-.6)
    for i in range(17):A.b(x,.425*i,.60-.0375*i,.04,.04,.89,rail,'metal')
    A.collision(x,3.4,.055,6.8,1.5,False)
A.rim(21,-6.75,12.18,42,13.5,True)
# The north and west legs behind the low roof.
G.b(-60,-305,0,42,13.5,23.1)
G.collision(-60,-305,42,13.5,23.1)
G.b(-75.1,-285,0,11.8,26.5,23.1)
G.collision(-75.1,-285,11.8,26.5,23.1)
G.rim(-60,-305,23.1,42,13.5)
G.rim(-75.1,-285,23.1,11.8,26.5)
for x,z,l,a,n,h in [(-81,-285,53.5,pi/2,14,5),(-60,-311.75,42,pi,11,5),(-60,-298.25,42,0,11,5),(-69.2,-285,26.5,-pi/2,7,5),(-75.1,-271.75,11.8,0,3,2)]:
    b=Grid(x,z,a).sub(0,.428)
    b.bays(-l*.5,l*.5,12.23 if h==2 else 0,n,h,4.48)
    b.b(0,-.17,22.4 if h==5 else 21.19,l,.44,.7 if h==5 else 1.91)
# East facade: the scarlet auditorium wall folds around a triple-height atrium.
E=Grid(-38.9,-282,-pi/2)
E.b(2.0,-9.6,0,30,6.5,21.3)
E.collision(.2,-9.6,26.1,6.5,21.3)
E.b(-15.7,-3.25,0,16.1,6.5,12.16,'c04d22')
E.collision(-11.1,-3.25,7,6.5,12.18)
E.b(11.9,-3.47,0,7.76,6.06,12.18)
E.collision(11.9,-3.25,7.76,6.5,12.18)
E.b(.1,-3.53,12.16,31.3,6.18,4.18)
E.bays(-15.55,15.75,12.16,8,1,4.18)
E.bays(8.02,15.75,0,2,3,4.055)
E.b(-19.65,-3.45,12.16,8.2,6.02,4.18)
E.bays(-23.75,-15.55,12.16,2,1,4.18)
E.door(.175,-6.21,.6,15.65,11.49,14)
E.b(.175,-3.21,0,15.7,6.5,.6,'c7c6bf')
E.steps(.175,0,15.7)
for i in range(6):
    for j in range(4):
        u=-22+i*2.43; y=.61+j*2.85+(i%2)*.68
        E.pane(u,.052,y,.83,1.91,1)
for i in range(3):
    for j in range(4):E.sub(-7.64,-3.1,pi/2).pane(i*2-2,.028,1+2.84*j+i%2*.55,.74,1.84,1)
E.b(4.6,-5.92,16.34,23.3,11.42,4.26)
E.pane(4.6,.06,16.36,23.26,4,16,2)
E.b(4.6,-6.11,20.6,23.6,13.65,.7)
E.rim(4.6,-6.11,21.3,23.6,13.65)
# Upper south return, narrow vertical slots and rust coloured corner.
B=Grid(-60,-271.13)
B.b(0,-3.43,16.41,41.9,6.8,6.68)
B.pane(0,.02,12.51,41.68,3.86,23,2)
B.b(-17,-.2,17.81,6,.87,3.95,reveal)
B.pane(-16,.315,17.85,4,3.86,2,1)
for i in range(25):B.pane(-13+1.31*i,.04,17.45,.55,4.39,1,1)
B.rim(0,-3.43,23.1,41.9,6.8)
flush('Zhengxin')

# Energy centre with a stepped southwest corner. East facade from panorama 72430210.
G.b(-285.4,-308,0,21.6,12.25,4.08,base)
G.b(-281.5,-297.5,0,13.8,8.8,4.08,base)
G.b(-285.4,-308,4.08,22.4,12.96,8.58)
G.b(-281.3,-297.3,4.08,14.2,8.44,8.58)
G.collision(-285.4,-308,22.4,12.96,12.66)
G.collision(-281.3,-297.3,14.2,8.44,12.66)
G.rim(-285.4,-308,12.66,22.4,12.96)
G.rim(-281.3,-297.3,12.66,14.2,8.44)
U=Grid(-273.68,-303.8,-pi/2)
N=Grid(-285.4,-315,pi)
def paired(g,start,end,count):
    pitch=(end-start)/count
    g.b((start+end)/2,-.21,12.04,end-start,.66,.62)
    for j in (0,1):
        y=4.08+3.98*j
        g.b((start+end)/2,-.22,y,end-start,.65,.65)
        g.b((start+end)/2,-.22,y+3.32,end-start,.65,.66)
        for i in range(count):
            x=start+pitch*i
            for offset,w in ((.095,.19),(.674,.134),(.938,.124)):
                g.b(x+pitch*offset,-.22,y+.65,pitch*w,.65,2.67)
            g.pane(x+.398*pitch,-.35,y+1.37,.417*pitch,1.95,1,1,True)
            g.pane(x+.81*pitch,-.38,y+1.37,.135*pitch,1.95,1)
            g.b(x+.81*pitch,-.11,y+.65,.135*pitch,.22,.72,reveal)
            g.b(x+.398*pitch,-.11,y+.65,.417*pitch,.18,.72,'542d2e')
            for k in range(5):g.b(x+.398*pitch,-.018,y+.735+k*.126,.417*pitch,.089,.051,'84514a','metal')
U.b(-9,-.22,4.08,3.8,.65,8.58)
U.b(9.82,-.22,4.08,1.72,.65,8.58)
paired(U,-7.1,8.96,4)
paired(N,-9.95,2.68,3)
N.b(-10.58,-.22,4.08,1.26,.65,8.58)
N.b(10.66,-.22,4.08,1.08,.65,8.58)
N.b(6.4,-.22,11.89,7.44,.65,.77)
N.b(6.4,-.22,4.08,7.44,.65,1.18)
N.b(3.53,-.21,5.26,1.7,.57,6.63,reveal)
N.pane(7.25,-.369,5.26,5.7,6.63,4,3)
N.b(7.25,-.25,8.08,5.7,.31,.98)
N.door(2.28,-.73,0,2.02,3.41,2)
N.pane(7.27,-.78,.6,6.07,2.81,5,1,True)
for i in range(9):U.pane(-9+2.27*i,-.81,0,.65,3.46,1)
for j in range(36):U.b(-.17,-.895,.07+j*.11,20.93,.09,.025,'a4937f')
for x,z,a,n in [(-281.3,-293.04,0,3),(-296.67,-308,pi/2,3)]:
    for i in range(n):Grid(x,z,a).pane(-3.9+3.9*i,.05,5.14,1.22,6.04,1,2)
flush('Energy')
(out/'north.json').write_text(json.dumps(solids,indent=2),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'north.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'north.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
print('North:',sum(len(o.data.polygons) for o in bpy.context.scene.objects),'polys')

