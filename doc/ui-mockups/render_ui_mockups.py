from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
LOGO = ROOT / "samplePic" / "豪急送.png"
CASE = ROOT / "samplePic" / "100 单案例.png"
SIGN = ROOT / "samplePic" / "渠道签约案例.png"

FONT = "/System/Library/Fonts/PingFang.ttc"
FONT_BOLD = "/System/Library/Fonts/STHeiti Medium.ttc"


def f(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT, size)


def rr(draw, box, r, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def text(draw, xy, s, size, fill, bold=False, anchor=None):
    draw.text(xy, s, font=f(size, bold), fill=fill, anchor=anchor)


def paste_logo(canvas, box, opacity=255):
    logo = Image.open(LOGO).convert("RGBA")
    x1, y1, x2, y2 = box
    logo.thumbnail((x2 - x1, y2 - y1), Image.LANCZOS)
    layer = Image.new("RGBA", logo.size, (255, 255, 255, 0))
    layer.alpha_composite(logo)
    if opacity < 255:
        a = layer.getchannel("A").point(lambda p: int(p * opacity / 255))
        layer.putalpha(a)
    canvas.alpha_composite(layer, (x1, y1))


def paste_cover(canvas, path, box, r=22, alpha=255):
    img = Image.open(path).convert("RGBA")
    x1, y1, x2, y2 = box
    w, h = x2 - x1, y2 - y1
    img_ratio = img.width / img.height
    target_ratio = w / h
    if img_ratio > target_ratio:
        nh = h
        nw = int(h * img_ratio)
    else:
        nw = w
        nh = int(w / img_ratio)
    img = img.resize((nw, nh), Image.LANCZOS)
    left = (nw - w) // 2
    top = (nh - h) // 2
    img = img.crop((left, top, left + w, top + h))
    if alpha < 255:
        img.putalpha(img.getchannel("A").point(lambda p: int(p * alpha / 255)))
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w, h), radius=r, fill=255)
    current_alpha = img.getchannel("A")
    img.putalpha(Image.composite(current_alpha, Image.new("L", (w, h), 0), mask))
    canvas.alpha_composite(img, (x1, y1))


def shadow(base, box, r=24, blur=18, offset=(0, 8), color=(20, 24, 32, 45)):
    x1, y1, x2, y2 = box
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((x1 + offset[0], y1 + offset[1], x2 + offset[0], y2 + offset[1]), r, fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(layer)


def draw_icon(draw, cx, cy, color):
    draw.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=color)
    draw.line((cx - 13, cy + 8, cx - 1, cy - 4, cx + 9, cy + 7), fill=color, width=3)


