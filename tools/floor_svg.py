# Генератор изометрической схемы 4 этажа ЦЭМ (условная планировка).
import math
C, S, K = math.cos(math.pi/6), 0.5, 13.0
OX, OY = 36*C*K + 20, 60
def P(x, y, z=0):
    return ((x - y)*C*K + OX, (x + y)*S*K - z*K + OY)
def pts(seq): return " ".join(f"{a:.1f},{b:.1f}" for a, b in seq)
def poly(ps, cls, extra=""): return f'<polygon class="{cls}" points="{pts(ps)}"{extra}/>'

W, D = 60, 36
out = []
# --- перекрытие (плита) и этажи ниже (пунктир)
for k, dz in enumerate((-6,)):
    out.append(poly([P(0,0,dz),P(W,0,dz),P(W,D,dz),P(0,D,dz)], "fp-ghost"))
out.append(poly([P(0,D,0),P(W,D,0),P(W,D,-1.2),P(0,D,-1.2)], "fp-side"))
out.append(poly([P(W,0,0),P(W,D,0),P(W,D,-1.2),P(W,0,-1.2)], "fp-side fp-side--dark"))
out.append(poly([P(0,0),P(W,0),P(W,D),P(0,D)], "fp-slab"))

zones = {
  "clinic": (0,0,26,15), "center-a": (26,0,43,15), "center-b": (43,0,60,15),
  "cafe": (0,21,15,36), "lounge": (15,21,27,36), "lifts": (27,21,41,36), "kids": (41,21,60,36),
}
active = {"clinic","cafe","lounge","kids"}
def zone_floor(name):
    x1,y1,x2,y2 = zones[name]
    return poly([P(x1,y1),P(x2,y1),P(x2,y2),P(x1,y2)], f"fp-zone fp-zone--{name}")

# --- стены: (x1,y1,x2,y2,h)
walls = []
def wall(x1,y1,x2,y2,h=1.4): walls.append((x1,y1,x2,y2,h))
wall(0,0,W,0,2.6); wall(0,0,0,D,2.6)
for a,b in ((0,10),(16,26),(26,32),(37,43),(43,49),(54,60)): wall(a,15,b,15)
wall(26,0,26,15); wall(43,0,43,15)
for i in range(5):
    a = i*5.2
    wall(a+5.2,0,a+5.2,6.5,1.4) if i < 4 else None
    wall(a,6.5,a+3.6,6.5); 
wall(0,21,3,21); wall(12,21,15,21); wall(15,21,15,24)
wall(41,21,46,21); wall(53,21,60,21)
# центры ЦЭМ: внутренние перегородки
for x in (31,35,39): wall(x,0,x,7)
wall(26,7,43,7)
for x in (47.5,52,56.5): wall(x,0,x,7)
wall(43,7,60,7)

def wall_poly(x1,y1,x2,y2,h):
    return poly([P(x1,y1,0),P(x2,y2,0),P(x2,y2,h),P(x1,y1,h)], "fp-wall")
def box(x1,y1,x2,y2,h,cls="fp-furn"):
    top = poly([P(x1,y1,h),P(x2,y1,h),P(x2,y2,h),P(x1,y2,h)], cls+" fp-top")
    f1 = poly([P(x1,y2,0),P(x2,y2,0),P(x2,y2,h),P(x1,y2,h)], cls)
    f2 = poly([P(x2,y1,0),P(x2,y2,0),P(x2,y2,h),P(x2,y1,h)], cls+" fp-shade")
    return f1+f2+top
def ellipse(x,y,r,z,cls="fp-furn fp-top"):
    cx,cy = P(x,y,z)
    return f'<ellipse class="{cls}" cx="{cx:.1f}" cy="{cy:.1f}" rx="{r*K*1.2247:.1f}" ry="{r*K*0.7071:.1f}"/>'
def table(x,y):
    a=P(x,y,0); b=P(x,y,.75)
    return f'<line class="fp-line" x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}"/>' + ellipse(x,y,.8,.75)
def plant(x,y):
    return box(x-.4,y-.4,x+.4,y+.4,.5) + ellipse(x,y,.7,1.3,"fp-plant")

items = []  # (depth, svg)
def add(depth, s): items.append((depth, s))
for (x1,y1,x2,y2,h) in walls:
    add((x1+x2)/2+(y1+y2)/2 - .01, wall_poly(x1,y1,x2,y2,h))
