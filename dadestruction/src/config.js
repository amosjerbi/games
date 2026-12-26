export const config={
 family:{
  firstPickup:6, spacing:18, collectRadius:.72, lanes:[0,.82,-.82,0],
  girl:{seconds:3,entrance:.32,height:1.55,model:null},
  cat:{seconds:3,height:1.04,model:null,leaps:5,reach:.95},
  giant:{seconds:5,height:1.85,size:2.3},

 },
 musicVolume:.3, introSeconds:2.25, messageSeconds:2.2, chargeSeconds:.6, speedBlur:.068, streakSeconds:1.5,
 speed:4.6, lateralSpeed:5.6, dashSpeed:16, swipeDistance:28, reach:1.64,
 boostSpeed:7.8, shopperPenalty:35, boostDrain:24, boostFillPerShekel:.13, goldBoost:40, roundSeconds:180,
 aisleHalfWidth:2.1, debrisLimit:100
}

export const levels=[
 {name:'Breakfast Rush',type:'food',categories:['CEREAL','DAIRY'],colors:['#da242d','#0076cd'],length:80,speed:4.6,goal:3600,fog:'#fff4df',hint:'Full shelves'},
 {name:'Bakery Blitz',type:'bakery',colors:['#b8431f','#e08a2c'],length:90,speed:4.8,goal:5000,fog:'#ffe6c4',hint:'Burst the flour sacks'},
 {name:'Toy Parade',type:'toys',colors:['#fb326b','#136dff'],length:100,speed:5,goal:15000,fog:'#ffe9f1',hint:'Smash toys and playsets'},
 {name:'Pixel Palace',type:'games',colors:['#5a22c8','#c01f77'],length:110,speed:5.2,goal:110000,fog:'#25125e',hint:'Hunt for golden arcades'},
 {name:'Gadget Lab',type:'tech',colors:['#075b63','#119ba5'],length:120,speed:5.4,goal:170000,fog:'#d7f2fb',hint:'Aim for laptops and phones'},
 {name:'Screen Storm',type:'tv',colors:['#3c1a80','#121859'],length:140,speed:6,goal:300000,fog:'#100e30',hint:'Break the glowing screens'}
]
