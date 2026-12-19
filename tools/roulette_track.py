"""Track a bright moving roulette ball in a calibrated image-plane annulus.

This is a descriptive, offline tracker for fixed-camera recordings. It abstains
when the signal is weak or ambiguous. Coordinates and rates are image-plane
quantities; the track cannot determine future winning pockets.
"""
import argparse
import json
import math
from pathlib import Path
import cv2
import numpy as np


def locate(gray, previous, mask, radius):
    """Find compact moving bright blobs; reject weak or ambiguous candidates."""
    diff=cv2.absdiff(gray,previous)
    hot=cv2.inRange(gray,170,255)
    hot=cv2.bitwise_and(hot,cv2.inRange(diff,25,255))
    hot=cv2.bitwise_and(hot,mask)
    hot=cv2.morphologyEx(hot,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    count,labels,stats,centers=cv2.connectedComponentsWithStats(hot)
    candidates=[]
    for i in range(1,count):
        x,y,w,h,area=stats[i]
        if area<max(3,radius*radius*.15) or area>radius*radius*5 or max(w,h)>radius*4 or min(w,h)<2:
            continue
        local=labels==i
        energy=float(diff[local].mean())
        aspect=min(w,h)/max(w,h)
        score=energy*aspect
        if score>25:
            candidates.append((score,centers[i].tolist()))
    candidates.sort(reverse=True)
    if not candidates or (len(candidates)>1 and candidates[1][0]>candidates[0][0]*.85):
        return None
    return candidates[0][1]


def track(video,output,cx,cy,rx,ry,band,radius,start,end,step):
    cap=cv2.VideoCapture(str(video));fps=cap.get(cv2.CAP_PROP_FPS)
    if not cap.isOpened() or not fps or min(rx,ry,band,radius,step)<=0:
        raise ValueError('Invalid video or calibration')
    width,height=int(cap.get(3)),int(cap.get(4))
    if not (0<=cx<width and 0<=cy<height):
        raise ValueError('Center outside image')
    y,x=np.mgrid[:height,:width]
    rho=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2)
    mask=(np.abs(rho-1)<=band).astype(np.uint8)*255
    cap.set(cv2.CAP_PROP_POS_MSEC,start*1000)
    previous=None;f=round(start*fps);frames=[];last_angle=None;last_t=None
    while end is None or f/fps<end:
        good,img=cap.read()
        if not good:break
        if f%step==0:
            gray=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY);objects=[]
            ball=locate(gray,previous,mask,radius) if previous is not None else None
            if ball:
                bx,by=ball;t=f/fps
                angle=math.atan2((by-cy)/ry,(bx-cx)/rx)
                rate=None
                if last_t is not None and t-last_t<=2*step/fps+1e-6:
                    delta=(angle-last_angle+math.pi)%(2*math.pi)-math.pi
                    rate=delta/(t-last_t)
                last_t,last_angle=t,angle
                objects=[{'id':1,'label':'ball','confidence':0.5,'box':[max(0,bx-radius),max(0,by-radius),min(width,bx+radius),min(height,by+radius)],'center':ball,'angular_rate_rad_s':rate,'angle_rad':angle}]
            else:
                last_t,last_angle=None,None
            frames.append({'time':f/fps,'objects':objects})
            previous=gray
        f+=1
    cap.release()
    data={'schema':1,'mode':'roulette','width':width,'height':height,'fps':fps,'step':step,'frames':frames,
          'calibration':{'cx':cx,'cy':cy,'rx':rx,'ry':ry,'band':band},'limitations':['Fixed-camera heuristic; confidence field is a detection flag, not a calibrated probability.','Track describes visible motion only. No winning pocket forecast.']}
    Path(output).write_text(json.dumps(data,allow_nan=False))
    print(sum(bool(f['objects']) for f in frames),'/',len(frames),'sampled frames with an unambiguous candidate')
    return data


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('video');p.add_argument('output')
    p.add_argument('--ellipse',nargs=4,type=float,required=True,metavar=('CX','CY','RX','RY'))
    p.add_argument('--band',type=float,default=.09);p.add_argument('--radius',type=float,default=8)
    p.add_argument('--start',type=float,default=0);p.add_argument('--end',type=float);p.add_argument('--step',type=int,default=1)
    a=p.parse_args()
    if a.start<0 or (a.end is not None and a.end<=a.start):p.error('Invalid time range')
    track(a.video,a.output,*a.ellipse,a.band,a.radius,a.start,a.end,a.step)
