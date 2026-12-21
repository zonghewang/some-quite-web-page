#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 PWA / 扩展图标（纯标准库，手写 PNG）

用法（在 web-page 根目录）：
    python3 build-pwa.py

图形：一张眨眼笑脸（陶土红圆脸 + 米白五官），背景透明、不铺底色。
    16 32 48 128 192 512  透明底
    180                   iOS 主屏：米白圆角底（旧版 iOS 会把透明当黑，给一层米白更稳）
    maskable-512          安卓自适应：满幅陶土红底（系统要求不透明），脸收在安全区
"""
import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'assets', 'pwa')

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
    if px < x or px > x + w or py < y or py > y + h:
        return False
    cx = min(max(px, x + r), x + w - r)
    cy = min(max(py, y + r), y + h - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r


def in_arc(px, py, cx, cy, r, w, a1, a2):
    """圆弧描边：半径 r、线宽 w、角度区间 [a1,a2]（角度制，y 轴向下），两端补圆头"""
    dx, dy = px - cx, py - cy
    d = math.hypot(dx, dy)
    if abs(d - r) > w / 2:
        for a in (a1, a2):
            ex = cx + r * math.cos(math.radians(a))
            ey = cy + r * math.sin(math.radians(a))
            if math.hypot(px - ex, py - ey) <= w / 2:
                return True
        return False
    ang = math.degrees(math.atan2(dy, dx)) % 360
    lo, hi = a1 % 360, a2 % 360
    return (lo <= ang <= hi) if lo <= hi else (ang >= lo or ang <= hi)


def draw(size, mode='clear'):
    """mode: clear 透明底 / cream 米白圆角底 / accent 满幅陶土底"""
    ss = 4
    n = size * ss
    px = bytearray(n * n * 4)

    k = 0.78 if mode == 'accent' else 1.0      # maskable 把脸收进安全区
    fc_x, fc_y, fr = 0.5 * n, 0.515 * n, 0.435 * n * k

    tiny = size <= 32                           # 小尺寸去掉零星点缀
    micro = size <= 20                          # 16px 上眨眼弧会糊，改成两只圆眼
    eye_dx, eye_dy = (0.118, 0.066) if not tiny else (0.128, 0.072)
    eye_r = 0.048 * n * k

    wink_cx = (0.5 + eye_dx) * n
    wink_cy = fc_y - eye_dy * n
    wink_r, wink_w = 0.062 * n * k, 0.044 * n * k

    smile_cy = fc_y + 0.048 * n
    smile_r, smile_w = 0.180 * n * k, 0.050 * n * k

    # 小星只在大尺寸、且不铺满底的时候出现，免得跟脸粘在一起或被圆形遮罩切掉
    star_on = size >= 96 and mode != 'accent'
    star_x, star_y, star_r = 0.885 * n, 0.132 * n, 0.050 * n
    star2_x, star2_y, star2_r = 0.145 * n, 0.868 * n, 0.032 * n

    for y in range(n):
        for x in range(n):
            cx, cy = x + 0.5, y + 0.5
            i = (y * n + x) * 4

            if mode == 'cream':
                if in_round_rect(cx, cy, 0, 0, n, n, n * 0.225):
                    px[i], px[i + 1], px[i + 2], px[i + 3] = CREAM[0], CREAM[1], CREAM[2], 255
            elif mode == 'accent':
                px[i], px[i + 1], px[i + 2], px[i + 3] = ACCENT[0], ACCENT[1], ACCENT[2], 255

            if math.hypot(cx - fc_x, cy - fc_y) <= fr:
                px[i], px[i + 1], px[i + 2], px[i + 3] = ACCENT[0], ACCENT[1], ACCENT[2], 255
                # 左眼：圆点
                if math.hypot(cx - (fc_x - eye_dx * n * k), cy - (fc_y - eye_dy * n)) <= eye_r:
                    px[i], px[i + 1], px[i + 2], px[i + 3] = CREAM[0], CREAM[1], CREAM[2], 255
                # 右眼：闭着的笑眼（下弯弧）；16px 这种尺寸用圆点代替，才看得清
                if micro:
                    if math.hypot(cx - (fc_x + eye_dx * n * k), cy - (fc_y - eye_dy * n)) <= eye_r:
                        px[i], px[i + 1], px[i + 2], px[i + 3] = CREAM[0], CREAM[1], CREAM[2], 255
                elif in_arc(cx, cy, wink_cx, wink_cy, wink_r, wink_w, 15, 165):
                    px[i], px[i + 1], px[i + 2], px[i + 3] = CREAM[0], CREAM[1], CREAM[2], 255
                # 嘴：微笑弧
                if in_arc(cx, cy, 0.5 * n, smile_cy, smile_r, smile_w, 26, 154):
                    px[i], px[i + 1], px[i + 2], px[i + 3] = CREAM[0], CREAM[1], CREAM[2], 255

            # 右上角小星（只在大尺寸出现）
            if star_on:
                if abs(cx - star_x) + abs(cy - star_y) <= star_r - star_r * 0.32:
                    px[i], px[i + 1], px[i + 2], px[i + 3] = ACCENT[0], ACCENT[1], ACCENT[2], 255
                elif abs(cx - star2_x) + abs(cy - star2_y) <= star2_r:
                    px[i], px[i + 1], px[i + 2], px[i + 3] = ACCENT[0], ACCENT[1], ACCENT[2], 255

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
    "data:image/svg+xml,"
    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E"
    "%3Ccircle cx='50' cy='51.5' r='43.5' fill='%23d0664f'/%3E"
    "%3Ccircle cx='38.2' cy='45.4' r='4.8' fill='%23fbf8f3'/%3E"
    "%3Cpath d='M55.4 44.2q6.2 7.4 12.6 0' stroke='%23fbf8f3' stroke-width='4.4' "
    "fill='none' stroke-linecap='round'/%3E"
    "%3Cpath d='M33.2 53.4q16.8 16.2 33.6 0' stroke='%23fbf8f3' stroke-width='5' "
    "fill='none' stroke-linecap='round'/%3E"
    "%3C/svg%3E"
)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ('icon-16.png', 16, 'clear'),
        ('icon-32.png', 32, 'clear'),
        ('icon-48.png', 48, 'clear'),
        ('icon-128.png', 128, 'clear'),
        ('icon-180.png', 180, 'cream'),    # iOS：透明在旧系统会被当黑底
        ('icon-192.png', 192, 'clear'),
        ('icon-512.png', 512, 'clear'),
        ('maskable-512.png', 512, 'accent'),
    ]
    for name, size, mode in jobs:
        p = os.path.join(OUT, name)
        png_write(p, size, draw(size, mode))
        print('%-18s %-6s %6d 字节' % (name, mode, os.path.getsize(p)))
    print('\n新的 favicon（替换 index.html 里 <link rel="icon"> 的 href）：\n')
    print(FAVICON)


if __name__ == '__main__':
    main()
