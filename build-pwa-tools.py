#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成「工具箱」专用 PWA 图标（纯标准库，手写 PNG）

用法（在 web-page 根目录）：
    python3 build-pwa-tools.py

图形：陶土红圆角方块 + 四块米白圆角小格（2×2 工具格），和首页的眨眼笑脸区分开。
    16 32 48 180 192 512   圆角方块（180 给 iOS 主屏，底色铺满）
    maskable-512           安卓自适应：满幅不透明底，图形收在安全区内
输出目录：assets/pwa-tools/
"""
import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'assets', 'pwa-tools')

CREAM = (0xfb, 0xf8, 0xf3)
ACCENT = (0xd0, 0x66, 0x4f)
SS = 4          # 超采样倍数，边缘平滑


def png_write(path, size, px):
    """px: RGBA 字节串，长度 size*size*4"""
    raw = bytearray()
    stride = size * 4
    for y in range(size):
        raw.append(0)
        raw += px[y * stride:(y + 1) * stride]

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data +
                struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

    ihdr = struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)
    blob = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) +
            chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(blob)


def in_round_rect(px, py, x0, y0, x1, y1, r):
    if px < x0 or px > x1 or py < y0 or py > y1:
        return False
    cx = min(max(px, x0 + r), x1 - r)
    cy = min(max(py, y0 + r), y1 - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r


def render(size, bg_fill):
    """bg_fill=True 时底色铺满（maskable / iOS），否则画圆角方块"""
    n = size * SS
    # 外框：铺满时留 0 边，否则四周留 1.5% 空隙让圆角更明显
    if bg_fill:
        bx0, by0, bx1, by1 = 0.0, 0.0, float(n), float(n)
        br = 0.0
        margin = n * 0.235
    else:
        inset = n * 0.012
        bx0, by0, bx1, by1 = inset, inset, n - inset, n - inset
        br = n * 0.225
        margin = n * 0.20
    gap = n * 0.075
    side = (n - 2 * margin - gap) / 2.0
    tr = side * 0.30
    tiles = [(margin, margin), (margin + side + gap, margin),
             (margin, margin + side + gap), (margin + side + gap, margin + side + gap)]

    def tile_at(x, y):
        for tx, ty in tiles:
            if in_round_rect(x, y, tx, ty, tx + side, ty + side, tr):
                return True
        return False

    px = bytearray()
    inv = 1.0 / (SS * SS)
    for py in range(size):
        for pxx in range(size):
            acc = [0.0, 0.0, 0.0, 0.0]
            for sy in range(SS):
                for sx in range(SS):
                    x = (pxx * SS + sx + 0.5)
                    y = (py * SS + sy + 0.5)
                    if not in_round_rect(x, y, bx0, by0, bx1, by1, br):
                        continue
                    if tile_at(x, y):
                        col = CREAM
                    else:
                        col = ACCENT
                    acc[0] += col[0]
                    acc[1] += col[1]
                    acc[2] += col[2]
                    acc[3] += 255
            if acc[3] <= 0:
                px += b'\x00\x00\x00\x00'
            else:
                # 颜色按覆盖到的子像素平均，alpha 按整体覆盖率
                cover = acc[3] / (255.0 * SS * SS)
                r = acc[0] / (acc[3] / 255.0)
                g = acc[1] / (acc[3] / 255.0)
                b = acc[2] / (acc[3] / 255.0)
                px += bytes((int(round(r)), int(round(g)), int(round(b)), int(round(cover * 255))))
    return bytes(px)


def main():
    os.makedirs(OUT, exist_ok=True)
    for s in (16, 32, 48, 192, 512):
        png_write(os.path.join(OUT, 'icon-%d.png' % s), s, render(s, False))
        print('icon-%d.png' % s)
    # iOS 主屏：透明会被当黑底，铺一层陶土红
    png_write(os.path.join(OUT, 'apple-touch-180.png'), 180, render(180, True))
    print('apple-touch-180.png')
    # 安卓自适应：满幅不透明，图形收在安全区
    png_write(os.path.join(OUT, 'maskable-512.png'), 512, render(512, True))
    print('maskable-512.png')


if __name__ == '__main__':
    main()
