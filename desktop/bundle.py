import re, base64, os, sys
W = sys.argv[1]; out = sys.argv[2]
def b64(p, mime): return 'data:%s;base64,%s' % (mime, base64.b64encode(open(os.path.join(W, p), 'rb').read()).decode())
MIME = {'.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2'}
s = open(os.path.join(W, 'index.html'), encoding='utf-8').read()
s = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(' + b64(m.group(1), MIME['.woff2']) + ')', s)
def js(m):
    src = m.group(1); code = open(os.path.join(W, src), encoding='utf-8').read()
    for img in ['img/sky_day.jpg', 'img/sky_night.jpg', 'img/sun.png', 'img/moon.png']:
        code = code.replace("'" + img + "'", "'" + b64(img, MIME[os.path.splitext(img)[1]]) + "'")
    code = code.replace('</script', '<\\/script')
    return '<script>/* ' + src + ' */\n' + code + '\n</script>'
s = re.sub(r'<script src="([^"]+)"></script>', js, s)
open(out, 'w', encoding='utf-8').write(s)
print(len(s))
