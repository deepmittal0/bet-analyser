"""Optional, local YOLO ONNX tracking; outputs browser-importable detections.
No model weights bundled. Supports standard YOLOv8 COCO-style output and the
NHWC three-head distributional format used by AMD's quantized YOLOv8.
Object identities are local tracks, never biometric or automatic driver IDs.
"""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort


def iou(a, b):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[2], b[2]), min(a[3], b[3])
    cross = max(0, x2-x1)*max(0, y2-y1)
    area = (a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])
    return cross/max(area-cross, 1e-9)


class Tracker:
    def __init__(self, max_gap=3):
        self.tracks = {}
        self.next_id = 1
        self.max_gap = max_gap

    def update(self, detections, t):
        self.tracks = {k: v for k, v in self.tracks.items() if t-v['time'] <= self.max_gap}
        used = set()
        result = []
        for item in sorted(detections, key=lambda v: -v['confidence']):
            box = item['box']
            candidates = [(iou(box, v['box']), k) for k, v in self.tracks.items()
                          if k not in used and v['label'] == item['label']]
            best, track_id = max(candidates, default=(0, 0))
            if best < .2:
                track_id = self.next_id
                self.next_id += 1
            used.add(track_id)
            old = self.tracks.get(track_id)
            center = [(box[0]+box[2])/2, (box[1]+box[3])/2]
            speed = None
            if old and t > old['time']:
                speed = math.dist(center, old['center'])/(t-old['time'])
            item = {**item, 'id': track_id, 'center': center, 'pixels_per_second': speed}
            self.tracks[track_id] = {**item, 'time': t}
            result.append(item)
        return result


class Detector:
    def __init__(self, model, classes, threshold=.35):
        options = ort.SessionOptions()
        options.intra_op_num_threads = 4
        self.session = ort.InferenceSession(str(model), options, providers=['CPUExecutionProvider'])
        self.input = self.session.get_inputs()[0]
        if len(self.input.shape) != 4:
            raise ValueError('Expected four-dimensional input')
        self.nhwc = self.input.shape[-1] == 3
        dims = self.input.shape[1:3] if self.nhwc else self.input.shape[2:4]
        self.height, self.width = [v if isinstance(v, int) else 640 for v in dims]
        self.classes = classes
        self.threshold = threshold

    def detect(self, frame):
        h, w = frame.shape[:2]
        scale = min(self.height/h, self.width/w)
        rh, rw = round(h*scale), round(w*scale)
        px, py = (self.width-rw)//2, (self.height-rh)//2
        image = np.full((self.height, self.width, 3), 114, np.uint8)
        image[py:py+rh, px:px+rw] = cv2.resize(frame, (rw, rh))[:, :, ::-1]
        arr = image.astype(np.float32)/255
        if not self.nhwc:
            arr = arr.transpose(2, 0, 1)
        out = self.session.run(None, {self.input.name: arr[None]})
        raw = []
        if len(out) == 3 and all(o.ndim == 4 and o.shape[-1] > 64 for o in out):
            for o in out:
                p = o[0]
                stride = self.width/p.shape[1]
                for cls in self.classes:
                    if 64+cls >= p.shape[-1]:
                        continue
                    score = 1/(1+np.exp(-np.clip(p[:, :, 64+cls], -40, 40)))
                    for yy, xx in zip(*np.where(score >= self.threshold)):
                        a = p[yy, xx, :64].reshape(4, 16)
                        a = np.exp(a-a.max(1, keepdims=True))
                        l, top, r, b = a@np.arange(16)/a.sum(1)
                        raw.append(((xx+.5-l)*stride, (yy+.5-top)*stride,
                                    (xx+.5+r)*stride, (yy+.5+b)*stride, cls, float(score[yy, xx])))
        elif len(out) == 1 and out[0].ndim == 3:
            p = out[0][0]
            if p.shape[0] < p.shape[1]:
                p = p.T
            for cls in self.classes:
                if cls+4 >= p.shape[1]:
                    continue
                for cx, cy, bw, bh, confidence in p[p[:, cls+4] >= self.threshold][:, [0, 1, 2, 3, cls+4]]:
                    raw.append((cx-bw/2, cy-bh/2, cx+bw/2, cy+bh/2, cls, float(confidence)))
        else:
            raise ValueError('Unsupported ONNX outputs; export raw YOLOv8 detection model without NMS')
        result = []
        for cls, label in self.classes.items():
            items = [r for r in raw if r[4] == cls]
            boxes, scores = [], []
            for x1, y1, x2, y2, _, confidence in items:
                x1, x2 = np.clip([(x1-px)/scale, (x2-px)/scale], 0, w)
                y1, y2 = np.clip([(y1-py)/scale, (y2-py)/scale], 0, h)
                boxes.append([float(x1), float(y1), float(x2-x1), float(y2-y1)])
                scores.append(confidence)
            if not boxes:
                continue
            for j in np.asarray(cv2.dnn.NMSBoxes(boxes, scores, self.threshold, .45)).reshape(-1):
                x, y, bw, bh = boxes[j]
                if bw > 1 and bh > 1:
                    result.append({'box': [x, y, x+bw, y+bh], 'label': label, 'confidence': scores[j]})
        return result