def mockup_a():
    W, H = 1440, 980
    c = Image.new("RGBA", (W, H), "#F6F7F9")
    d = ImageDraw.Draw(c)

    red = "#E51C23"
    dark = "#1F2329"
    gray = "#667085"
    line = "#E8EBF0"

    d.rectangle((0, 0, 250, H), fill="white")
    d.line((250, 0, 250, H), fill=line, width=1)
    paste_logo(c, (30, 28, 205, 100))
    text(d, (32, 112), "销售赋能中台", 16, "#667085")

    nav = ["工作台", "增长素材中心", "AI 内容生成", "渠道管理", "门店管理", "销售绩效", "问题反馈", "系统设置"]
    y = 168
    for i, item in enumerate(nav):
        active = i == 0
        fill = red if active else "white"
        rr(d, (24, y, 226, y + 48), 12, fill)
        draw_icon(d, 52, y + 24, "white" if active else "#98A2B3")
        text(d, (74, y + 14), item, 17, "white" if active else "#475467", bold=active)
        y += 58

    rr(d, (24, 820, 226, 928), 18, "#FFF1F1")
    text(d, (44, 842), "AI 自动化", 18, red, True)
    text(d, (44, 875), "每日生成素材、案例海报", 14, "#667085")
    text(d, (44, 900), "审核后发布给一线使用", 14, "#667085")

    d.rectangle((251, 0, W, 92), fill="white")
    d.line((251, 92, W, 92), fill=line, width=1)
    text(d, (292, 26), "销售赋能工作台", 30, dark, True)
    text(d, (292, 62), "专业增长中台版：清爽、克制、高效", 15, gray)
    rr(d, (980, 24, 1238, 64), 13, "#F2F4F7")
    text(d, (1012, 35), "搜索门店 / 渠道 / 素材", 14, "#98A2B3")
    rr(d, (1260, 22, 1310, 66), 13, "#F2F4F7")
    rr(d, (1328, 22, 1372, 66), 13, dark)
    text(d, (1350, 43), "天", 18, "white", True, "mm")

    x0, y0 = 292, 124
    kpis = [("本月上线门店", "37 / 220", "16.8%", "+2"), ("本月签约门店", "58 / 450", "12.9%", "+9"),
            ("签约渠道", "6 / 25", "24.0%", "+1"), ("待处理问题", "12", "4 紧急", "3.2h响应")]
    for i, (a, b, pct, t) in enumerate(kpis):
        x = x0 + i * 272
        shadow(c, (x, y0, x + 250, y0 + 142), 20, 12, (0, 6), (20, 24, 32, 30))
        rr(d, (x, y0, x + 250, y0 + 142), 20, "white", line)
        text(d, (x + 24, y0 + 22), a, 15, gray)
        text(d, (x + 24, y0 + 58), b, 28, dark, True)
        rr(d, (x + 166, y0 + 23, x + 226, y0 + 52), 14, "#FFF1F1")
        text(d, (x + 196, y0 + 38), pct, 13, red, True, "mm")
        text(d, (x + 24, y0 + 106), f"较昨日 {t}", 13, "#98A2B3")

    shadow(c, (292, 300, 900, 650), 24, 15, (0, 8), (20, 24, 32, 35))
    rr(d, (292, 300, 900, 650), 24, "white", line)
    text(d, (320, 328), "BD 绩效排行", 22, dark, True)
    text(d, (320, 360), "目标、完成率、填报日志可追踪", 14, gray)
    headers = ["人员", "大区", "本周上线", "签约门店", "评分"]
    xs = [322, 440, 552, 690, 812]
    d.rectangle((316, 392, 876, 430), fill="#F7F8FA")
    for x, h in zip(xs, headers):
        text(d, (x, 404), h, 13, "#667085", True)
    rows = [("李仪航", "华北", 8, 15, "4.8"), ("雷园", "山东", 10, 20, "4.9"), ("陈子豪", "东北", 5, 10, "4.6"), ("李函澈", "华东", 4, 7, "4.7")]
    y = 448
    for name, region, online, stores, score in rows:
        d.line((316, y - 12, 876, y - 12), fill=line)
        text(d, (322, y), name, 15, dark, True)
        text(d, (440, y), region, 15, gray)
        rr(d, (552, y + 4, 652, y + 13), 5, "#EDF0F3")
        rr(d, (552, y + 4, 552 + online * 5, y + 13), 5, red)
        text(d, (690, y), str(stores), 15, dark)
        text(d, (812, y), score, 15, dark)
        y += 48

    shadow(c, (928, 300, 1368, 650), 24, 15, (0, 8), (20, 24, 32, 35))
    rr(d, (928, 300, 1368, 650), 24, "white", line)
    text(d, (956, 328), "今日推荐素材", 22, dark, True)
    text(d, (956, 360), "销售和渠道打开即用", 14, gray)
    cards = [("招商素材", "有超市资源的人，正在做即时零售增量", "今日推荐"),
             ("拓店素材", "门店不只等客上门，也可以线上接单", "高转化"),
             ("案例素材", "XX 超市上线 35 天，日均 100+ 单", "案例")]
    y = 400
    for typ, title, tag in cards:
        rr(d, (956, y, 1340, y + 62), 16, "#FAFAFB", line)
        rr(d, (974, y + 14, 1010, y + 50), 10, "#FFF1F1")
        draw_icon(d, 992, y + 32, red)
        text(d, (1024, y + 12), typ, 12, gray)
        text(d, (1024, y + 32), title, 15, dark, True)
        rr(d, (1258, y + 18, 1324, y + 42), 12, red)
        text(d, (1291, y + 30), tag, 12, "white", True, "mm")
        y += 78

    shadow(c, (292, 690, 900, 920), 24, 15, (0, 8), (20, 24, 32, 30))
    rr(d, (292, 690, 900, 920), 24, "white", line)
    text(d, (320, 718), "门店明细支撑", 22, dark, True)
    stores = [("鑫旺生活超市", "北京创新易通 · 李仪航 · 已上线"), ("金奥社区超市", "菏泽金奥 · 雷园 · 已签约"),
              ("骏恺便利店", "沈阳峻恺 · 陈子豪 · 资料待补")]
    y = 765
    for name, meta in stores:
        d.line((320, y - 14, 872, y - 14), fill=line)
        text(d, (320, y), name, 16, dark, True)
        text(d, (320, y + 26), meta, 13, gray)
        y += 58

    rr(d, (942, 690, 1368, 920), 24, "#111827")
    paste_cover(c, CASE, (966, 716, 1128, 894), 18, 230)
    text(d, (1152, 724), "H5 工作台预览", 22, "white", True)
    text(d, (1152, 760), "今日素材 / 我的门店 / 绩效填报", 15, "#D1D5DB")
    rr(d, (1152, 806, 1330, 852), 14, red)
    text(d, (1241, 829), "复制文案", 16, "white", True, "mm")
    rr(d, (1152, 866, 1330, 902), 14, "#FFFFFF")
    text(d, (1241, 884), "下载海报", 15, dark, True, "mm")

    text(d, (292, 958), "A 版：专业增长中台。适合后台主体、表格、资料、渠道、门店、绩效日志。", 16, "#667085")
    c.convert("RGB").save(OUT / "ui_direction_a_professional_dashboard.png", quality=95)


