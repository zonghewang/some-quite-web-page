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

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'sites.json')
OUT = os.path.join(ROOT, 'sites.min.json')
HTML = os.path.join(ROOT, 'index.html')


def main():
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
