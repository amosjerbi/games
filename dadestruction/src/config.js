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
 aisleHalfWidth:2.1, debrisLimit:100,
 // Gaps on the shelves: the share of heights stocked, and how many metres before they change.
 stockedShare:.4, stockStretch:3.5
}

export const levels=[
 // stars: products to demolish for two, three, four and five stars. One is given for finishing.
 // duo: once called in, the girl runs beside Dad to the end of the aisle.
 {name:'Sugar Rush',type:'sugar',duo:true,freeBoost:true,colors:['#2f6fd6','#e2338a'],length:90,speed:5,stars:[40,70,100,130],fog:'#8fb4e4',hint:'Grab the bubble and plow together'},
 {name:'Coffee Shop',type:'coffee',colors:['#6b3418','#14594a'],length:90,speed:4.8,stars:[30,50,65,80],fog:'#f6e3c8',hint:'Go for the espresso machines'},
 {name:'Breakfast Rush',type:'food',categories:['CEREAL','DAIRY'],colors:['#da242d','#0076cd'],length:80,speed:4.6,stars:[60,95,130,155],fog:'#fff4df',hint:'Full shelves'},
 {name:'Sweet Cake',type:'bakery',colors:['#b8431f','#e08a2c'],length:90,speed:4.8,stars:[30,50,70,85],fog:'#ffe6c4',hint:'Burst the flour sacks'},
 {name:"Toys R' Now",type:'toys',colors:['#fb326b','#136dff'],length:100,speed:5,stars:[40,65,85,105],fog:'#ffe9f1',hint:'Smash toys and playsets'},
 {name:'Retro Game',type:'games',colors:['#5a22c8','#c01f77'],length:110,speed:5.2,stars:[15,25,35,45],fog:'#25125e',hint:'Hunt for golden arcades'},
 {name:'Electro Store',type:'tech',colors:['#075b63','#119ba5'],length:120,speed:5.4,stars:[15,25,32,40],fog:'#d7f2fb',hint:'Aim for laptops and phones'},
 {name:'TV Room',type:'tv',colors:['#3c1a80','#121859'],length:140,speed:6,stars:[15,20,28,35],fog:'#100e30',hint:'Break the glowing screens'}
]
