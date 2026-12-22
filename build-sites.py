#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 sites.min.json 并把版本号写回 index.html

用法（在 web-page 根目录）：
    python3 build-sites.py

做的事：
1. 读 sites.json（完整版，保留不删，作为运行时兜底）；
2. 输出紧凑版 sites.min.json（去掉缩进、分隔符压到最短，体积约原文件 76%）；
3. 用内容 sha1 的前 8 位当版本号，改写 index.html 里的
   CFG_VERSION 常量与 <link rel="preload"> 的 ?v= 参数。
   版本号只在配置内容变化时才变，于是浏览器/CDN 可以放心缓存
   sites.min.json?v=<版本>，不用每次强制下载。
"""
import hashlib
import json
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'sites.json')
OUT = os.path.join(ROOT, 'sites.min.json')
HTML = os.path.join(ROOT, 'index.html')


def pack_dwg2dxf():
    """把 dwg2dxf/ 里的三个文件打成 dwg2dxf/DWG转DXF.zip

    每次构建都重打，免得 zip 跟源文件对不上（漏更新是整个工具失效）。
    固定时间戳 + 固定顺序，内容不变时 zip 字节也不变，
    这样不改 dwg2dxf/ 就不会每次构建都产生一个「新」zip 要提交。
    """
    d = os.path.join(ROOT, 'dwg2dxf')
    if not os.path.isdir(d):
        return None
    names = ['DWG转DXF.bat', 'convert.ps1', '说明.md']
    names = [n for n in names if os.path.exists(os.path.join(d, n))]
    if not names:
        return None
    out = os.path.join(d, 'DWG转DXF.zip')
    tmp = out + '.tmp'
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in names:
            zi = zipfile.ZipInfo(n, date_time=(2026, 12, 22, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            with open(os.path.join(d, n), 'rb') as f:
                z.writestr(zi, f.read())
    os.replace(tmp, out)
    return out


def main():
    z = pack_dwg2dxf()
    if z:
        print('dwg2dxf zip     %6d 字节（%s）' % (os.path.getsize(z), os.path.basename(z)))

    if not os.path.exists(SRC):
        sys.exit('找不到 sites.json')

    raw = open(SRC, encoding='utf-8').read()
    data = json.loads(raw)

    mini = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    ver = hashlib.sha1(mini.encode('utf-8')).hexdigest()[:8]

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(mini)

    html = open(HTML, encoding='utf-8').read()
    html2 = re.sub(r"(var CFG_VERSION = ')[^']*(')", r"\g<1>%s\g<2>" % ver, html, count=1)
    html2 = re.sub(r'(href="sites\.min\.json\?v=)[^"]*(")', r'\g<1>%s\g<2>' % ver, html2, count=1)
    if html2 != html:
        open(HTML, 'w', encoding='utf-8').write(html2)

    print('sites.json       %6d 字节（保留，运行时兜底）' % len(raw.encode('utf-8')))
    print('sites.min.json   %6d 字节（页面实际加载）' % len(mini.encode('utf-8')))
    print('版本号           %s' % ver)
    print('index.html       %s' % ('已更新 CFG_VERSION / preload' if html2 != html else '无需改动'))


if __name__ == '__main__':
    main()
