import test from "node:test";
import assert from "node:assert/strict";
import { GARMENTS, garmentFor } from "../try-on/garments";
import { analysePose, DEFAULT_ADJUSTMENT, garmentTransform, type Landmark } from "../try-on/geometry";
import { imageDimensions, validDimensions } from "../try-on/image";
function landmarks():Landmark[]{
  const points:Landmark[]=Array.from({length:33},()=>({x:.5,y:.5,visibility:.99}));
  points[11]={x:.35,y:.3,visibility:.99};points[12]={x:.65,y:.3,visibility:.98};
  points[23]={x:.4,y:.65,visibility:.97};points[24]={x:.6,y:.65,visibility:.96};
  return points;
}
test("real image-pixel geometry, orientation and manual offsets",()=>{
  const pose=analysePose(landmarks(),800,1000);assert.ok(pose);
  assert.ok(Math.abs(pose.shoulderWidth-240)<1e-6);
  assert.ok(Math.abs(pose.hipWidth-160)<1e-6);
  assert.equal(pose.torsoHeight,350);
  for(const g of GARMENTS){
    const fit=garmentTransform(pose,g,DEFAULT_ADJUSTMENT);
    assert.equal(fit.x,400);assert.equal(fit.y,300);
    assert.ok(Math.abs(fit.scaleX*210-240)<1e-6);
    assert.ok(Math.abs(fit.scaleY*270-350)<1e-6);
    assert.equal(fit.rotation,0);
    const manual=garmentTransform(pose,g,{x:.5,y:-.25,scale:1.2,rotation:15});
    assert.ok(Math.abs(manual.x-520)<1e-6);assert.ok(Math.abs(manual.y-240)<1e-6);
    assert.ok(Math.abs(manual.rotation-Math.PI/12)<1e-6);
  }
  assert.equal(new Set(GARMENTS.map(g=>g.category)).size,5);
  assert.equal(garmentFor("demo-33"),undefined);
});
test("reject incomplete, cropped, side-on and low-confidence torso",()=>{
  assert.equal(analysePose([],800,1000),null);
  const a=landmarks();a[23].visibility=.1;assert.equal(analysePose(a,800,1000),null);
  const b=landmarks();b[24].y=1.1;assert.equal(analysePose(b,800,1000),null);
  const d=landmarks();d[12].x=.351;assert.equal(analysePose(d,800,1000),null);
  const e=landmarks();e[11].x=NaN;assert.equal(analysePose(e,800,1000),null);
});
test("bounds and image headers reject untrusted input before decode",()=>{
  assert.equal(validDimensions(200,200),true);assert.equal(validDimensions(8192,8192),false);
  assert.equal(validDimensions(199,400),false);
  assert.equal(imageDimensions(new ArrayBuffer(64)),null);
  const webp=new Uint8Array(30);webp.set([82,73,70,70],0);webp.set([87,69,66,80],8);webp.set([86,80,56,88],12);webp[24]=255;webp[27]=255;
  assert.deepEqual(imageDimensions(webp.buffer),[256,256]);webp[20]=2;assert.equal(imageDimensions(webp.buffer),null);
});
