"""Original 75 bpm pentatonic score and foley. No audio samples required.
The recorded walk resolves into the same jets tune and bell as the live app.
Run with Python >=3.10, numpy and scipy. Output is 48 kHz stereo PCM.
"""
import json
from pathlib import Path
import sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
root=Path(__file__).resolve().parents[1]
frames=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root.parent/'scratch/film'
meta=json.loads((frames/'timeline.json').read_text(encoding='utf-8'))
cuts=np.r_[0,np.cumsum([d for label,d,sky,place in meta['seq']])]
seconds=cuts[-1]
rate=48000
N=round(rate*seconds)
rand=np.random.default_rng(3777712)
pi=np.pi
def clock(sec):
    return np.arange(round(sec*rate),dtype='f8')*(1./rate)
def sound(start,y,pan=0,bus=None):
    if bus is None:bus=music
    i=round(start*rate)
    if i>=N:return
    end=min(i+len(y),N)
    a=(pan+1.)*pi/4.
    bus[i:end,0]+=np.cos(a)*y[:end-i]
    bus[i:end,1]+=np.sin(a)*y[:end-i]
def noise(n,lo,hi):
    bands=butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos')
    z=sosfilt(bands,rand.standard_normal(n))
    return z/np.std(z)
def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)
def gate(t,start,end,f):
    return smooth((t-start)/f)*smooth((end-t)/f)
music=np.zeros((N,2),'f8')
scene=np.zeros_like(music)
def hz(n):
    return 293.664768*2.**(n/12.)
def qin(time,n,amp=.10,pan=.06,harmonic=False):
    # Inharmonic plucked string with pitch settling, finger motion and a wood transient.
    f=hz(n)
    t=clock(4.2)
    phase=2*pi*f*(t+.00034*(1.-np.exp(-t*24.))+.000069*np.sin(2*pi*4.8*t)*smooth(t*1.9))
    gain=(1.-np.exp(-t*480))*np.exp(-t*(1.49+f*.00083))
    pluck=np.zeros_like(t)
    for k,a in enumerate([1.,.335,.184,.091,.051,.014,.036],1):
        a*=.46 if harmonic and k==1 else 1.
        pluck+=a*np.sin(phase*k*(1.+.000075*k*k)+.061*k)*np.exp(-t*(k-1)*.89)
    pluck+=.084*np.sin(phase*1.004+.1)
    pluck+=noise(len(t),680,4900)*.144*np.exp(-73*t)
    pluck+=np.sin(2*pi*129*t)*.18*np.exp(-27*t)
    sound(time,amp*gain*pluck,pan)
def flute(time,n,dur,amp=.052,pan=-.2,bend=0):
    t=clock(dur)
    f=hz(n)
    breath=noise(len(t),1120,6680)
    lift=(2**(bend/12.)-1.)*smooth((t-dur*.6)/(.31*dur))
    freq=f*(1.+lift-.016*np.exp(-18*t)+.0029*np.sin(2*pi*(4.98*t+.16*t*t)))
    phase=np.cumsum(freq*(2*pi/rate))
    y=np.sin(phase)+.141*np.sin(phase*2.)+.031*np.sin(phase*3.+.1)+breath*.055
    env=gate(t,0,dur,min(.165,dur*.27))*(.79+.16*np.sin(t*4.18)+.057*np.sin(t*31.3))
    sound(time,amp*y*env,pan)
# Six two-bar phrases, alternating lower-string answers and bamboo flute.
for measure,chord in enumerate([
    (-12,-5,0),(-15,-8,-3),(-17,-10,-5),(-12,-5,4),
    (-20,-13,-8),(-15,-8,-3),(-17,-10,-5),(-12,-5,0),
    (-15,-8,-3),(-17,-10,-5),(-20,-13,-8),(-17,-10,-5)
]):
    s=.14+3.2*measure
    for j,n in enumerate(chord):
        qin(s+[0,.798,1.607][j],n,[.131,.082,.053][j],[-.24,-.41,-.25][j],j==2)
    if measure%3!=2:qin(s+2.409,chord[1],.042,-.36)
phrases=[
    [(0,4),(.48,7),(1,9),(2,7),(3.5,4),(4,2),(5.52,0),(6,4),(7,2)],
    [(0,0),(1.5,4),(2,2),(3,0),(4,-3),(6,-5),(6.5,-3),(7,0)],
    [(0,2),(1,4),(1.5,7),(2,9),(3.5,7),(4,12),(5.5,9),(6,7)],
    [(0,4),(.52,2),(1,0),(3,4),(3.46,7),(4,9),(6,7),(7,4)],
    [(0,7),(.5,9),(1,12),(3,14),(3.5,12),(4,9),(5,7),(6,4)],
    [(0,4),(1,7),(2,9),(3,7),(4,4),(5.5,2),(6,0)]
]
for m,phrase in enumerate(phrases):
    for j,(beat,n) in enumerate(phrase):
        level=.093 if m not in (1,3,5) else .054
        qin(.32+m*6.4+.8*beat,n,level*(.78+.19*np.cos(beat*1.61)),.216+.16*np.sin(j*.8))
