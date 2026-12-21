"""Original Dock-based 2D choreography, no Pokémon art. Requires Pillow and FFmpeg."""
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import math,sys,subprocess
dock=Image.open(sys.argv[1]).convert('RGBA')
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
def clamp(t): return max(0,min(1,t))
def ease(t):
 t=clamp(t);return t*t*(3-2*t)
def fade(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
W=H=320
for dep in (True,False):
 mode='deposited' if dep else 'withdrawn';tone=(117,228,255) if dep else (136,254,199)
 p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size','320x320','-framerate','24','-i','-','-an','-c:v','libvpx-vp9','-crf','30','-b:v','0','-pix_fmt','yuva420p','-auto-alt-ref','0',str(out/f'pc-{mode}.webm')],stdin=subprocess.PIPE)
 for i in range(55):
  t=i/24
  layer=Image.new('RGBA',(W,H)); alpha=fade(t,0,.20,2.00,2.25)
  base=dock.resize((244,136),Image.Resampling.LANCZOS)
  base.putalpha(base.getchannel('A').point(lambda a:round(a*alpha)))
  layer.alpha_composite(base,(38,149))
  fx=Image.new('RGBA',(W,H));d=ImageDraw.Draw(fx);g=fade(t,.16,.44,1.78,2.16)
  def col(a):return tone+(round(clamp(a)*255),)
  for j in range(3):
   r=(t*1.2+j/3)%1; rx=30+76*r; ry=8+16*r
   d.ellipse((160-rx,218-ry,160+rx,218+ry),outline=col(g*(1-r)*.85),width=2)
  u=ease((t-.43)/1.28);travel=u if dep else 1-u; y=73+138*travel; orb=fade(t,.26,.48,1.67,2.02)
  pulse=math.exp(-((t-(1.62 if dep else .55))/.17)**2)
  d.polygon([(146,218),(174,218),(163,y),(157,y)],fill=col(g*.23))
  for j in range(16):
   phase=(t*.9+j*.381966)%1;theta=j*2.39996+t*1.5; rr=12+35*phase
   x=160+math.cos(theta)*rr;py=y+math.sin(theta)*rr
   d.rectangle((x,py,x+2,py+2),fill=col(orb*(1-phase)*.85))
  r=9+4*math.sin(math.pi*u);cx=160
  d.polygon([(cx,y-r),(cx+r,y),(cx,y+r),(cx-r,y)],fill=col(orb),outline=(234,255,249,round(orb*255)),width=2)
  d.ellipse((122,212,198,225),outline=col(pulse*.9),width=3)
  layer.alpha_composite(fx.filter(ImageFilter.GaussianBlur(4)));layer.alpha_composite(fx)
  p.stdin.write(layer.tobytes())
 p.stdin.close();assert p.wait()==0
