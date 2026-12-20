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
 part('Table')
 legs(1.29,.63)
 box(0,.92,0,3.12,.21,1.65,oak)
 box(0,1.035,0,.85,.03,1.66,0xfde9ae)
 cone(0,1.17,0,.48,.27,.27,0x499494)
 for(let i=0;i<5;i++)ball(Math.cos(i*1.3)*.24,1.36,Math.sin(i*1.3)*.24,.18,.18,.18,i%2?0xffac35:0xd55345)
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
 part('Coat rack')
 cone(0,.09,0,.43,.56,.18,wood)
 box(0,1.75,0,.12,3.44,.12,oak)
 for(const x of [-1,1])rod([0,2.34+x*.22,0],[.53*x,2.9+x*.22,0],.07,wood)
 cone(0,3.47,0,.59,.59,.09,0xf4bb67)
 cone(0,3.65,0,.29,.4,.32,0xe6a462)
 box(.42,2.04,0,.36,1.79,.34,0xce5456)
 box(.42,1.35,0,.37,.12,.35,ivory)
}