for tm,n,d,b in [
    (6.74,7,1.52,2),(8.29,4,.79,0),(9.08,2,.63,0),(9.73,0,1.78,0),
    (11.62,2,1.082,2),(17.81,12,1.71,2),(19.58,9,.68,0),(20.34,7,1.5,0),
    (21.85,4,.87,-2),(22.8,0,1.82,0),(26.29,7,2.12,2),(28.52,12,1.34,0),
    (30.02,9,1.37,0),(32.27,7,1.31,0),(33.65,4,.772,0),(34.45,2,1.28,2),
    (35.78,0,1.788,0)
]:flute(tm,n,d,.046,-.04,b)
def fountain_note(t,n):
    x=clock(1.48)
    phase=2*pi*hz(n)*(x+.00055*(1.-np.exp(-11*x)))
    env=(1-np.exp(-120*x))*np.exp(-4.7*x)
    sound(t,.138*env*(np.sin(phase)+.27*np.sin(phase*2)*np.exp(-4*x)+.11*np.sin(phase*3)*np.exp(-7*x)),.43*np.sin(t*1.5))
# Index 43 of the in-game sequencer matches the take at 17.25 seconds.
tune=[0,4,7,9,7,4,2,4,7,9,12,14,12,9,7,4,2,4,9,7,4,2,0,-3,0,4,7,9,12,7,4,2]
for beat in range(43,55):
    start=cuts[10]+max(0,beat*.4-17.25)
    fountain_note(start,tune[beat%32])
    if beat%4==0:qin(start,[0,-3,-5,-8,0,-3,-10,-5][(beat//4)%8]-12,.137,-.23)
# Low resonant bronze bell after the jet sequence.
t=clock(5.3)
for k,amp in [(.5,.055),(1,.117),(1.006,.054),(1.51,.082),(2.05,.04),(2.71,.027),(3.16,.016),(4.31,.012)]:
    env=smooth(t/.031)*np.exp(-t*(.42+.21*k))
    sound(cuts[11]+.036,amp*env*np.sin(2*pi*k*(176*t+.126*(1-np.exp(-16*t)))),.059*k)
# A modest stereo tail, with a gap before the first reflection.
for ch in range(2):
    t=clock(1.88)
    ir=noise(len(t),180,4880)*np.exp(-3.43*t)*smooth((t-.022)*67)
    ir*=.283/np.linalg.norm(ir)
    music[:,ch]+=fftconvolve(music[:,ch],ir)[:N]
# Outdoor sound design.
t=np.arange(N)*(1./rate)
for ch in range(2):
    scene[:,ch]+=noise(N,102,432)*(.0031+.0018*np.sin(t*1.4+ch))
    scene[:,ch]+=noise(N,506,1710)*(.0026+.0014*np.cos(t*2.83-ch))
    scene[:,ch]+=noise(N,2550,5554)*.0013
    scene[:,ch]+=noise(N,618,7040)*.016*gate(t,cuts[10]-.36,cuts[11]+.22,.53)
def chirp(start,f,pan):
    for k in range(3):
        x=clock(.243)
        u=x/.243
        phase=2*pi*f*(1.+k*.033)*(x+.0053*np.sin(2*pi*u*1.08)+.051*x*u)
        env=np.sin(pi*u)**1.56
        sound(start+k*.306,.0093*(1.-.213*k)*env*(np.sin(phase)+.22*np.sin(phase*2)),pan,scene)
for s,f,p in [(1.46,1588,-.53),(3.05,2357,.45),(12.15,1822,.54),(17.51,1641,-.48),(21.67,2083,-.53),(27.34,1640,.44),(36.05,1553,.3)]:
    chirp(s,f,p)
for start,stop,step,wood in [(4.64,7.94,.479,True),(15.66,19.98,.337,False)]:
    for j,s in enumerate(np.arange(start,stop,step)):
        x=clock(.27)
        y=smooth(x/.009)*np.exp(-x*26)*(noise(len(x),116,474)+.43*noise(len(x),978,3384))
        if wood:y+=.61*np.sin(692*x)*smooth(x/.003)*np.exp(-x*28)
        sound(s,(.023 if wood else .014)*y,.14*(-1)**j,scene)
for j,s in enumerate([.19,2.42,8.16,9.82,11.01,23,24.1,25.2,30,31.54,33.08,35.85,43.15,44.61,45.94]):
    x=clock(1.328)
    env=smooth(x/.275)*np.exp(-x*2.74)
    water=env*(noise(len(x),215,1010)+.436*noise(len(x),1450,4160))
    if 22<s<26:
        for a in [.031,.138,.243]:
            y=np.maximum(0,x-a)
            water+=.62*np.sin(2*pi*(611*y+1336*y*y))*smooth(y/.001)*np.exp(-y*59)
    sound(s,.033*water,.61*np.cos(j*2.32),scene)
out=music+scene
out*=gate(t,0,seconds,.79)[:,None]
out*=smooth((seconds-t)/1.47)[:,None]
out*=.867/np.max(abs(out))
wavfile.write(frames/'score.wav',rate,np.rint(out*32767.).astype(np.int16))
print('Score length',seconds,'s / RMS',20*np.log10(np.mean(out*out)**.5),'dBFS')
