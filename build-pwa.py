#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 PWA / 扩展图标（纯标准库，手写 PNG）

用法（在 web-page 根目录）：
    python3 build-pwa.py

图形：深墨色圆角方底 + 2×2 四块小方砖（米白 ×3，陶土红 ×1 且微微翘起）
—— 对应「一堆小页面收在一起」的意思，16px 下也看得出是四块。

输出到 assets/pwa/：
    16 32 48 128   浏览器标签 / 扩展 / 地址栏
    180            iOS 主屏
    192 512        PWA 标准图标
    maskable-512   安卓自适应（满幅底，主体收进安全区）
"""
import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'assets', 'pwa')

INK = (0x1b, 0x19, 0x17)
CREAM = (0xfb, 0xf8, 0xf3)
ACCENT = (0xd0, 0x66, 0x4f)


def png_write(path, size, px):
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


def in_round_rect(px, py, x, y, w, h, r):
    """点是否落在圆角矩形内（x/y 为左上角）"""
    if px < x or px > x + w or py < y or py > y + h:
        return False
    cx = min(max(px, x + r), x + w - r)
    cy = min(max(py, y + r), y + h - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r


def draw(size, rounded=True, inset=1.0):
    ss = 4
    n = size * ss
    px = bytearray(n * n * 4)

    bg_r = n * 0.225 if rounded else 0

    # 小尺寸（标签页 / 扩展 16-32px）单独调参：缝更宽、不歪，否则会糊成一团
    small = size <= 32
    content = 0.66 if small else 0.70
    gap_ratio = 0.16 if small else 0.082

    # 内容整体缩放：maskable 要把主体收进中间安全区
    pad = n * (0.5 - content / 2 * inset)       # 内容占中间约 7 成，边缘留呼吸
    gap = n * gap_ratio * inset
    cell = (n - 2 * pad - gap) / 2
    tile_r = cell * (0.34 if small else 0.30)
    tilt = 0 if small else math.radians(-9)     # 红砖微微翘起，显得随意一点
    cos_t, sin_t = math.cos(tilt), math.sin(tilt)

    tiles = [
        (pad, pad, None),
        (pad + cell + gap, pad, None),
        (pad, pad + cell + gap, None),
        (pad + cell + gap, pad + cell + gap, ACCENT),
    ]

    for y in range(n):
        for x in range(n):
            cx, cy = x + 0.5, y + 0.5
            i = (y * n + x) * 4
            if not in_round_rect(cx, cy, 0, 0, n, n, bg_r):
                continue
            px[i], px[i + 1], px[i + 2], px[i + 3] = INK[0], INK[1], INK[2], 255

            for tx, ty, fill in tiles:
                if fill is None:
                    hit = in_round_rect(cx, cy, tx, ty, cell, cell, tile_r)
                else:
                    # 旋转判定：把点转到矩形的本地坐标
                    mx, my = tx + cell / 2, ty + cell / 2
                    dx, dy = cx - mx, cy - my
                    lx = dx * cos_t - dy * sin_t + cell / 2
                    ly = dx * sin_t + dy * cos_t + cell / 2
                    hit = in_round_rect(lx, ly, 0, 0, cell, cell, tile_r)
                if hit:
                    col = fill or CREAM
                    px[i], px[i + 1], px[i + 2], px[i + 3] = col[0], col[1], col[2], 255
                    break

    # 下采样（抗锯齿）
    out = bytearray(size * size * 4)
    for y in range(size):
        for x in range(size):
            tr = tg = tb = ta = 0
            for dy in range(ss):
                for dx in range(ss):
                    i = ((y * ss + dy) * n + (x * ss + dx)) * 4
                    a = px[i + 3]
                    tr += px[i] * a
                    tg += px[i + 1] * a
                    tb += px[i + 2] * a
                    ta += a
            o = (y * size + x) * 4
            if ta:
                out[o] = int(tr / ta)
                out[o + 1] = int(tg / ta)
                out[o + 2] = int(tb / ta)
                out[o + 3] = int(ta / (ss * ss))
    return out


FAVICON = (
    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E"
    "%3Crect width='100' height='100' rx='22' fill='%231b1917'/%3E"
    "%3Crect x='21' y='21' width='24' height='24' rx='7' fill='%23fbf8f3'/%3E"
    "%3Crect x='55' y='21' width='24' height='24' rx='7' fill='%23fbf8f3'/%3E"
    "%3Crect x='21' y='55' width='24' height='24' rx='7' fill='%23fbf8f3'/%3E"
    "%3Crect x='55' y='55' width='24' height='24' rx='7' fill='%23d0664f' "
    "transform='rotate(-9 67 67)'/%3E"
    "%3C/svg%3E"
)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ('icon-16.png', 16, True, 1.0),
        ('icon-32.png', 32, True, 1.0),
        ('icon-48.png', 48, True, 1.0),
        ('icon-128.png', 128, True, 1.0),
        ('icon-180.png', 180, False, 1.0),       # iOS 自己裁圆角
        ('icon-192.png', 192, True, 1.0),
        ('icon-512.png', 512, True, 1.0),
        ('maskable-512.png', 512, False, 0.72),  # 安全区内
    ]
    for name, size, rounded, inset in jobs:
        p = os.path.join(OUT, name)
        png_write(p, size, draw(size, rounded=rounded, inset=inset))
        print('%-18s %6d 字节' % (name, os.path.getsize(p)))
    print('\n新的 favicon（替换 index.html 里 <link rel="icon"> 的 href）：\n')
    print(FAVICON)


if __name__ == '__main__':
    main()
