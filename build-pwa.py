#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 PWA 图标（无第三方依赖，直接手写 PNG）

用法（在 web-page 根目录）：
    python3 build-pwa.py

输出：
    assets/pwa/icon-192.png      普通图标（地址栏 / 桌面）
    assets/pwa/icon-512.png      高清图标（安装弹窗、启动画面）
    assets/pwa/icon-180.png      iOS 添加到主屏幕
    assets/pwa/maskable-512.png  安卓自适应图标（满幅底 + 安全区内主体）

图形与站点 favicon 一致：深色圆角方块 + 米白圆点 + 一圈细红线。
"""
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'assets', 'pwa')

INK = (0x1b, 0x19, 0x17)
CREAM = (0xfb, 0xf8, 0xf3)
ACCENT = (0xc8, 0x55, 0x3d)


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


def draw(size, rounded=True, scale=1.0):
    ss = 4
    n = size * ss
    px = bytearray(n * n * 4)

    r = n * 0.30 * scale              # 中心圆点（maskable 时整体缩进安全区）
    radius = n * 0.23 if rounded else 0
    ring_r = n * 0.365 * scale
    ring_w = max(1.0, n * 0.035 * scale)

    for y in range(n):
        for x in range(n):
            cx, cy = x + 0.5, y + 0.5
            i = (y * n + x) * 4

            if rounded:
                qx = min(cx, n - cx)
                qy = min(cy, n - cy)
                inside = True
                if qx < radius and qy < radius:
                    inside = (radius - qx) ** 2 + (radius - qy) ** 2 <= radius ** 2
                if not inside:
                    continue
            px[i], px[i + 1], px[i + 2], px[i + 3] = INK[0], INK[1], INK[2], 255

            d = ((cx - n / 2) ** 2 + (cy - n / 2) ** 2) ** 0.5
            if abs(d - ring_r) <= ring_w / 2:
                # 细环
                a = 0.85
                for k, v in enumerate(ACCENT):
                    px[i + k] = int(px[i + k] + (v - px[i + k]) * a)
            if d <= r:
                a = 1.0
                for k, v in enumerate(CREAM):
                    px[i + k] = int(px[i + k] + (v - px[i + k]) * a)

    # 下采样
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


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ('icon-192.png', 192, True, 1.0),
        ('icon-512.png', 512, True, 1.0),
        ('icon-180.png', 180, False, 1.0),        # iOS 会自己裁圆角，这里不给透明角
        ('maskable-512.png', 512, False, 0.62),   # 主体缩进安全区，满幅深色底
    ]
    for name, size, rounded, scale in jobs:
        p = os.path.join(OUT, name)
        png_write(p, size, draw(size, rounded=rounded, scale=scale))
        print('%-18s %5d 字节' % (name, os.path.getsize(p)))


if __name__ == '__main__':
    main()
