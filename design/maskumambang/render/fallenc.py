import subprocess, numpy as np
from PIL import Image
from journey import grade, load
W,H=450,976
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-vf','scale=540:1172:flags=lanczos','-c:v','libx264','-preset','slow','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart','fall.mp4'],stdin=subprocess.PIPE)
for i in range(72): x=grade(load('f_fall',i),(i-72)/150%1,.30,(1,.24,.12),.55,.75); p.stdin.write((np.clip(x,0,1)**(1/2.2)*255+.5).astype(np.uint8).tobytes())
p.stdin.close(); p.wait()
