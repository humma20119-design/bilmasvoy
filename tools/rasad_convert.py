import os
import numpy as np
from PIL import Image
OUT = '/home/claude/bilmasvoy/public/app/img/rs'
os.makedirs(OUT, exist_ok=True)
for f in sorted(os.listdir('out')):
    im = np.array(Image.open(f'out/{f}').convert('RGBA')).astype(np.float32)
    if not f.startswith('floor'):
        a = im[..., 3]
        im[..., 3] = np.clip((a - 12) * 255 / 243, 0, 255)
    Image.fromarray(im.astype(np.uint8)).save(f'{OUT}/{f[:-4]}.webp', 'WEBP', quality=86, method=6)
print(len(os.listdir(OUT)), sum(os.path.getsize(f'{OUT}/{x}') for x in os.listdir(OUT)) // 1024, 'KB')
