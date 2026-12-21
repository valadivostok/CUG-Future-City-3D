"""Three-dimensional east elevations of Chongshi and Chonghui. See work/实验区复核.md.
Run Blender in factory startup. The roof plant and long wings live in buildings.js.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from masonry import *
charcoal='706963'
def wall_strip(g,a,b,y,top,depth=.58,col=charcoal,v=0):
    g.b((a+b)/2,v-depth/2,y,b-a,depth,top-y,col,'ashlar')
def entrance(g,shi):
    levels=11 if shi else 9
    floor=levels*.15
    # Cast stone treads and nosings. The top tread meets a recessed landing.
    g.b(0,-2.12,0,14.2,4.24,floor,'b7b5ad','ashlar')
    for i in range(levels):
        w=9.7 if shi else 13.68
        y=floor-i*.15
        g.b(0,.35*(i+.5),0,w,.35,y,'bebbb0','ashlar')
        g.b(0,.35*(i+1)-.047,y-.048,w+.012,.097,.052,'e5e1da')
    for s in [-1,1]:
        if shi:
            for j in [0,1]:
                g.b(5.99*s,1.04+1.925*j,0,2.24,1.98,1.72-.84*j,'c7c0b2','ashlar')
                g.b(5.99*s,1.04+1.925*j,1.72-.84*j,2.29,2.01,.061,'e5ddcc')
                g.b(5.99*s,1.04+1.925*j,1.782-.84*j,1.94,1.74,.02,'45392c')
            g.collision(s*6,2.03,2.24,3.98,2,False)
        else:
            g.b(s*6.98,1.58,-.67,.45,3.16,1.46,'cecbc3',rise=-1.35)
        # Ribs on either reveal and a small signage plate, avoiding invented lettering.
        col=charcoal if shi or s>0 else stone
        for k in range(13):
            g.b(s*7.096,-.19-.32*k,floor,.048,.314,9.88-floor,col,'ashlar')
        g.b(s*7.035,-1.15,floor+1.31,.055,.38,2.14,'788b91','metal')
        g.b(s*7,-1.15,floor+3.13,.054,.29,.29,'18658c')
    # Glazing subdivided into fourteen lights. Independent four-leaf doors.
    g.pane(0,-4.04,floor,14.15,9.89-floor,14,5)
    g.b(0,-3.95,floor,4.19,.17,2.94,frame)
    for j in range(4):
        u=j-1.5
        g.pane(u,-3.81,floor+.05,.95,2.77,1)
        g.b(u+(.36 if j%2==0 else -.36),-3.695,floor+.8,.046,.082,1.2,rail,'metal')
    for s in (-1,1):
        g.b(s*4.62,-3.93,floor+1.31,4.84,.06,.1,'d1ddd4')
        g.b(s*2.54,-3.66,floor,.35,.35,1.54,'343e43','metal')
        g.b(s*2.54,-3.46,floor+1.3,.16,.08,.17,'b9c6ca','metal')
        for j in range(3):
            g.b(s*(4.54+j*1.01),-3.918,floor+1.54,.65,.025,.87,['498894','60a79c','458899'][j])
            g.b(s*(4.54+j*1.01),-3.897,floor+1.6,.58,.03,.12,'d3ddcc')
    for i in range(14):
        for j in range(3):
            g.b((i-6.5)*14.2/14,-(j+.5)*1.38,9.821,.984,1.352,.082,'b4babc','metal')
    # Shallow glass canopy suspended on six paired stainless-steel outriggers.
    g.b(0,-1.66,6.74,7.41,4.89,.095,'99bbb0','glass')
    for i in range(6):
        u=(i-2.5)*1.36
        g.b(u,-1.69,6.58,.113,4.83,.19,'959990','metal')
        for j in range(4):
            g.b(u,-3.73+j*1.38,6.53,.15,.14,.28,'747679','metal')
    for j in range(4):g.b(0,-3.73+j*1.38,6.64,7.02,.084,.093,rail,'metal')
def build(shi):
    # Local +u points north. Only the massing is mirrored, not the architecture.
    z=-200 if shi else -120
    s=1 if shi else -1
    b=Grid(-22.5,z,-pi/2)
    b.b(0,-9.82,0,53.5,11.14,23.45)
    b.collision(0,-9.82,53.5,11.14,23.45)
    b.b(0,-2.48,9.89,53.5,3.57,9.96,charcoal,'ashlar')
    if shi:
        b.b(21.57,-.67,11.19,9.65,.19,7.42)
    b.b(0,-3.36,19.85,53.5,1.83,3.60)
    # Left / right volumes, setback for the canopy and the north terrace.
    for lo,hi in [(-26.75,-12.8),(1.4,26.75)]:
        b.b(s*(lo+hi)/2,-2.55,0,hi-lo,3.4,9.89,stone if not shi and lo>0 else charcoal,'ashlar')
        b.collision(s*(lo+hi)/2,-2.12,hi-lo,4.24,10)
    b.b(-17.95*s,-.62,0,10.3,.55,10.06,charcoal,'ashlar')
    b.b(1.88*s,-.45,0,.96,.90,9.89,charcoal if shi else stone,'ashlar')
    # Offset in depth to cast the upper stonework shadow on the recessed windows.
    b.pane(-24.925*s,-.64,.18,3.51,19.6,4,11)
    b.b(-22.98*s,-.33,0,.4,.77,19.85,charcoal,'ashlar')
    for i in range(19):
        u=(-21.8+2.04*i)*s
        start=0 if i<5 else 9.89
        for t in (-1,1):b.b(u+t*.716,-.31,start,.608,.744,19.85-start,charcoal,'ashlar')
        for row in range(4):
            y=[0,4.95,9.89,14.55][row]
            h=[4.95,4.94,4.66,5.30][row]
            if y<start: continue
            b.b(u,-.24,y,.829,.58,.9,stone if shi and row>=2 else charcoal,'ashlar')
            b.b(u,-.255,y+h-.69,.829,.61,.69,charcoal,'ashlar')
            b.pane(u,-.088,y+.9,.837,h-1.59,1,1)
            if (i+5*row)%9==0:
                b.b(u,.048,y+1.12,.826,.06,1.18,'537686','glass',rise=-.07)
    if shi:
        wall_strip(b,-23.14,-22.8,9.89,19.85,.94,charcoal)
    else:
        wall_strip(b,-26.75,-15.54,9.89,19.85,.94,charcoal)
        wall_strip(b,22.79,23.14,9.89,19.85,.94,charcoal)
    # Above the lighter hall wing is a thin triangular shadow gap under a ribbon window.
    b.b(14.32*s,-.53,0,23.91,1.1,5.45,charcoal if shi else stone,'ashlar')
    for i in range(6):
        u=s*(4.56+3.79*i)
        b.pane(u,.069,1.08,1.42,3.54,2,1,True)
        for j in range(7):b.b(u,.094,.18+.117*j,1.5,.091,.074,'44494a','metal')
    b.b(14.06*s,-.36,5.44,25.23,.98,.18,'b1aa9c')
    b.pane(14.06*s,-.225,5.62,24.85,4.23,24,3)
    if not shi:
        for i in range(15):b.b(-2-i*1.72,-.26,5.6,.19,.76,4.29)
    # Northern end balcony of Chongshi. White vertical flanges on Chonghui instead.
    if shi:
        b.b(21.59,-.32,9.89,9.66,.84,1.3,charcoal,'ashlar')
        b.b(21.59,-.32,18.61,9.66,.82,1.24,charcoal,'ashlar')
        b.b(26.41,-.41,9.89,.68,.98,9.96,charcoal,'ashlar')
        b.b(21.34,-.30,12.26,9.31,.066,.071,rail,'metal')
        for j in range(12):b.b(16.8+.83*j,-.31,11.19,.043,.079,1.07,rail,'metal')
    else:
        for i in range(3):
            for j in range(5):
                u=-19.92+11.22*i+1.6*j
                b.b(u,-.58,13.76,.86,2.25,8.78,stone,'ashlar')
                b.b(u,.54,13.76,.9,.075,8.8,'d7d4ca','ashlar')
    # Pale attic steps back to a roof garden with a narrow timber deck.
    b.b(.6*s,-2.17,19.87,49.8,.37,3.58)
    for i in range(13):
        u=(-21.1+i*3.71)*s
        b.pane(u,-1.912,20.19,2.41,2.49,2,1,True)
    b.b(0,-1.17,19.85,52.72,2.4,.13,'98806b')
    b.b(0,-.75,19.99,47.84,.8,.28,'adaba2')
    b.b(0,-.76,20.27,47.41,.696,.17,'6e8745')
    b.rim(0,-8.927,23.45,53.5,12.93)
    if not shi:
        for i in range(33):b.b(0,-3.56-.276*i,23.555,51.97,.264,.02,rng.choice(['b1977e','a48a73','af9275']))
        for i in [-1,1]:b.b(0,-8.1+4.38*i,23.58,49.29,.96,.35,'728743')
    b.sub(0,-15.39,pi).bays(-10.24,10.24,.25,5,5,4.54,False)
    # Return each outer wall into the long wings.
    for i in (-1,1):
        r=b.sub(i*26.75,-9.73,-i*pi/2)
        r.bays(-5.61,5.61,.1,3,5,4.59,False)
        r.pane(-i*7.31,.03,.34,3.09,19.1,3,10)
    entrance(b.sub(-5.7*s,0),shi)
    flush('Chongshi' if shi else 'Chonghui')
build(True)
build(False)
(out/'axis.json').write_text(json.dumps(solids,indent=2),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'axis.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'axis.glb'),export_format='GLB',export_yup=True,
    export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)

