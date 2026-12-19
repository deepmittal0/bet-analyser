"""Synthetic tests for local geometry, continuity and abstention."""
import sys
import unittest
from pathlib import Path
import cv2
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from vision import Tracker,iou
from roulette_track import locate

class VisionTests(unittest.TestCase):
    def test_overlap_and_track(self):
        self.assertAlmostEqual(iou([0,0,10,10],[5,0,15,10]),1/3)
        t=Tracker(max_gap=1)
        one=t.update([{'box':[0,0,20,20],'label':'person','confidence':.9}],0)[0]
        two=t.update([{'box':[2,0,22,20],'label':'person','confidence':.9}],.5)[0]
        self.assertEqual(one['id'],two['id'])
        self.assertAlmostEqual(two['pixels_per_second'],4)
        three=t.update([{'box':[2,0,22,20],'label':'person','confidence':.9}],3)[0]
        self.assertNotEqual(three['id'],two['id'])

    def test_ball_abstains_or_finds(self):
        prev=np.zeros((100,100),np.uint8)
        gray=prev.copy();cv2.circle(gray,(50,25),5,255,-1)
        mask=np.full_like(gray,255)
        self.assertIsNone(locate(prev,prev,mask,5))
        pos=locate(gray,prev,mask,5)
        self.assertLess(abs(pos[0]-50)+abs(pos[1]-25),1)
        cv2.circle(gray,(25,50),5,255,-1)
        self.assertIsNone(locate(gray,prev,mask,5))

if __name__=='__main__':unittest.main()
