"""Generates the fixture files used by the end-to-end tests."""
import os, random, zipfile
from PIL import Image, ImageDraw
import pillow_heif
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(__file__), 'fixtures')
os.makedirs(OUT, exist_ok=True)
random.seed(7)

def photo(w, h):
    img = Image.new('RGB', (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            px[x, y] = ((x * 255 // w + random.randint(0, 40)) % 256, (y * 255 // h + random.randint(0, 40)) % 256, ((x + y) * 255 // (w + h) + random.randint(0, 40)) % 256)
    return img

base = photo(1600, 1200)
base.save(f'{OUT}/photo.jpg', quality=95)
base.resize((800, 800)).save(f'{OUT}/graphic.png')
base.resize((1000, 700)).save(f'{OUT}/photo.webp', quality=90)
pillow_heif.register_heif_opener()
base.resize((1200, 900)).save(f'{OUT}/photo.heic', quality=80)
sq = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
d = ImageDraw.Draw(sq); d.ellipse([20, 20, 492, 492], fill=(79, 70, 229, 255)); d.rectangle([200, 200, 312, 312], fill=(255, 255, 255, 255))
sq.save(f'{OUT}/icon-square.png')
open(f'{OUT}/corrupt.jpg', 'wb').write(os.urandom(2048))
open(f'{OUT}/empty.jpg', 'wb').close()
open(f'{OUT}/notes.txt', 'w').write('hello zip\n')

for name, pages in (('a.pdf', 3), ('b.pdf', 2), ('c.pdf', 4)):
    c = canvas.Canvas(f'{OUT}/{name}', pagesize=A4)
    for i in range(pages):
        c.setFont('Helvetica-Bold', 48); c.drawString(100, 700, f'{name} page {i + 1}')
        c.showPage()
    c.save()

with zipfile.ZipFile(f'{OUT}/evil.zip', 'w') as z:
    z.writestr('good/readme.txt', 'safe')
    z.writestr('../evil.txt', 'bad')
    z.writestr('/abs.txt', 'bad')
print(sorted(os.listdir(OUT)))
