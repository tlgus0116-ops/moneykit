import glob, pathlib, re
html = open('demo/index.html').read()
js = open(glob.glob('demo/assets/*.js')[0]).read().replace('</script', '<\\/script')
css = open(glob.glob('demo/assets/*.css')[0]).read() + open('demo-src/demo.css').read()
html = re.sub(r'<script[^>]*src="[^"]*"[^>]*></script>', '', html)
html = re.sub(r'<link[^>]*stylesheet[^>]*>', '', html)
html = html.replace('</head>', '<style>' + css + '</style></head>')
i = html.rindex('</body>')
html = html[:i] + '<script type="module">' + js + '</script>' + html[i:]
pathlib.Path('장학킥-데모.html').write_text(html)