def mockup_b():
    W, H = 1440, 980
    c = Image.new("RGBA", (W, H), "#120507")
    d = ImageDraw.Draw(c)
    red = "#E51C23"
    gold = "#F7C948"
    darkred = "#2A0709"
    white = "#FFFFFF"

    for i in range(0, W, 80):
        d.line((i - 200, H, i + 420, 0), fill=(196, 18, 28, 38), width=3)
    for i in range(18):
        x = -120 + i * 120
        d.polygon([(x, 0), (x + 80, 0), (x + 20, H), (x - 60, H)], fill=(229, 28, 35, 16))

    rr(d, (36, 24, 360, 154), 26, "#160709", "#5A1014", 2)
    paste_logo(c, (62, 46, 318, 136))
    text(d, (48, 158), "销售战斗舱版", 38, white, True)
    text(d, (50, 206), "让素材先开口，让案例帮你成交。", 22, "#FFD6D6")
    rr(d, (1108, 44, 1370, 96), 18, "#160709", "#5A1014", 2)
    text(d, (1239, 70), "今日作战  2026.05.17", 17, white, True, "mm")

    # hero battle cards
    metrics = [("本月上线门店", "37", "/220", "较昨日 +2"), ("签约门店", "58", "/450", "较昨日 +9"),
               ("签约渠道", "6", "/25", "较昨日 +1"), ("待处理问题", "12", "", "4 个紧急")]
    x0, y0 = 50, 270
    for i, (name, value, target, sub) in enumerate(metrics):
        x = x0 + i * 338
        shadow(c, (x, y0, x + 306, y0 + 178), 22, 20, (0, 10), (0, 0, 0, 90))
        rr(d, (x, y0, x + 306, y0 + 178), 22, "#21090C", "#7A171D", 2)
        d.polygon([(x, y0), (x + 130, y0), (x + 98, y0 + 44), (x, y0 + 44)], fill=red)
        text(d, (x + 22, y0 + 13), name, 17, white, True)
        text(d, (x + 28, y0 + 72), value, 54, gold, True)
        text(d, (x + 118, y0 + 103), target, 24, "#FFD6D6", True)
        text(d, (x + 28, y0 + 140), sub, 16, "#FFD6D6")

    # central dashboard
    shadow(c, (50, 500, 870, 894), 28, 22, (0, 12), (0, 0, 0, 105))
    rr(d, (50, 500, 870, 894), 28, "#19080A", "#7A171D", 2)
    text(d, (82, 532), "销售会议看板", 28, white, True)
    text(d, (82, 570), "BD 排名 / 今日拜访 / 签约推进 / 异常门店", 16, "#FFD6D6")
    # chart bars
    chart_x, chart_y = 92, 640
    for j in range(5):
        y = chart_y + j * 38
        d.line((chart_x, y, 520, y), fill=(255, 255, 255, 32), width=1)
    vals = [96, 142, 186, 230, 276]
    for i, v in enumerate(vals):
        x = chart_x + 34 + i * 78
        d.rounded_rectangle((x, chart_y + 190 - v * 0.55, x + 44, chart_y + 190), 8, fill=red)
        d.ellipse((x + 13, chart_y + 176 - v * 0.55, x + 31, chart_y + 194 - v * 0.55), fill=gold)
        text(d, (x + 22, chart_y + 212), f"第{i+1}周", 13, "#FFD6D6", anchor="mm")

    rows = [("李仪航", "上线 8", "签约 15", "4.8"), ("雷园", "上线 10", "签约 20", "4.9"), ("陈子豪", "上线 5", "签约 10", "4.6")]
    y = 634
    for idx, row in enumerate(rows):
        x = 560
        rr(d, (x, y, 830, y + 58), 16, "#2A0B0E", "#4A1115")
        rr(d, (x + 16, y + 14, x + 46, y + 44), 10, red if idx == 0 else "#4A1115")
        text(d, (x + 31, y + 29), str(idx + 1), 15, white, True, "mm")
        text(d, (x + 60, y + 12), row[0], 16, white, True)
        text(d, (x + 60, y + 36), f"{row[1]} · {row[2]}", 13, "#FFD6D6")
        text(d, (x + 238, y + 28), row[3], 16, gold, True, "mm")
        y += 76

    # AI poster module
    shadow(c, (910, 500, 1370, 894), 28, 22, (0, 12), (0, 0, 0, 105))
    rr(d, (910, 500, 1370, 894), 28, "#19080A", "#7A171D", 2)
    text(d, (942, 532), "AI 海报生成", 28, white, True)
    text(d, (942, 570), "选模板、填数据、生成、一次审核", 16, "#FFD6D6")
    paste_cover(c, SIGN, (944, 616, 1138, 850), 22, 245)
    rr(d, (1166, 620, 1336, 672), 16, red)
    text(d, (1251, 646), "渠道签约案例", 17, white, True, "mm")
    rr(d, (1166, 694, 1336, 746), 16, "#2A0B0E", "#7A171D")
    text(d, (1251, 720), "门店100单案例", 17, white, True, "mm")
    rr(d, (1166, 768, 1336, 820), 16, gold)
    text(d, (1251, 794), "立即生成海报", 17, "#2A0709", True, "mm")

    # login preview
    rr(d, (384, 150, 796, 226), 24, "#19080A", "#7A171D", 2)
    text(d, (414, 166), "登录页方向", 20, gold, True)
    text(d, (556, 168), "全屏红黑品牌海报 + 每日一句", 16, white, True)
    text(d, (414, 202), "今天多拜访一家店，明天多一个增长点。", 15, "#FFD6D6")

    # mobile preview
    rr(d, (1072, 128, 1328, 430), 34, "#0B0D12")
    rr(d, (1086, 144, 1314, 414), 26, "#F7F2F1")
    d.rectangle((1086, 144, 1314, 250), fill=red)
    text(d, (1110, 166), "BD 工作台", 20, white, True)
    text(d, (1110, 198), "李仪航 · 华北大区", 12, "#FFE0E0")
    for i, (a, b) in enumerate([("上线", "8/60"), ("签约", "15"), ("渠道", "1/5")]):
        x = 1104 + i * 68
        rr(d, (x, 220, x + 58, 282), 14, "#FFFFFF")
        text(d, (x + 29, 238), b, 15, red, True, "mm")
        text(d, (x + 29, 262), a, 10, "#8A1B20", anchor="mm")
    for i, lab in enumerate(["今日素材", "我的门店", "绩效填报", "反馈问题"]):
        x = 1106 + (i % 2) * 96
        y = 304 + (i // 2) * 54
        rr(d, (x, y, x + 82, y + 42), 12, "white")
        text(d, (x + 41, y + 22), lab, 11, "#2A0709", True, "mm")

    text(d, (50, 948), "B 版：销售战斗舱。适合登录页、工作台、会议看板、AI/海报中心、H5 首页。", 16, "#FFD6D6")
    c.convert("RGB").save(OUT / "ui_direction_b_sales_war_room.png", quality=95)


if __name__ == "__main__":
    mockup_a()
    mockup_b()
    print(OUT / "ui_direction_a_professional_dashboard.png")
    print(OUT / "ui_direction_b_sales_war_room.png")
