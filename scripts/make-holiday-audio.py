"""Render three quiet, looping MP3s. Needs Python 3 and FFmpeg.
Bells: Jingle Bells, James Lord Pierpont (1857).
Night: Silent Night, Franz Xaver Gruber (1818).
Midnight: original melody. All three performances are synthesized here;
no sampled or copied recordings are used.
"""
from array import array
from math import exp, pi, sin
from pathlib import Path
import subprocess
import tempfile
import wave

RATE = 24000
OUT = Path(__file__).resolve().parents[1] / 'holiday-audio'
# (MIDI note, duration in beats); night uses compound time.
SONGS = {
    'bells': (112,
        [(64,1),(64,1),(64,2),(64,1),(64,1),(64,2),(64,1),(67,1),(60,1.5),(62,.5),(64,4),
         (65,1),(65,1),(65,1.5),(65,.5),(65,1),(64,1),(64,1),(64,.5),(64,.5),(64,1),
         (62,1),(62,1),(64,1),(62,2),(67,2),(64,1),(64,1),(64,2),(64,1),(64,1),(64,2),
         (64,1),(67,1),(60,1.5),(62,.5),(64,4),(65,1),(65,1),(65,1.5),(65,.5),
         (65,1),(64,1),(64,1),(64,.5),(64,.5),(67,1),(67,1),(65,1),(62,1),(60,4)],
         [48,48,48,48,53,48,55,55,48,48,48,48,53,53,55,48],4),
    'night': (108,
        [(67,1.5),(69,.5),(67,1),(64,3),(67,1.5),(69,.5),(67,1),(64,3),
         (74,2),(74,1),(71,3),(72,2),(72,1),(67,3),(69,2),(69,1),(72,1.5),(71,.5),(69,1),
         (67,1.5),(69,.5),(67,1),(64,3),(69,2),(69,1),(72,1.5),(71,.5),(69,1),
         (67,1.5),(69,.5),(67,1),(64,3),(74,2),(74,1),(77,1.5),(74,.5),(71,1),
         (72,3),(76,3),(72,1),(67,1),(64,1),(67,1.5),(65,.5),(62,1),(60,6)],
         [48,48,48,48,55,55,48,48,53,53,48,48,53,53,48,48,55,55,48,48,48,55,48,48],3),
    'midnight': (104,
        [(74,1),(78,1),(81,1),(83,1),(81,1.5),(78,.5),(76,1),(73,1),
         (74,1),(76,1),(78,1),(81,1),(79,2),(76,1),(73,1),(71,1),(74,1),(78,1),(81,1),
         (83,1.5),(81,.5),(78,1),(76,1),(74,1),(76,1),(78,1),(73,1),(74,3),(0,1)],
         [50,45,47,45,47,55,45,50],4),
}

def make(name, spec, wav):
    bpm, notes, roots, bar = spec
    beat = 60 / bpm
    length = sum(d for _, d in notes) * beat
    buf = [0.0] * round(RATE * length)
    def tone(offset, note, duration, volume, bell=True):
        if not note:
            return
        f = 440 * 2 ** ((note - 69) / 12)
        start = round(offset * RATE)
        for i in range(round(duration * RATE)):
            t = i / RATE
            # Mild attack; little decay for the soft arpeggio below the melody.
            env = min(t / .009, 1) * exp(-t / (.42 if bell else .75))
            v = sin(2*pi*f*t)
            if bell:
                v += .24 * sin(2*pi*2*f*t)*exp(-t/.16)
                v += .08 * sin(2*pi*3.01*f*t)*exp(-t/.10)
            buf[(start+i) % len(buf)] += v * env * volume
    pos = 0.0
    for note, duration in notes:
        tone(pos*beat, note, min(duration*beat+.25,1.45), .30)
        tone(pos*beat+.15, note, .45, .035)
        pos += duration
    for i, root in enumerate(roots):
        if i*bar >= pos:
            break
        for step, interval in enumerate([0,7,12,7][:bar]):
            tone((i*bar+step)*beat, root+interval, .75, .075 if step==0 else .058, False)
    pcm = array('h', (round(max(-1,min(1,x))*32767) for x in buf))
    with wave.open(str(wav), 'wb') as out:
        out.setparams((1,2,RATE,0,'NONE','not compressed'))
        out.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),
                    '-codec:a','libmp3lame','-b:a','64k',str(OUT/(name+'.mp3'))],check=True)

if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        for name, spec in SONGS.items():
            make(name, spec, Path(temp)/'track.wav')
