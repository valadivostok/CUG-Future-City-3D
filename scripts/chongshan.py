"""Blender --background --factory-startup --python-exit-code 1 --python scripts/chongshan.py
Trace TJAD plans env23-25 and elevations env27-28 in work/references/chongshan.
Working coordinates: metres east, south, height. Only the mesh writer changes basis.
"""
import bpy, math, json
from pathlib import Path
from math import sin,cos,atan2,hypot,pi
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

root=Path(__file__).resolve().parents[1]
out=root/'src/models'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system='METRIC'
stone='e6e4e0'
joint='c7c6be'
dark='534e49'
metal='263943'
shadow='293641'
glass=['36566a','416174','526e81','2f5063','47697c']
red='a54933'
pave='d3cfc4'
green='7c9c48'
parapet='eeebe5'
verts=[]; faces=[]; colors=[]; solids=[]; foliage=[]
def emit(points,polys,tint):
    k=len(verts)
    verts.extend((x,-z,y) for x,z,y in points)
    faces.extend(tuple(k+i for i in poly) for poly in polys)
    colors.extend([tint]*len(points))

def flush(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    attr=mesh.color_attributes.new(name='Finish',type='BYTE_COLOR',domain='POINT')
    lookup={s:tuple(int(s[i:i+2],16)/255 for i in (0,2,4))+(1,) for s in set(colors)}
    attr.data.foreach_set('color_srgb',[v for c in colors for v in lookup[c]])
    assert not mesh.validate(verbose=True), name
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    verts.clear();faces.clear();colors.clear()

mat=bpy.data.materials.new('CH · limestone / terracotta / basalt')
mat.use_nodes=True
bsdf=mat.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value=.78
vc=mat.node_tree.nodes.new('ShaderNodeVertexColor')
vc.layer_name='Finish'
mat.node_tree.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
class Grid:
    def __init__(self,x,z,a=0):
        self.x,self.z,self.a=x,z,a
        self.c,self.s=cos(a),sin(a)
    def xy(self,u,v):
        return self.x+u*self.c-v*self.s,self.z+u*self.s+v*self.c
    def at(self,u,v,a=0):
        return Grid(*self.xy(u,v),self.a+a)
    def solid(self,u,v,w,d,h=22):
        solids.append([*self.xy(u,v),w,d,self.a,True,h])
    def box(self,u,v,y,w,d,h,tint,gradient=0):
        # y is the sill level. v increases towards the viewer. Optional slope along u.
        assert min(w,d,h)>0,(w,d,h)
        points=[(*self.xy(u+i*w/2,v+j*d/2),y+k*h+i*gradient/2)
                for k in (0,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        emit(points,[(0,1,2,3),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)],tint)
    def poly(self,coords,y,h,tint):
        ps=[self.xy(u,v) for u,v in coords]
        n=len(ps)
        if sum(a*d-b*c for (a,b),(c,d) in zip(ps,ps[1:]+ps[:1]))<0:ps.reverse()
        triangles=tessellate_polygon([[Vector((x,-z,0)) for x,z in ps]])
        emit([(x,z,y+k) for k in (0,h) for x,z in ps],
             list(triangles)+[tuple(n+i for i in reversed(t)) for t in triangles]+
             [(i+n,(i+1)%n+n,(i+1)%n,i) for i in range(n)],tint)
    def line(self,p,q,y,width,h,tint):
        dx,dz=q[0]-p[0],q[1]-p[1]
        self.at((p[0]+q[0])/2,(p[1]+q[1])/2,atan2(dz,dx)).box(0,0,y,hypot(dx,dz),width,h,tint)
    def curtain(self,x1,x2,y1,y2,n,m):
        w=(x2-x1)/n;h=(y2-y1)/m
        self.box((x1+x2)/2,-.13,y1,x2-x1,.18,y2-y1,metal)
        for i in range(n):
            x=x1+(i+.5)*w
            for j in range(m):
                self.box(x,-.025,y1+j*h+.035,w-.064,.06,h-.07,glass[(i*7+j*j+int(x))%5])
            self.box(x-w/2,.03,y1,.065,.12,y2-y1,metal)
    def facade(self,x1,x2,base,rows,n):
        # The narrow openings are actually recessed between full-height stone piers.
        pitch=(x2-x1)/n
        self.box((x1+x2)/2,-.225,base,x2-x1,.18,rows*4,shadow)
        for i in range(n+1):
            w=pitch*.565
            offset=0
            if i==0 or i==n:
                w*=.5;offset=w*.5*(1 if i==0 else -1)
            self.box(x1+i*pitch+offset,.038,base,w,.4,4*rows,stone if i%4 else 'e2e0dc')
        for j in range(rows):
            y=base+4*j
            self.box((x1+x2)/2,.055,y+3.81,x2-x1,.39,.19,stone)
            self.box((x1+x2)/2,.054,y,x2-x1,.39,.19,stone)
            for i in range(n):
                x=x1+(i+.5)*pitch;b=pitch*.435
                self.box(x,-.105,y+.82,b-.085,.085,2.36,glass[(i+2*j)%5])
                self.box(x,-.04,y+2.65,b,.06,.062,metal)
                for k in (.19,3.22):
                    self.box(x,.042,y+k,b,.395,.59,red if (i+j)%4 else '924934')
    def plinth(self,x1,x2,height,n):
        w=(x2-x1)/n
        self.box((x1+x2)/2,-.32,0,x2-x1,.42,height,metal)
        for i in range(n):
            x=x1+w*(i+.5)
            self.box(x,-.09,.58,w*.6,.08,height-1.18,glass[(i+3)%5])
            self.box(x-w*.30,.045,0,w*.4,.53,height,dark)
        for y in (0,height-.57):self.box((x1+x2)/2,.06,y,x2-x1,.53,.57,dark)
    def roof(self,x,v,w,d,y,garden=False):
        self.box(x,v,y,w,d,.14,'babdb9' if not garden else 'cfc9b5')
        for sign in (-1,1):
            self.box(x,v+sign*(d-.19)/2,y,w,.19,.69,parapet)
            self.box(x+sign*(w-.19)/2,v,y,.19,d-.38,.69,parapet)
        if garden:
            self.box(x,v,y+.14,w-2.6,d-2.6,.14,green)
            for i in range(max(1,int(w/6))):
                foliage.append([*self.xy(x+(i+.5-int(w/6)/2)*4.8,v),y+.28])
        else:
            for i in range(1,int(w/3)):
                self.box(x-w/2+i*3,v,y+.14,.035,d-.5,.018,'9fa8a4')

# Control points (150,382), (660,666) on env23. Portrait of the south elevation, env2,7,10.
A=atan2(284,510)
S=Grid(-209.35,-103.958,A)
P=Grid(0,0)
B=9.6;H=26.75
for lo,hi,n in [(0,33.5,17),(43,76.45,17)]:
    x=(lo+hi)/2;w=hi-lo
    S.solid(x,-7.05,w,14.1,H)
    S.box(x,-7.1,0,w,13.65,7.65,dark)
    S.box(x,-7.1,7.65,w,13.4,1.95,metal)
    S.box(x,-7.1,B,w,13.5,H-B,stone)
    S.plinth(lo,hi,7.65,n+3)
    S.curtain(lo,hi,7.65,B,n+4,1)
    S.facade(lo+.45,hi-.65,B,4,n)
    S.at(hi,-14.2,pi).facade(.35,w-.35,B,4,n)
    S.roof(x,-7.1,w,14.2,H)
# Deep two-storey porch, multi-storey cut, continuous upper lintel and soffit.
S.solid(38.25,-10.5,9.5,7)
S.box(38.25,-10.5,0,9.5,6.9,H,shadow)
S.at(38.25,-14.08,pi).curtain(-4.65,4.65,15.38,25.64,6,6)
S.at(0,.04).curtain(32.15,33.52,1.2,8.94,2,4)
S.at(0,-7).curtain(33.5,43,1.47,9,8,4)
S.at(0,-5.6).curtain(33.5,43,B,25.6,8,9)
S.box(38.25,-7.1,9,9.58,14.2,.6,stone)
S.box(38.25,-7.1,25.6,9.58,14.2,1.16,stone)
S.roof(38.25,-7.1,9.47,14.2,H)
S.at(0,.26).curtain(31.15,33.5,0,25.6,3,12)
for i in range(10):
    S.box(38.25,-3.05-i*.18,i*.147,6.4,7.5-i*.36,.147,'babebf')
    S.box(38.25,.68-i*.36,i*.147+.122,6.4,.046,.025,'e7e4dc')
for side in (-1,1):
    # env10: inset planting drops in three stages with the secondary portal.
    u=38.25+side*3.99
    S.solid(u,-3,1.5,6,1.65)
    for j in range(3):
        top=.58+.47*j
        S.box(u,-1-2*j,0,1.5,2,top,'918c83')
        S.box(u,-1-2*j,top,1.53,2,.055,'cfcac0')
        S.box(u,-1-2*j,top+.055,1.37,1.87,.21,'5e7f3f')
    S.box(38.25+side*1.49,-6.677,2.18,.041,.06,.95,'a5afac')
for i in range(1,7):
    S.box(38.25,-i*.94,8.956,9.49,.024,.046,'908d87')
for i in range(3):S.box(35.19+i*3.06,-3.54,8.923,.19,.19,.06,'fdf1d4')
# East return on lake side and planted podium.
end=S.at(76.88,0,-pi/2)
end.plinth(.1,21.6,7.65,16)
end.curtain(.2,14,7.65,B,10,1)
end.at(0,.04).curtain(5.65,7.28,B+.9,H-1.82,2,10)
end.box(6.44,.12,H-1.88,3.3,.37,.6,red)
S.box(61.5,-20.05,0,29.9,12.1,7.5,dark)
S.solid(61.5,-20.05,29.9,12.1,7.5)
S.roof(61.5,-20.05,29.9,12,7.5,True)
end.at(0,.08).curtain(21.6,26.2,0,6.9,4,3)
S.box(76.64,-23.95,6.86,.3,4.6,.78,dark)
flush('01 South offices · deep portal and reading room')

# West hall and inside garden. The west end reaches a higher street.
W=S.at(0,0,pi/2)
W.solid(-25.2,-6.05,25,12.1,H)
W.box(-25.4,-6.4,0,25.8,11.5,10,dark)
W.box(-15.35,-6.4,9.6,30.7,11.7,H-9.6,stone)
W.box(-34.8,-8,9.6,8.3,8.6,H-9.6,stone)
W.at(0,.25).facade(-30.5,-7.2,10.15,4,13)
W.at(0,.33).plinth(-13,-6,9.6,7)
W.at(0,-.51).curtain(-36,-13,3.4,10,16,4)
W.at(0,-3.55).curtain(-38.9,-30.7,10,25.5,6,9)
W.box(-34.7,-6.2,25.5,8.36,12.4,1.24,stone)
W.box(-25,-3,9.6,26.9,6,.66,stone)
W.at(-35.5,-12.2,pi).facade(-20.8,0,B,4,11)
# 72430211/f,l and env6. Keep the structural mass behind the entrance, leaving
# the steps and landing accessible. Door heads and the sloped run share the
# same datum as src/chongshan-site.js. Actual dimensions are estimates.
street=3.62
lobby=street+10*.14
W.roof(-26.15,-6.3,24.2,12.65,H)
W.box(-25,1.04,3.57,17,3.35,lobby-3.57,'c1c1bb')
for i in range(10):
    front=6.315-i*.36
    top=street+(i+1)*.14
    W.box(-25,front-.18,3.59,17,.36,top-3.59,'c8c7be')
    W.box(-25,front+.003,top-.031,17,.015,.03,'e5e3dc')
    for j in range(14):
        x=-33.4+j*1.23+(.58 if i%2 else .05)
        W.box(x,front+.005,top-.082,.012,.012,.102,'858982')
# Western lobby curtain wall. Five horizontal courses and three double doors.
W.at(0,-.21).curtain(-33.55,-13.02,lobby,9.6,18,4)
for j in range(4):
    W.box(-23.28,-.126,lobby+1.145*j,20.55,.092,.062,metal)
for x in (-29.3,-24.73,-20.17):
    W.box(x,-.07,lobby,2.33,.14,2.46,metal)
    for side in (-1,1):
        W.box(x+side*.569,.014,lobby+.09,1.048,.073,2.28,'395563')
        W.box(x+side*.13,.145,lobby+.49,.038,.053,1.31,'d4d8d4')
        W.box(x+side*.569,.068,lobby+1.07,1.05,.068,.055,metal)
    W.box(x+1.52,.041,lobby,.257,.215,1.45,'39444a')
    W.box(x+1.52,.154,lobby+1.16,.151,.022,.21,'91b2b6')
W.box(-13.98,.178,3.51,1.96,1.02,6.1,'5e5a52')
W.box(-35.64,.112,3.51,4.18,.98,6.1,'58534c')
for i in range(10):
    W.box(-13.98,.7,3.68+i*.58,1.96,.031,.012,'49453d')
    W.box(-35.64,.606,3.68+i*.58,4.18,.021,.012,'49453d')
W.box(-13.47,.72,4.12,.57,.066,5.44,'2b3235')
for j in range(53):W.box(-13.47,.766,4.18+j*.102,.57,.047,.03,'5a6061')
# Right return window and ventilation strip, 72430211/f.
W.at(0,.038).curtain(-6.94,-5.15,10.15,25.32,2,10)
W.box(-6.05,.19,25.3,2.86,.4,.51,red)
W.box(-22.46,.128,9.58,31.16,.79,.57,stone)
for j in range(4):
    u=-30.5+7.5*(23.3/13)
    W.box(u,.21,10.985+j*4,.75,.07,2.34,metal)
    for k in range(21):W.box(u,.252,11.02+j*4+.11*k,.743,.027,.029,'566168')
# The side ramp from the north spur rises onto the same landing (env6).
W.box(-39.95,1.64,2.85,12.9,2.09,lobby-2.85-.7,'b5b3ad',1.4)
for i in range(13):
    W.box(-46.37+i,1.64,street-.012+i*1.4/12.9,.04,1.97,.021,'d7d4c9')
for sign in (-1,1):
    W.box(-39.95,1.64+sign*1.067,2.94,12.9,.123,lobby-2.94-.62,'dfddd5',1.4)
for side in (-1,1):
    u=-25+8.58*side
    W.at(u,4.515,pi/2).box(0,0,2.96,3.6,.224,1.51,'c2c0b8',-1.4)
    W.at(u,4.515,pi/2).box(0,0,4.47,3.6,.237,.055,'e1e0d8',-1.4)
# Aerial west/t33_1. Service groups on the south roofs behind low parapets.
for lo,hi in [(3,29),(46,72)]:
    for i in range(6):
        u=lo+i*(hi-lo)/5
        S.box(u,-3.71,H+.14,1.97,1.42,.16,'818c91')
        S.box(u,-3.71,H+.3,1.86,1.29,1.06,'d2d4d1')
        for sign in (-1,1):
            S.box(u+sign*.45,-3.71,H+1.36,.69,.82,.05,'828e94')
        S.box(u,-6.36,H+.29,.39,4.09,.35,'b7baba')
    S.box((lo+hi)/2,-8.3,H+.31,hi-lo+.48,.79,.45,'acadac')
# North stepped laboratories. Offset both in plan and in section.
labs=[(324,539,72,231,4),(539,697,119,279,3),(697,855,166,279,2)]
def plan(x,z):return (-229+x*.131,-154+z*.131)
for k,(l,r,t,b,n) in enumerate(labs):
    x,z=plan(l,t);w=(r-l)*.131;d=(b-t)*.131;y=H-4*k
    L=Grid(x,z)
    L.solid(w/2,d/2,w,d,y)
    L.box(w/2,d/2,0,w,d-.55,7.5,dark)
    L.box(w/2,d/2,7.5,w,d-.63,y-7.5,stone)
    for side in [L.at(0,d),L.at(w,0,pi)]:
        side.plinth(.12,w-.12,7.5,int(w/1.6))
        side.facade(.41,w-.41,7.5,n,round(w/1.86))
        side.curtain(.44,w-.44,y-3.08,y-1.05,round(w/1.86),1)
    L.roof(w/2,d/2,w,d,y,True)
    east=L.at(w+.41,d,-pi/2)
    if k==2:
        east.plinth(3.2,10,7.5,5)
        east.curtain(5.85,7.6,7.6,y-1.17,2,6)
        for j in (11.1,15.3):east.box(6.725,.085,j,1.85,.2,.6,red)
    else:east.facade(d-5.74,d-.35,7.5,n,3)
    flush('02 West vestibule and upper lab' if k==0 else '0%d Laboratory terraces'%(2+k))
# Glazed internal connection and irregular planted roof. Outline taken from the fourth floor.
def shape(points,y,h,c):P.poly([plan(*p) for p in points],y,h,c)
bridge=[(482,229),(538,229),(538,363),(493,447),(435,418),(482,333)]
shape(bridge,0,15.1,metal);shape(bridge,15.1,.55,stone)
shape([(490,236),(514,236),(514,363),(460,428),(441,416),(490,334)],15.66,.26,green)
for a,b in zip(bridge,bridge[1:]+bridge[:1]):
    x,z=plan(*a);tx,tz=plan(*b);w=hypot(tx-x,tz-z)
    edge=Grid(x,z,atan2(tz-z,tx-x)+pi)
    edge.curtain(-w,0,3.75,15.1,round(w/1.37),6)
    edge.box(-w/2,0,15.63,w,.16,.44,stone)
P.solid(*plan(510,292),7.4,16.5,15)
S.solid(38,-20,9.5,13,15)
# Folded east garden. Elevations interpolate between the forecourt and the podium.
shape([(535,278),(690,278),(617,415),(535,370)],0,7.46,dark)
shape([(535,278),(690,278),(617,415),(535,370)],7.46,.17,pave)
S.solid(48.6,-33.65,13.46,15.39,7.6)
# West edge of the slope lands on the podium. env3 and env11 show a
# straight stair between the south wall and the switchbacks.
def on_site(u,v):
    x,z=S.xy(u,v)
    return ((x+229)/.131,(z+154)/.131)
rampp=[(710,279),(870,279),on_site(78,-30.9),on_site(58,-30.9)]
heights=[7.56,0.1,.1,7.56]
def ramp(u,v):
    def interp(i):
        return (1-u)*((1-v)*rampp[0][i]+v*rampp[3][i])+u*((1-v)*rampp[1][i]+v*rampp[2][i])
    return (*plan(interp(0),interp(1)),7.56-u*7.46)
# Ruled triangles, plus diagonal walks following the same surface.
for j in range(12):
    for i in range(20):
        emit([ramp((i+a)/20,(j+b)/12) for a,b in ((0,0),(1,0),(1,1),(0,1))],[(0,3,2,1)],green if (j//3)%2 else '87a758')
for i in range(6):

    for j in range(16):
        a,b=[ramp((i+k/16)/6,(.94-.87*k/16) if i%2 else .07+.87*k/16) for k in (j,j+1)]
        dx,dz=b[0]-a[0],b[1]-a[1]
        Grid((a[0]+b[0])/2,(a[1]+b[1])/2,atan2(dz,dx)).box(0,0,(a[2]+b[2])/2-.06,hypot(dx,dz)+.1,1.35,.205,pave,b[2]-a[2])
for i in (0,3):
    a,b=ramp(0,i/3),ramp(1,i/3)
    emit([a,b,(b[0],b[1],0),(a[0],a[1],0)],[(0,1,2,3) if i==0 else (3,2,1,0)],dark)
for u in [0,1]:
    a,b=ramp(u,0),ramp(u,1)
    emit([a,b,(b[0],b[1],0),(a[0],a[1],0)],[(0,1,2,3) if u==1 else (3,2,1,0)],dark)
# Retaining edges, three flights, two intermediate landings. The height
# is fixed by the adjacent 7.63 m podium. Counts are inferred, not surveyed.
S.box(57.1955,-28.6,0,3.591,4.56,7.63,'bdb6a6')
S.box(56.83,-38.54,0,3.36,15.34,7.63,'bfb597')
for k in range(5):
    S.box(56.87,-31.5-k*3.23,7.63,3.19,.036,.013,'948472')
S.box(55.28,-37.62,7.52,.195,17.4,1.04,'d8d7ce')
S.box(55.28,-37.62,8.56,.25,17.4,.066,'b8b5ab')
S.solid(55.28,-37.62,.195,17.4,8.56)
distance=0
for i in range(45):
    length=1.77 if i in (14,29) else .383
    centre=79-distance-length*.5
    top=7.63*(i+1)/45
    S.box(centre,-28.6,0,length,4.21,top,'bab7aa')
    S.box(79-distance-.024,-28.6,top-.027,.05,4.22,.028,'e4e2da')
    for side in (-1,1):
        v=-28.6+2.189*side
        S.box(centre,v,0,length,.168,top+.213,'a5a295')
        S.box(centre,v,top+.213,length,.201,.04,'dedbd2')
    distance+=length
for side in (-1,1):
    S.solid(69,-28.6+2.189*side,20,.167,7.61)
# The grade of the sloping garden is handled by src/chongshan-site.js.
# Cap the exposed side of the upper landing.
S.box(57.13,-26.46,7.62,3.57,.16,.41,'b3aea3')
S.solid(57.13,-26.46,3.57,.16,8.03)
S.box(56.16,-42.91,7.615,.14,6.71,.47,'c7c6be')
S.solid(56.16,-42.91,.14,6.71,8.085)
# East ground lobby underneath the roof garden with a deep projecting frame.
S.at(61.5,-26.34,pi).curtain(-14.8,14.8,.34,6.9,20,4)
end.box(23.83,.18,0,5.85,.63,.17,pave)
end.box(26.19,-1.41,0,.56,3.94,7.5,dark)
end.box(23.8,-1.37,6.66,5.33,3.88,.86,dark)
for i in range(6):
    S.box(34+i*1.55,-4.9,8.94,.025,4.5,.09,joint)
for i in (0,1):
    S.at(0,-6.82).curtain(35.2+3.03*i,38.14+3.03*i,1.48,4.46,2,1)
# Side return to the north arm, which recedes over the last sloping garden bay.
P.at(*plan(538,326),-pi/2).curtain(-6.3,6.3,.55,7.29,10,4)
P.box(*plan(600,311),7.64,8,3.2,.38,green)
P.box(*plan(583,339),7.64,3,4.4,.32,green)

flush('05 Garden bridge and switchback ramp')

(out/'chongshan.json').write_text(json.dumps({'solids':solids,'plants':foliage},indent=2),encoding='utf8')
bpy.ops.export_scene.gltf(filepath=str(out/'chongshan.glb'),export_format='GLB',
    export_yup=True,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
print('CH exported',sum(len(o.data.polygons) for o in bpy.context.scene.objects),'polygons')