def vision(video, output, model, mode, step=3, start=0, end=None, threshold=.35, classes=None, crop=None):
    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS)
    if not cap.isOpened() or not fps or fps <= 0:
        raise ValueError('Video cannot be opened or has invalid frame rate')
    cap.set(cv2.CAP_PROP_POS_MSEC, start*1000)
    full_w, full_h = int(cap.get(3)), int(cap.get(4))
    x, y, w, h = crop or (0, 0, full_w, full_h)
    if min(x, y) < 0 or w <= 0 or h <= 0 or x+w > full_w or y+h > full_h:
        raise ValueError('Crop outside video')
    labels = classes or ({0:'person', 32:'sports ball'} if mode=='football' else {2:'car'})
    detector = Detector(model, labels, threshold)
    tracker = Tracker(max_gap=max(.3, 3*step/fps))
    frames = []
    f = round(start*fps)
    while end is None or f/fps < end:
        ok, frame = cap.read()
        if not ok:
            break
        if f % step == 0:
            t = f/fps
            detections = detector.detect(frame[y:y+h, x:x+w])
            for item in detections:
                a,b,c,d = item['box']
                item['box'] = [a+x,b+y,c+x,d+y]
            objects = tracker.update(detections,t)
            frames.append({'time':t,'objects':objects})
        f += 1
    cap.release()
    data = {'schema':1,'mode':mode,'width':full_w,'height':full_h,'fps':fps,'step':step,'frames':frames,
            'limitations':['Image-plane motion only; camera movement and identity swaps possible.',
                           'No physical speed without calibration; assign team/driver labels using trusted metadata.']}
    Path(output).write_text(json.dumps(data,allow_nan=False),encoding='utf-8')
    return data


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('video',type=Path);p.add_argument('output',type=Path)
    p.add_argument('--model',required=True,type=Path);p.add_argument('--mode',choices=['football','f1','roulette'],required=True)
    p.add_argument('--step',type=int,default=3);p.add_argument('--start',type=float,default=0);p.add_argument('--end',type=float)
    p.add_argument('--threshold',type=float,default=.35);p.add_argument('--crop',nargs=4,type=int)
    p.add_argument('--classes',help='JSON class mapping, e.g. {"0":"ball"} for custom roulette detector')
    a=p.parse_args()
    if a.step < 1 or a.start < 0 or (a.end is not None and a.end<=a.start) or not 0<a.threshold<1:
        p.error('Invalid sampling range or threshold')
    if a.mode=='roulette' and not a.classes:
        p.error('Roulette requires a custom ball/pocket detector and --classes')
    labels={int(k):str(v) for k,v in json.loads(a.classes).items()} if a.classes else None
    data=vision(a.video,a.output,a.model,a.mode,a.step,a.start,a.end,a.threshold,labels,a.crop)
    print(len(data['frames']),'frames;',sum(len(f['objects']) for f in data['frames']),'detections')


if __name__=='__main__':
    main()
