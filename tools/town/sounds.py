"""Pack the town's recordings into one file.  python sounds.py <folder with the unpacked OpenGameArt downloads>
See CREDITS.md for where each one comes from."""
import json, os, subprocess, sys
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); os.chdir(sys.argv[1])
SR=32000; R=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
st='x/step/Fantozzi-footsteps/ogg/Fantozzi-'; w='x/wat/'; c='x/cre/'; d='x/door/qubodup-DoorSet/ogg/qubodup-DoorOpen0'
G=dict(grass=([st+'Sand'+q+'.ogg' for q in('L1','R1','L2','R2')],.35),floor=([st+'Stone'+q+'.ogg' for q in('L1','R1','L2','R2')],.3),bark=([c+'barking_01.ogg',c+'barking_02.ogg'],.55),splash=([w+f'splash_{i}.ogg' for i in('02','08','14')],.6),pop=(['dl/pop1.wav','dl/pop3.wav'],.5),eat=([f'x/crunch/crunch.{i}.ogg' for i in(3,4,6)],.5),door=([d+'1.ogg',d+'4.ogg'],.6),birds=(['dl/birds-isaiah658_0.ogg'],.5),night=(['dl/crickets_1.mp3'],.35))
out=[np.zeros(int(.1*SR),np.float32)]; at=.1; J={}
for k,(fs,pk) in G.items():
    J[k]=[]
    for f in fs:
        a=R(f); big=np.abs(a).max(); i=np.nonzero(np.abs(a)>big*.02)[0]
        if k not in('birds','night'): a=a[max(0,i[0]-100):i[-1]+400]
        else:
            a=a[:int((18 if k=='birds' else 10.5)*SR)]; n=int(.6*SR); t=np.linspace(0,1,n); a[:n]=a[:n]*t+a[-n:]*(1-t); a=a[:-n]
        a=a*pk/big
        if k not in('birds','night'): m=min(len(a),500); a[-m:]*=np.linspace(1,0,m)
        J[k].append([round(at,3),round(len(a)/SR,3)]); g=int(.12*SR); out+=[a.astype(np.float32),np.zeros(g,np.float32)]; at+=(len(a)+g)/SR
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k',ROOT + '/public/town/audio/sounds.mp3'],input=np.concatenate(out).tobytes()); json.dump(J,open(ROOT + '/src/features/kids/town3d/sounds.json','w')); print(at,J)
