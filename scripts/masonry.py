"""Common Blender scene, material and UV builders. Run via north.py or axis.py."""
import bpy, math, random, json
from pathlib import Path
from math import pi,cos,sin
from collections import defaultdict
from array import array
out=Path(__file__).resolve().parents[1]/'src'/'models'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(6459)
# Seamless three-course limestone, staggered joints. Light silica grains and slight rain streaks.
size=384
im=bpy.data.images.new('Ashlar 3.6 m repeat',width=size,height=size,alpha=False)
pix=array('f')
grains=[rng.uniform(-.024,.024) for i in range(12)]
for y in range(size):
    for x in range(size):
        row=y//64
        col=(x+96*(row%2))%size
        n=grains[2*row+col//192]+rng.uniform(-.026,.026)
        n-=.016*(.6+.4*cos(x*.36))*(1+cos(y*.049))
        k=.965+n
        if y%64==0 or col%192==0:k*=.56
        if y%64==1:k+=.04
        pix.extend([k,k,k,1.])
im.pixels.foreach_set(pix)
im.update()
im.pack()
def material(name,rough,metal=0,tex=False):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes; links=mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    vc=nodes.new('ShaderNodeVertexColor')
    vc.layer_name='Finish'; vc.location=(-620,150)
    if tex:
        t=nodes.new('ShaderNodeTexImage');t.image=im;t.location=(-690,-260)
        m=nodes.new('ShaderNodeMixRGB');m.blend_type='MULTIPLY';m.inputs[0].default_value=1;m.location=(-300,220)
        links.new(t.outputs[0],m.inputs[1]); links.new(vc.outputs[0],m.inputs[2])
        links.new(m.outputs[0],bs.inputs['Base Color'])
    else:links.new(vc.outputs[0],bs.inputs['Base Color'])
    return mat
finishes={'ashlar':material('Honed limestone',.82,tex=True),'opaque':material('Coated masonry',.75),
          'glass':material('Low E glazing',.21,.19),'metal':material('Anodized frames',.43,.38)}
stone='e6e2d9'; shade='c7c1b4'; base='726962'; roof='a4aaae'; reveal='b85533'
frame='24343c'; louver='636467'; warm='93462e'; rail='bec6c7'
blues=['305369','386079','436578','35586c','446f89']
parts=defaultdict(lambda:[[],[],[]]); solids=[]
def flush(area):
    for key,(pts,faces,tints) in parts.items():
        mesh=bpy.data.meshes.new(area+' '+key)
        mesh.from_pydata(pts,[],faces)
        colors=mesh.color_attributes.new(name='Finish',domain='POINT',type='BYTE_COLOR')
        palette={s:tuple(int(s[i:i+2],16)/255 for i in (0,2,4))+(1,) for s in set(tints)}
        colors.data.foreach_set('color_srgb',[v for c in tints for v in palette[c]])
        mesh.update()
        if key=='ashlar':
            uv=mesh.uv_layers.new(name='Metres')
            for face in mesh.polygons:
                nx,ny,nz=map(abs,face.normal)
                for i in face.loop_indices:
                    x,y,z=pts[mesh.loops[i].vertex_index]
                    u,v=(x,y) if nz>.7 else (y if nx>.7 else x,z)
                    uv.data[i].uv=(u/3.6,v/3.6)
        assert not mesh.validate(verbose=True), area
        obj=bpy.data.objects.new(mesh.name,mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(finishes[key])
    parts.clear()
class Grid:
    def __init__(self,x,z,a=0):
        self.x=x;self.z=z;self.a=a;self.c=cos(a);self.s=sin(a)
    def xy(self,u,v):
        return self.x+self.c*u-self.s*v,self.z+self.s*u+self.c*v
    def sub(self,u,v,a=0):
        return Grid(*self.xy(u,v),self.a+a)
    def collision(self,u,v,w,d,h,house=True):
        solids.append([*self.xy(u,v),w,d,self.a,house,h])
    def b(self,u,v,y,w,d,h,col=stone,key=None,rise=0):
        assert min(w,d,h)>0,(w,d,h)
        p,f,c=parts[key or ('ashlar' if col==stone else 'opaque')]
        offset=len(p)
        for k in (0,1):
            for i,j in ((-1,-1),(1,-1),(1,1),(-1,1)):
                x,z=self.xy(u+i*w/2,v+j*d/2)
                p.append((x,-z,y+k*h+j*rise/2))
        c.extend([col]*8)
        for face in ((0,1,2,3),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)):
            f.append(tuple(i+offset for i in face))
    def pane(self,x,v,y,w,h,n=2,m=1,transom=False):
        self.b(x,v-.048,y,w,.075,h,rng.choice(blues),'glass')
        for i in range(n+1):self.b(x+w*(i/n-.5),v,y,.058,.105,h,frame,'metal')
        for j in range(m+1):self.b(x,v+.004,y+h*j/m-.033,w,.096,.066,frame,'metal')
        if transom:self.b(x,v+.012,y+h-.46,w,.085,.05,frame,'metal')
    def bays(self,x0,x1,y,n,rows,step=3.99,accent=True,red=False):
        # Each reveal is recessed from the common face by 0.37 m.
        pitch=(x1-x0)/n
        for i in range(n):
            x=x0+pitch*(i+.5); w=pitch*.785
            self.b(x-pitch*.449,-.237,y,pitch*.102,.474,rows*step)
            self.b(x+pitch*.447,-.237,y,pitch*.106,.474,rows*step)
            for j in range(rows):
                sill=y+j*step
                self.b(x,-.24,sill,.795*pitch,.48,.66)
                self.b(x,-.241,sill+step-.72,.795*pitch,.482,.72)
                self.b(x,-.173,sill+1.21,.797*pitch,.42,.115,'d8d5ca')
                self.b(x,-.12,sill+.66,w+.04,.155,.56,'784137' if red else louver)
                for k in range(4):self.b(x,-.025,sill+.697+k*.129,w,.066,.052,'503939' if red else '818284','metal')
                a=.18*w if accent else 0
                if a:self.b(x+(w-a)/2,-.235,sill+1.325,a,.428,step-2.045,reveal)
                self.pane(x-a/2,-.355,sill+1.325,w-a,step-2.045,2,1,True)
    def rim(self,x,v,y,w,d,garden=False):
        self.b(x,v,y,w,d,.1,roof)
        for s in (-1,1):
            self.b(x,v+s*(d/2-.117),y,.001+w,.235,.67)
            self.b(x+s*(w/2-.117),v,y,.235,d-.47,.67)
        if garden:
            for s in (-1,1):self.b(x,v+s*(d/2-1.36),y+.1,w-.65,1.88,.21,'789249')
            self.b(x-w/2+1.43,v,y+.1,2.15,d-4,.21,'889651')
            self.b(x,v,y+.1,w-5,d-5,.08,'c3b9a9')
    def steps(self,x,v,w,steps=4,run=.34):
        for i in range(steps):
            self.b(x,v+run*(i+.5),0,w,run,.60/steps*(steps-i),'b6b7b1')
            self.b(x,v+run*(i+1)-.035,.60/steps*(steps-i)-.024,w,.09,.026,'e6e2d6')
    def door(self,x,v,y,w,h,n):
        self.pane(x,v,y,w,h,n,round(h/2))
        for i in [-1,1]:
            self.pane(x+i*.81,v+.096,y,1.62,2.5,1)
            self.b(x+i*.15,v+.21,y+.77,.055,.055,1.14,rail,'metal')
            self.b(x+i*w*.307,v+.134,y+1.15,w*.345,.02,.065,'c4a342')