# лифтовой холл — крышка блока
# мебель
furn = []
furn.append(((20,23),(11,12.4),.95))   # ресепшен
furn.append(((2,8),(11.6,13),.7))       # диван ожидания
furn.append(((1,10),(22.2,23.4),1.0))  # стойка кафе
furn.append(((16.5,22.5),(33.2,34.6),.7)); furn.append(((23.4,24.8),(24.5,30.5),.7))  # диваны
furn.append(((18.5,21.5),(27.5,29.5),.4))  # столик
furn.append(((44,47),(31,34),.5)); furn.append(((48,51),(31,34),.9)); furn.append(((52,55),(31,34),1.3))  # детские модули-ступени
for (x1,x2),(y1,y2),h in furn: add(x2+y2, box(x1,y1,x2,y2,h))
# лифтовой узел и лестница — объёмы
add(35+36, box(27,21,35,36,2.6,"fp-core"))
stairs = box(35,21,41,36,2.6,"fp-core")
for i in range(1,10):
    yy = 22+i*1.4
    a=P(35.6,yy,2.6); b=P(40.4,yy,2.6)
    stairs += f'<line class="fp-line fp-line--thin" x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}"/>'
add(41+36, stairs)
for (x,y) in ((4,27),(8.5,30.5),(12,26.5),(4,32.5),(11,33)): add(x+y+.8, table(x,y))
for (x,y) in ((14,14),(25,14),(16,35),(59,22),(42,35)): add(x+y+.4, plant(x,y))
for (x,y) in ((57,26),(57.5,29.5)): add(x+y+.8, ellipse(x,y,1.1,.3,"fp-furn fp-top"))  # пуфы

body = "".join(s for _, s in sorted(items, key=lambda t: t[0]))

# --- маршрут от лифтов к клинике
route = [P(31,20.2),P(31,18),P(13,18),P(13,15.4)]
route_svg = f'<polyline class="fp-route" points="{pts(route)}"/>'
# --- кабинеты клиники: тонкая разметка пола
grid = []

# --- метки (пины)
pins = [("clinic","01",13,9.5),("cafe","02",7,28.5),("lounge","03",21,30),("kids","04",50,27)]
def pin(name,num,x,y):
    b=P(x,y,0); t=P(x,y,4.6)
    big = name=="clinic"
    r = 15 if big else 12
    s = f'<g class="fp-pin fp-pin--{name}" data-floor-zone="{name}">'
    s += f'<ellipse class="fp-pin__base" cx="{b[0]:.1f}" cy="{b[1]:.1f}" rx="9" ry="5"/>'
    s += f'<line class="fp-pin__stem" x1="{b[0]:.1f}" y1="{b[1]:.1f}" x2="{t[0]:.1f}" y2="{t[1]+r:.1f}"/>'
    s += f'<circle class="fp-pin__dot" cx="{t[0]:.1f}" cy="{t[1]:.1f}" r="{r}"/>'
    s += f'<text class="fp-pin__num" x="{t[0]:.1f}" y="{t[1]+4:.1f}" text-anchor="middle">{num}</text>'
    if big:
        s += f'<g class="fp-pin__label"><rect x="{t[0]+22:.1f}" y="{t[1]-15:.1f}" width="150" height="30" rx="15"/><text x="{t[0]+97:.1f}" y="{t[1]+4.5:.1f}" text-anchor="middle">ТРИ ПОКОЛЕНИЯ</text></g>'
    return s + "</g>"
pins_svg = "".join(pin(*p) for p in pins)

# подписи без номеров
def tag(text,x,y,z=3.2):
    t=P(x,y,z)
    return f'<text class="fp-caption" x="{t[0]:.1f}" y="{t[1]:.1f}" text-anchor="middle">{text}</text>'
captions = tag("Лифты",31,28.5,2.6) + tag("Лестница",38,28.5,2.6) + tag("Центр ЦЭМ",34.5,11,2.2) + tag("Центр ЦЭМ",51.5,11,2.2)

zone_svg = "".join(f'<g class="fp-area" data-floor-zone="{n}">{zone_floor(n)}</g>' if n in active else zone_floor(n) for n in zones)

xs=[P(x,y,z)[0] for x in (0,W) for y in (0,D) for z in (0,-6,2.6)]
ys=[P(x,y,z)[1] for x in (0,W) for y in (0,D) for z in (0,-6,2.6)]
# по горизонтали — вплотную к рисунку (+пол-линии), чтобы схема касалась линий сетки
vb=(min(xs)-0.6, min(ys)-40, max(xs)-min(xs)+1.2, max(ys)-min(ys)+50)
svg = (f'<svg class="floor-plan__svg" viewBox="{vb[0]:.1f} {vb[1]:.0f} {vb[2]:.0f} {vb[3]:.0f}" role="img" '
       f'aria-label="Схема 4 этажа ЦЭМ: клиника «Три поколения», кафе, зона отдыха и детская зона">'
       + "".join(out) + zone_svg + route_svg + body + captions + pins_svg + "</svg>")
print(svg)
