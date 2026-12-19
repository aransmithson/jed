// Sculpted leaves rather than crossed pictures: each vein folds down the
// middle and the tip droops. The grow beds use seven serrated leaflets per fan.
export function garden(T,kit){
  const {solid,lit}=kit;
  function blade(teeth){
    const positions=[],indices=[],n=teeth?18:10;
    for(let i=0;i<=n;i++){
      const t=i/n,w=.5*Math.pow(Math.sin(t*Math.PI),.78)*(teeth && i%2?.69:1);
      for(let j=-1;j<=1;j++)positions.push(j*w,t,-.27*t*t+.06*Math.abs(j)*Math.sin(t*Math.PI));
      if(i)for(let a=3*i-3;a<3*i-1;a++)indices.push(a,a+1,a+3,a+1,a+4,a+3);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
  }
  const broad=blade(false),slim=blade(true);
  const colours=['#16745b','#22ab75','#73ca73','#51843e','#78bc3b','#b2de61'].map(c=>{
    const m=solid(c).clone();m.side=T.DoubleSide;return m;
  });
  const pot=new T.CylinderGeometry(.31,.225,.49,20);
  const cylinder=new T.CylinderGeometry(1,1,1,20);
  const trim=new T.TorusGeometry(.31,.013,6,24);
  function plant(parent,x,z,i){
    const g=new T.Group();parent.add(g);g.position.set(x,.074,z);
    const vase=new T.Mesh(pot,solid('#325665'));vase.position.y=.25;g.add(vase);
    const soil=new T.Mesh(cylinder,solid('#201e28'));soil.scale.set(.302,.016,.302);soil.position.y=.496;g.add(soil);
    const rim=new T.Mesh(trim,lit('#d4aa78'));rim.rotation.x=Math.PI/2;rim.position.y=.48;g.add(rim);
    for(let j=0;j<18;j++){
      const leaf=new T.Mesh(broad,colours[(i+j)%3]);
      leaf.position.y=.49;leaf.scale.set(.195,.78+.4*Math.sin(j*1.4+i),1);
      leaf.rotation.set(.16+.085*(j%10),j*2.4+i,.12,'YXZ');g.add(leaf);
    }
    return g;
  }
  function grow(parent,x,y,z,i){
    const h=1.12+.24*Math.sin(i*2.28);
    const stalk=new T.Mesh(cylinder,solid('#668d36'));
    stalk.position.set(x,y+h/2,z);stalk.scale.set(.016,h,.016);parent.add(stalk);
    for(let j=0;j<11;j++){
      const a=i+j*2.4,t=j/11,r=.24*(1-t),size=.46-.16*t;
      const fan=new T.Group();fan.position.set(x+Math.cos(a)*r,y+(.22+t*.76)*h,z+Math.sin(a)*r);
      fan.rotation.set(.21+(1-t)*1.21,Math.PI/2-a,.2*Math.sin(a),'YXZ');parent.add(fan);
      const branch=new T.Mesh(cylinder,solid('#699b46'));
      branch.scale.set(.009,.34*Math.max(.14,1-t),.009);
      branch.position.set(0,-branch.scale.y*.5,0);fan.add(branch);
      for(let k=-3;k<=3;k++){
        const leaf=new T.Mesh(slim,colours[3+(j+i+Math.abs(k))%3]);
        leaf.rotation.z=k*.45;leaf.scale.set(.069-.006*Math.abs(k),size*(1-.137*Math.abs(k)),.26);
        fan.add(leaf);
      }
    }
  }
  return {plant,grow};
}
