#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
每日朋友圈海报生成脚本
豪急送销售素材自动化流水线 - 海报模块

功能：
  - 从 samplePic 中选取一张底图
  - 叠加日期、文案、品牌 Logo
  - 输出到 output/posters/ 目录

使用方式：
  python3 01_daily_poster.py                     # 自动选图 + 自动文案
  python3 01_daily_poster.py --img "签约案例.png"  # 指定底图
  python3 01_daily_poster.py --text "自定义文案"   # 指定文案
  python3 01_daily_poster.py --type case          # 指定内容类型(case/data/ad/emotion)
"""

import os
import sys
import argparse
import random
from datetime import datetime
from PIL import Image, ImageDraw, ImageFont

# ─── 路径配置 ───────────────────────────────────────────────────────────────
BASE_DIR     = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIC_DIR      = os.path.join(BASE_DIR, "samplePic")
LOGO_PATH    = os.path.join(PIC_DIR, "豪急送.png")
MASCOT_PATH  = os.path.join(PIC_DIR, "嗨乐猴.png")
OUTPUT_DIR   = os.path.join(BASE_DIR, "output", "posters")
FONT_DIR     = os.path.join(BASE_DIR, "assets", "fonts")

# 目标输出尺寸：9:16 竖图，适合朋友圈
OUTPUT_W, OUTPUT_H = 1080, 1920

# ─── 素材分类 ─────────────────────────────────────────────────────────────────
ASSET_POOL = {
    "ad": [       # 广告/宣传类 - 周一、周四
        "0 风险开店宣传 1.png",
        "0 风险开店宣传 2.png",
        "0 风险开店宣传 3.png",
        "宣传.png",
    ],
    "case": [     # 客户案例类 - 周三
        "100 单案例.png",
        "签约案例.png",
        "渠道签约案例.png",
    ],
    "data": [     # 数据展示类 - 周二、周五
        "a 级门店数据模板.png",
        "s级门店数据模板.png",
    ],
    "emotion": [  # 情感/IP类 - 周末
        "嗨乐猴.png",
    ],
}

# ─── 文案库（可扩展）────────────────────────────────────────────────────────────
COPY_POOL = {
    "ad": [
        "0风险开店，第一个月就回本！\n豪急送帮你把门店搬上美团、淘宝、京东\n今天咨询，明天开店 👇",
        "不用备货，不用囤库存\n用你现有的资产，多开一条收入线\n豪急送 · 即时零售代运营",
        "隔壁便利店上线1个月\n外卖单量从0做到日均80单\n你的门店，也可以！联系我了解详情",
    ],
    "case": [
        "恭喜！又一家门店今日正式签约豪急送 🎉\n从0到上线只需7天\n欢迎更多商家来咨询合作",
        "客户真实反馈：\n「第二周就开始盈利，没想到这么快」\n豪急送 · 让每家店都能做外卖",
        "签约案例 | 杭州某便利店\n上线30天，月增收18,000元\n有意向的老板，今天可以聊一聊 👇",
    ],
    "data": [
        "S级门店战报 📊\n月均GMV突破15万，净利润率12%\n你的门店潜力，我们来挖掘",
        "数据说话：\n合作门店平均3周回本\n最快7天开始盈利\n豪急送真实业绩，可实地考察",
        "A级门店月报 ✅\n订单量环比增长35%\n客单价提升22%\n数据驱动，持续优化",
    ],
    "emotion": [
        "做生意不容易\n让豪急送帮你轻松一点 🐒\n今天也要加油哦！",
        "嗨乐猴说：\n机会不等人，先上线再说！\n豪急送 · 你身边的运营小助手",
        "周末快乐！\n辛苦了一周的老板们 🎉\n下周见，豪急送陪你冲！",
    ],
}

# ─── 按星期自动选内容类型 ─────────────────────────────────────────────────────
WEEKDAY_TYPE = {
    0: "ad",       # 周一 - 广告招募
    1: "data",     # 周二 - 数据展示
    2: "case",     # 周三 - 客户案例
    3: "ad",       # 周四 - 广告招募
    4: "data",     # 周五 - 数据展示
    5: "emotion",  # 周六 - 情感向
    6: "emotion",  # 周日 - 情感向
}


def get_font(size: int, bold: bool = False):
    """获取字体，优先使用系统中文字体"""
    candidates = [
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/STHeiti Medium.ttc",
        "/System/Library/Fonts/STHeiti Light.ttc",
        "/Library/Fonts/Arial Unicode MS.ttf",
    ]
    # 检查 assets/fonts 目录
    if os.path.exists(FONT_DIR):
        for f in os.listdir(FONT_DIR):
            if f.endswith(('.ttf', '.otf', '.ttc')):
                candidates.insert(0, os.path.join(FONT_DIR, f))
    
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def add_rounded_rect(draw, xy, radius, fill, opacity=200):
    """绘制圆角半透明矩形背景"""
    x0, y0, x1, y1 = xy
    overlay = Image.new("RGBA", draw.im.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=(*fill, opacity))
    return overlay


def generate_poster(img_name: str = None, copy_text: str = None, content_type: str = None):
    """生成一张朋友圈海报"""
    today = datetime.now()
    weekday = today.weekday()
    date_str = today.strftime("%Y年%m月%d日")
    weekday_cn = ["周一","周二","周三","周四","周五","周六","周日"][weekday]
    
    # 确定内容类型
    if content_type is None:
        content_type = WEEKDAY_TYPE[weekday]
    
    # 选底图
    if img_name is None:
        pool = ASSET_POOL.get(content_type, ASSET_POOL["ad"])
        img_name = random.choice(pool)
    
    img_path = os.path.join(PIC_DIR, img_name)
    if not os.path.exists(img_path):
        print(f"❌ 找不到图片：{img_path}")
        sys.exit(1)
    
    # 选文案
    if copy_text is None:
        copy_pool = COPY_POOL.get(content_type, COPY_POOL["ad"])
        copy_text = random.choice(copy_pool)
    
    print(f"📸 底图：{img_name}")
    print(f"📝 文案：{copy_text[:30]}...")
    
    # ─── 构图 ─────────────────────────────────────────────────────────────────
    # 1. 创建画布（黑色背景）
    canvas = Image.new("RGBA", (OUTPUT_W, OUTPUT_H), (20, 20, 20, 255))
    
    # 2. 加载并居中裁剪底图（占画布上方 70%）
    bg = Image.open(img_path).convert("RGBA")
    bg_area_h = int(OUTPUT_H * 0.70)
    
    # 等比缩放铺满宽度
    scale = OUTPUT_W / bg.width
    new_h = int(bg.height * scale)
    bg_resized = bg.resize((OUTPUT_W, new_h), Image.LANCZOS)
    
    # 垂直居中裁剪
    if new_h >= bg_area_h:
        top = (new_h - bg_area_h) // 2
        bg_crop = bg_resized.crop((0, top, OUTPUT_W, top + bg_area_h))
    else:
        bg_crop = bg_resized
        bg_area_h = new_h
    
    canvas.paste(bg_crop, (0, 0), bg_crop)
    
    # 3. 渐变遮罩（底部过渡区）
    fade_h = 200
    fade_start = bg_area_h - fade_h
    for i in range(fade_h):
        alpha = int(255 * (i / fade_h))
        draw_temp = ImageDraw.Draw(canvas)
        draw_temp.line([(0, fade_start + i), (OUTPUT_W, fade_start + i)],
                      fill=(20, 20, 20, alpha))
    
    # 4. 文案区（画布下方 30%）
    draw = ImageDraw.Draw(canvas)
    text_y_start = bg_area_h + 30
    
    # 类型标签
    type_labels = {"ad": "招募中", "case": "签约案例", "data": "数据战报", "emotion": "好消息"}
    tag_text = type_labels.get(content_type, "豪急送")
    tag_font = get_font(32)
    
    # 标签背景
    tag_w = 160
    tag_overlay = add_rounded_rect(
        draw, (60, text_y_start, 60 + tag_w, text_y_start + 50),
        radius=25, fill=(255, 80, 0), opacity=230
    )
    canvas = Image.alpha_composite(canvas, tag_overlay)
    draw = ImageDraw.Draw(canvas)
    draw.text((60 + tag_w // 2, text_y_start + 25), tag_text,
              font=tag_font, fill="white", anchor="mm")
    
    # 主文案
    copy_font = get_font(46)
    copy_y = text_y_start + 80
    for line in copy_text.split("\n"):
        draw.text((60, copy_y), line, font=copy_font, fill=(240, 240, 240, 255))
        copy_y += 62
    
    # 5. 日期 + 底部品牌栏
    bottom_y = OUTPUT_H - 140
    date_font = get_font(32)
    draw.text((60, bottom_y),
              f"{date_str} {weekday_cn}",
              font=date_font, fill=(180, 180, 180, 255))
    
    # Logo
    if os.path.exists(LOGO_PATH):
        logo = Image.open(LOGO_PATH).convert("RGBA")
        logo_h = 60
        logo_scale = logo_h / logo.height
        logo_w = int(logo.width * logo_scale)
        logo_resized = logo.resize((logo_w, logo_h), Image.LANCZOS)
        canvas.paste(logo_resized,
                    (OUTPUT_W - logo_w - 60, bottom_y - 10),
                    logo_resized)
    
    # 6. 保存
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    output_name = f"poster_{today.strftime('%Y%m%d')}_{content_type}.jpg"
    output_path = os.path.join(OUTPUT_DIR, output_name)
    
    canvas.convert("RGB").save(output_path, "JPEG", quality=92)
    print(f"✅ 海报已保存：{output_path}")
    return output_path


def main():
    parser = argparse.ArgumentParser(description="豪急送每日朋友圈海报生成器")
    parser.add_argument("--img",  help="指定底图文件名（samplePic 目录下）")
    parser.add_argument("--text", help="指定文案内容（\\n 换行）")
    parser.add_argument("--type", choices=["ad","case","data","emotion"],
                        help="内容类型：ad招募/case案例/data数据/emotion情感")
    args = parser.parse_args()
    
    copy_text = args.text.replace("\\n", "\n") if args.text else None
    path = generate_poster(img_name=args.img, copy_text=copy_text, content_type=args.type)
    print(f"\n📂 输出目录：{OUTPUT_DIR}")


if __name__ == "__main__":
    main()
