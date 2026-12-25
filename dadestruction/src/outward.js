import * as T from 'three'

const lead=new T.Vector3(),across=new T.Vector3(),front=new T.Vector3(),basis=new T.Matrix4(),turned=new T.Quaternion(),UP=new T.Vector3(0,1,0)
// Points a box along x,y, the way it flies, with its leading end towards the viewer.
// Boxes flying down lead with their base, so the label is never upside down.
// turn is a rotation around that line.
export function outward(target,x,y,turn=0,lean=.45){
 const flat=Math.hypot(x,y)||1
 lead.set(x/flat,y/flat,lean).normalize()
 if(y/flat<-.1)lead.negate()
 front.set(0,0,1).addScaledVector(lead,-lead.z).normalize()
 across.crossVectors(lead,front)
 target.setFromRotationMatrix(basis.makeBasis(across,lead,front))
 return target.multiply(turned.setFromAxisAngle(UP,turn))
}
