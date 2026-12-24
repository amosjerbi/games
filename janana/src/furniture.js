function furnish(){
 const wood=0x9b5643,oak=0xe79b65,iron=0x40394e,steel=0xa0b7ad,ivory=0xffebc2
 function legs(w,d){
  for(const x of [-w,w])for(const z of [-d,d])box(x,.41,z,.12,.82,.12,wood)
 }
 part('Sofa')
 legs(1.84,.66)
 box(0,.5,0,4.2,.5,1.8,0x397072)
 box(0,1.05,-.76,4.18,1.7,.42,0x458a87)
 for(const x of [-1,1]){
  box(1.94*x,.85,0,.38,.92,1.84,0x448280)
  box(.88*x,.82,.12,1.73,.32,1.45,0x70b5a2)
  box(.88*x,1.41,-.49,1.73,.93,.35,0x64a394).rotation.x=-.15
  box(1.34*x,1.28,.01,.68,.69,.26,x===1?0xffbc60:0xf48a70).rotation.z=-x*.24
 }
 part('Fridge')
 box(0,1.83,0,1.83,3.66,1.58,0x80b5a5)
 for(const [y,h] of [[1.24,2.36],[3.06,1.18]]){
  box(0,y,.86,1.81,h,.18,0xa5dacc)
  box(-.69,y,1,.085,.68,.12,ivory)
 }
 box(.24,2.03,.98,.65,.81,.03,ivory).rotation.z=.13
 for(let i=0;i<4;i++)box(.25,2.13-i*.1,1.01,.38,.021,.03,wood).rotation.z=.13
 ball(.19,2.39,1.04,.09,.09,.05,0xd65541)
 part('Stove')
 box(0,.79,0,2.14,1.58,1.68,0xe48356)
 box(0,.66,.85,1.81,.96,.09,iron)
 box(0,.63,.91,1.47,.61,.04,0x605a69)
 box(0,1.09,.97,1.62,.08,.14,ivory)
 box(0,1.59,0,2.22,.1,1.74,steel)
 for(let i=0;i<4;i++){
  cone(i%2?.54:-.54,1.67,i<2?-.41:.41,.33,.33,.06,iron)
  ball(i*.44-.66,1.36,.91,.11,.11,.08,ivory)
 }
 cone(-.54,1.93,.41,.38,.31,.49,0xdb4a39)
 cone(-.54,2.21,.41,.16,.39,.11,ivory)
 ball(-.54,2.32,.41,.1,.1,.1,iron)
 // Light wood dining set: table, two round-backed chairs and a bench on the far side.
 part('Table')
 const birch=0xf0bd78,birchDark=0xd99c5c
 const tag=(set,o)=>(o.userData.set=set,o)
 box(0,.97,0,3.14,.11,1.56,birch)
 for(const z of [-1,1])box(0,.86,.63*z,2.68,.13,.07,birchDark)
 for(const x of [-1,1])box(1.33*x,.86,0,.07,.13,1.22,birchDark)
 for(const x of [-1,1])for(const z of [-1,1])rod([1.43*x,.02,.7*z],[1.3*x,.92,.6*z],.065,birchDark)
 // Bench
 box(0,.6,-1.2,2.5,.1,.52,birch)
 for(const x of [-1,1])for(const z of [-1,1])rod([1.14*x,.02,-1.2+.23*z],[1.02*x,.57,-1.2+.15*z],.06,birchDark)
 // Chairs face the table, so their backs are to the room.
 for(const [set,x] of [['left chair',-.72],['right chair',.72]]){
  tag(set,box(x,.62,1.09,.82,.09,.7,birch))
  for(const side of [-1,1]){
   const at=x+.31*side
   tag(set,rod([at+.05*side,.02,.72],[at,.6,.84],.052,birchDark))
   tag(set,rod([at+.03*side,.02,1.62],[at-.03*side,.6,1.32],.055,birchDark))
   tag(set,rod([at-.03*side,.56,1.34],[at-.08*side,1.43,1.54],.052,birchDark))
  }
  tag(set,ball(x,1.34,1.55,.43,.19,.055,birch))
 }
 // Checkered cup and saucer
 tag('cup',cone(-.38,1.04,.06,.27,.22,.03,0xfff9e9,14))
 tag('cup',cone(-.38,1.17,.06,.14,.13,.23,0xfff9e9,14))
 for(let i=0;i<8;i++)for(let row=0;row<3;row++)if((i+row)%2){
  const a=i*Math.PI/4
  tag('cup',box(-.38+.135*Math.sin(a),1.093+row*.073,.06+.135*Math.cos(a),.095,.07,.025,0x302b36)).rotation.y=a
 }
 tag('cup',rod([-.52,1.23,.06],[-.61,1.18,.06],.027,0xfff9e9))
 tag('cup',rod([-.61,1.18,.06],[-.52,1.11,.06],.027,0xfff9e9))
 // Cactus in a little pot
 tag('cactus',cone(.34,1.11,-.04,.16,.12,.17,0xd5e2bd,12))
 tag('cactus',cone(.34,1.23,-.04,.18,.17,.09,0xc9713f,12))
 for(const [x,y,w,h] of [[.27,1.43,.085,.17],[.25,1.66,.06,.11],[.42,1.46,.095,.19],[.45,1.7,.04,.1]]){
  tag('cactus',ball(x,y,-.04,w,h,.055,0x4f7d3c))
  for(const side of [-1,1])tag('cactus',ball(x+w*.4*side,y+h*.35*side,.02,.014,.014,.01,0xeaf3c4,6))
 }
 part('Shoe bench')
 legs(1.31,.41)
 box(0,.19,0,2.8,.11,.98,wood)
 box(0,.86,0,2.94,.18,1.09,oak)
 box(0,1,0,2.73,.15,.96,0xe6bb76)
 for(let i=0;i<6;i++){
  ball(i*.43-1.09,.39,.12,.187,.15,.39,[iron,ivory,0xd05541][i>>1])
  box(i*.43-1.09,.48,.14,.29,.08,.13,steel)
 }
 // Clawfoot tub with a full bath and a rubber duck. Long side faces the room.
 part('Bathtub')
 const enamel=0xfdf6ea,shell=0x7fb8b0,gold=0xe2a446,water=0x8fd3e8
 for(const x of [-1,1])for(const z of [-1,1])ball(1.32*x,.17,.56*z,.17,.2,.17,gold)
 box(0,.4,0,3.22,.16,1.5,shell)
 for(const z of [-1,1])box(0,.8,.76*z,3.36,.84,.14,shell)
 for(const x of [-1,1])box(1.62*x,.8,0,.14,.84,1.66,shell)
 box(0,.5,0,3.1,.06,1.38,enamel)
 for(const z of [-1,1])box(0,1.25,.78*z,3.44,.09,.2,enamel)
 for(const x of [-1,1])box(1.66*x,1.25,0,.2,.09,1.74,enamel)
 box(0,1.02,0,3.1,.05,1.38,water).userData.tub='water'
 for(let i=0;i<9;i++)ball(-1.1+i*.27+(i%2)*.05,1.07,Math.sin(i*2.1)*.42,.13+.05*(i%3),.07,.13,0xffffff,8).userData.tub='bubble'
 rod([-1.66,1.28,0],[-1.66,1.78,0],.06,steel)
 rod([-1.66,1.78,0],[-1.36,1.7,0],.055,steel)
 for(const z of [-1,1])ball(-1.66,1.52,.24*z,.09,.09,.09,z<0?0xd65541:0x4e8fd0).userData.tub='knob'
 ball(.62,1.15,.18,.2,.14,.16,0xffd23f).userData.tub='duck'
 ball(.76,1.33,.18,.11,.11,.1,0xffd23f).userData.tub='duck'
 box(.88,1.31,.18,.1,.04,.08,0xf07a2c).userData.tub='duck'
 // Kitchen sink: a two-door base cabinet with a steel basin, tap, plates and soap.
 part('Sink')
 const sinkBlue=0x5f97ad
 box(0,.76,-.03,2.16,1.42,1.42,sinkBlue)
 for(const x of [-1,1]){
  box(.53*x,.74,.72,1.02,1.18,.07,0x86bccf).userData.sink=x<0?'left':'right'
  ball(.12*x,.95,.79,.06,.06,.05,ivory).userData.sink=x<0?'left':'right'
 }
 box(0,.07,.67,2.1,.14,.08,iron)
 box(0,1.53,0,2.26,.12,1.52,0xf3e7cf)
 box(-.3,1.595,.04,1.1,.02,.9,steel)
 box(-.3,1.6,.04,.94,.02,.74,0x50696a)
 rod([-.3,1.58,-.56],[-.3,2.12,-.56],.05,steel)
 rod([-.3,2.12,-.56],[-.3,2.02,-.18],.045,steel)
 for(const x of [-1,1])ball(-.3+.24*x,1.68,-.56,.075,.075,.075,x<0?0xd65541:0x4e8fd0).userData.sink='knob'
 for(let i=0;i<3;i++)cone(.66,1.63+i*.055,.12,.27,.23,.045,i===1?0xf3c27a:ivory,14).userData.sink='dish'
 cone(.78,1.73,-.38,.12,.11,.24,0xd65541).userData.sink='dish'
 cone(.34,1.76,-.52,.08,.09,.3,0x6fb35a).userData.sink='soap'
 cone(.34,1.95,-.52,.03,.04,.09,ivory).userData.sink='soap'
 // Bathroom washbasin on a pedestal, with a toothbrush cup and a bar of soap.
 part('Washbasin')
 const porcelain=0xfdf6ea
 cone(0,.06,-.12,.36,.42,.12,porcelain,14)
 cone(0,.66,-.12,.19,.27,1.12,porcelain,14)
 cone(0,1.3,0,.64,.36,.36,porcelain,18)
 cone(0,1.485,0,.54,.54,.02,0x9ccfd6,18)
 box(0,1.55,-.46,1.26,.2,.16,porcelain)
 rod([0,1.6,-.46],[0,1.86,-.46],.045,steel)
 rod([0,1.86,-.46],[0,1.78,-.2],.04,steel)
 for(const x of [-1,1])ball(.25*x,1.71,-.46,.065,.065,.065,x<0?0xd65541:0x4e8fd0).userData.basin='knob'
 cone(.46,1.76,-.44,.08,.065,.22,0x7fb8b0).userData.basin='cup'
 for(const [x,c] of [[-.02,0xf27fa0],[.03,0xffd23f]])rod([.46+x,1.78,-.44],[.46+x*3,2.02,-.44],.016,c).userData.basin='cup'
 box(-.44,1.68,-.44,.2,.07,.12,0xffb3c1).userData.basin='soap'
 // Front-loading washing machine. The round door faces the room.
 part('Washer')
 box(0,.84,0,1.44,1.56,1.32,0xf4efe4)
 box(0,.05,0,1.3,.1,1.2,iron)
 box(0,1.64,0,1.5,.08,1.38,0xd9e4e2)
 box(0,1.44,.68,1.36,.24,.05,0x7fb8b0)
 box(-.42,1.44,.71,.36,.13,.03,ivory)
 ball(.12,1.44,.71,.08,.08,.05,0xe2a446)
 box(.45,1.44,.71,.3,.11,.03,0x2f4858)
 cone(0,.76,.68,.52,.52,.06,steel).rotation.x=Math.PI/2
 cone(0,.76,.7,.4,.4,.05,0x2f4858).rotation.x=Math.PI/2
 for(const o of [cone(0,.76,.73,.47,.47,.05,0xd9e4e2),cone(0,.76,.745,.34,.34,.05,0x6fa9c4)]){o.rotation.x=Math.PI/2;o.userData.washer='door'}
 box(.4,.76,.79,.07,.2,.06,iron).userData.washer='door'
 // Kids room: two small beds with a headboard, pillow and turned-down cover.
 for(const [name,frame,cover,fold,dot] of [['Girl bed',0xf6b8cf,0xb58be0,0xffe3ef,0xffd36b],['Kid bed',0x4e8fd0,0x3f6f8f,0xffd36b,0xc9423a]]){
  part(name)
  box(0,.34,0,1.7,.3,3.46,frame)
  for(const x of [-.76,.76])for(const z of [-1.6,1.6])box(x,.2,z,.16,.4,.16,wood)
  box(0,.75,-1.68,1.76,1.3,.16,frame)
  for(const x of [-.8,.8])ball(x,1.46,-1.68,.13,.13,.13,dot)
  box(0,.48,1.68,1.76,.62,.14,frame)
  box(0,.57,0,1.56,.24,3.2,0xfff6e4)
  ball(0,.78,-1.2,.58,.14,.32,0xffffff)
  box(0,.64,.52,1.64,.2,2.1,cover)
  box(0,.72,-.5,1.66,.1,.34,fold)
  for(let i=0;i<5;i++)box(.5*Math.sin(i*2.4),.745,.95+.62*Math.cos(i*2.4),.18,.02,.18,dot)
 }
 // Tent with its flaps tied open to the front.
 part('Play tent')
 const canvasCloth=0xffd9a0,stripe=0xe47848
 box(0,.03,0,2.1,.05,1.9,0x8fc7d8)
 for(const x of [-1,1])for(const z of [-.88,.88])rod([x,.02,z],[-.1*x,2.45,-.1*z],.045,oak)
 function cloth(points,c){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals()
  return mesh(g,c,0,0,0)
 }
 const top=[0,2.25,0],foot=(x,z)=>[x,.05,z]
 cloth([top,foot(-.98,.86),foot(-.98,-.86)],canvasCloth);cloth([top,foot(.98,-.86),foot(.98,.86)],canvasCloth)
 cloth([top,foot(-.98,-.86),foot(.98,-.86)],stripe)
 for(const s of [-1,1])cloth([top,foot(s*.98,.86),foot(s*.62,.92)],stripe)
 box(0,2.62,0,.03,.3,.03,wood);box(.17,2.7,0,.34,.18,.02,0xc9423a)
 for(const [x,z,c] of [[-.5,-.4,0xb58be0],[.45,-.45,0x6fb35a]])ball(x,.17,z,.32,.13,.27,c)
 // Toy chest with a bear, a ball and a rocket peeking out.
 part('Toy chest')
 box(0,.38,0,1.6,.62,.98,0x6fb7b0);box(0,.05,0,1.5,.1,.9,wood)
 box(0,.42,.5,.3,.2,.04,0xffd36b)
 box(0,1.02,-.44,1.64,.78,.1,0x5a9c97).rotation.x=-.18
 ball(-.42,.86,.05,.24,.24,.22,0xb97a4a);for(const x of [-.58,-.26])ball(x,1.06,.03,.09,.09,.07,0xb97a4a)
 ball(-.42,.81,.25,.1,.08,.06,0xf0d2a8)
 ball(.12,.8,.08,.23,.23,.23,0xc9423a)
 cone(.52,.95,.02,.13,.15,.5,0xf4efe4);cone(.52,1.28,.02,.01,.14,.2,0xc9423a)
 // Rocking horse, facing +z.
 part('Rocking horse')
 for(const x of [-.3,.3])for(let i=0;i<5;i++){
  const z=-.7+i*.35;box(x,.09+.16*(z/.7)**2,z,.1,.1,.4,0xc9423a).rotation.x=-.42*z/.7
 }
 for(const x of [-.24,.24])for(const z of [-.36,.36])rod([x*1.2,.14,z*1.15],[x*.7,.7,z*.8],.065,oak)
 box(0,.8,0,.5,.36,1.05,oak);box(0,1,-.05,.52,.08,.5,0x4e8fd0)
 box(0,1.16,.5,.26,.62,.3,oak).rotation.x=.35
 box(0,1.5,.72,.28,.28,.52,oak)
 for(const x of [-.09,.09])box(x,1.7,.55,.07,.16,.06,oak)
 for(let i=0;i<4;i++)box(0,1.62-i*.17,.47-i*.06,.1,.18,.14,0xf4efe4)
 for(const x of [-.145,.145])box(x,1.55,.78,.02,.07,.07,iron)
 rod([-.34,1.32,.55],[.34,1.32,.55],.04,wood)
 box(0,.86,-.6,.1,.4,.12,0xf4efe4).rotation.x=.4
 // Loose building blocks on a small mat.
 part('Toy blocks')
 box(0,.02,0,1.15,.03,1,0x8fc7d8)
 for(const [x,y,z,c,r] of [[-.36,.14,.28,0xc9423a,.3],[-.1,.14,.36,0xffd36b,-.2],[.36,.14,.3,0x6fb35a,.5],[.4,.14,-.28,0x4e8fd0,.1],[-.4,.14,-.3,0xf58fb0,.7]])box(x,y,z,.22,.22,.22,c).rotation.y=r
 part('Coat rack')
 cone(0,.09,0,.43,.56,.18,wood)
 box(0,1.75,0,.12,3.44,.12,oak)
 for(const x of [-1,1])rod([0,2.34+x*.22,0],[.53*x,2.9+x*.22,0],.07,wood)
 cone(0,3.47,0,.59,.59,.09,0xf4bb67)
 cone(0,3.65,0,.29,.4,.32,0xe6a462)
 box(.42,2.04,0,.36,1.79,.34,0xce5456)
 box(.42,1.35,0,.37,.12,.35,ivory)
}
