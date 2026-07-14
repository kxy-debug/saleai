#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
文案生成工具
豪急送销售素材自动化流水线 - 文案模块

功能：
  - 根据内容类型、数据参数自动生成朋友圈文案
  - 支持三种风格：数据型、案例型、问句钩子型
  - 输出到 output/drafts/ 目录

使用：
  python3 03_copy_gen.py                        # 生成本周所有文案
  python3 03_copy_gen.py --type case --count 5  # 生成5条案例文案
  python3 03_copy_gen.py --data gmv=8.5 orders=120 city=杭州  # 带真实数据生成
"""

import os
import random
import argparse
from datetime import datetime, timedelta

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_DIR = os.path.join(BASE_DIR, "output", "drafts")

# ─── 文案模板 ─────────────────────────────────────────────────────────────────

TEMPLATES = {
    # 数据型：用数字说话，权威感强
    "data": [
        """📊 数据战报 | {city}某{store_type}

上线第{week}周战绩：
✅ 订单量：{orders}单/天
✅ 月度GMV：{gmv}万元
✅ 好评率：{rating}%

同行门店都在做，你还在等什么？
👇 评论区留言"合作"，免费评估你的门店""",

        """💰 真实收益 | 合作{month}个月后

原来：只有堂食，日均收入{old_income}元
现在：线上+线下双渠道，日均收入{new_income}元
多出来的{diff}元/天，就是即时零售带来的增量

豪急送 · 帮你找到门店的第二条收入线""",

        """🏆 S级门店月报

GMV突破：{gmv}万 ⬆️
订单环比：+{growth}%
客单价：{price}元

这家{city}{store_type}，上线前从没做过外卖
现在外卖占总营收 {ratio}%

有兴趣了解怎么做到的？👇""",
    ],

    # 案例型：真实故事，信任度高
    "case": [
        """🎉 签约喜报！

今天又有一家{city}的{store_type}正式加入豪急送大家庭
他们的目标：3个月内外卖日均{target_orders}单

我们的承诺：
✔ 7天完成平台入驻和上线
✔ 前30天全程运营扶持
✔ 达不到预期目标不收服务费

欢迎更多{store_type}老板来咨询 👇""",

        """💬 客户原话（{city}·{store_type}老板{name}）：

「说实话，一开始我也不太信，觉得自己门店太小，
没什么竞争力。后来豪急送帮我分析了周边3公里的数据，
发现这里外卖需求其实挺旺盛的。

上线才两周，就开始有稳定订单了。现在每天{orders}单左右，
比我预期的快多了。」

真实反馈，欢迎来实地考察 👇""",

        """📍 门店走访实录 | {city}

这是我今天拜访的第{num}家合作门店
{store_type}，面积{area}㎡，老板做了{years}年

他说加入豪急送之前最担心：
❓ 不懂运营怎么办
❓ 会不会亏本

现在的感受：「就是多了个会做电商的合伙人」

📌 有想法的老板，今天可以聊聊""",
    ],

    # 问句钩子型：引发好奇，互动率高
    "hook": [
        """你知道吗？

你门店{radius}公里内，每天有 {potential} 个人
在搜索"{keywords}"，但他们没办法在你这里下单。

这部分流量，正在流向你的竞争对手。

豪急送可以帮你接住这些顾客 👇""",

        """如果你的门店每天多{orders}单外卖
每单客单价{price}元
一个月能多赚多少？

答案是：{monthly_income}元

这不是假设，这是我们合作门店的真实数据
你的门店，也可以测算一下 👇""",

        """有没有想过：

同一条街上，有的店外卖做得风生水起
有的店根本不知道自己也可以做

区别只有一个：
有没有找对运营方法

豪急送 · 专注即时零售代运营{years}年
帮过{count}家门店从0到盈利
今天，轮到你了 👇""",
    ],

    # 情感向：周末/节假日专用
    "emotion": [
        """做生意太不容易了 😮‍💨

进货、盘货、招人、留人
还要操心客流、操心竞争对手

但有一件事，你可以交给我们——
线上的流量和运营，让豪急送来扛

你只需要把线下的服务做好
剩下的，我们来想办法

豪急送 · 你最靠谱的线上运营搭档 🤝""",

        """周末快乐！🎉

辛苦了一周的老板们
今天好好歇一歇

悄悄说：趁周末有空
可以认真考虑一下给门店开线上渠道这件事

竞争越来越激烈，多一条渠道就多一份保障
豪急送，周末也在线，随时可以聊 👇""",
    ],
}


def fill_template(template: str, **kwargs) -> str:
    """填充模板变量，未提供的用默认值替换"""
    defaults = {
        "city": "杭州",
        "store_type": "便利店",
        "week": str(random.randint(2, 6)),
        "orders": str(random.randint(60, 150)),
        "gmv": f"{random.uniform(3.5, 15.0):.1f}",
        "rating": str(random.randint(94, 99)),
        "month": str(random.randint(1, 3)),
        "old_income": str(random.randint(800, 1500)),
        "new_income": str(random.randint(1800, 3500)),
        "diff": str(random.randint(500, 2000)),
        "growth": str(random.randint(20, 60)),
        "price": str(random.randint(35, 80)),
        "ratio": str(random.randint(25, 45)),
        "target_orders": str(random.randint(50, 100)),
        "name": random.choice(["王总","李总","张老板","陈老板","刘老板"]),
        "num": str(random.randint(3, 12)),
        "area": str(random.randint(30, 120)),
        "years": str(random.randint(2, 10)),
        "radius": str(random.choice([1, 1.5, 2, 3])),
        "potential": str(random.randint(200, 800)),
        "keywords": random.choice(["便利店","零食饮料","日用品","生鲜","熟食"]),
        "monthly_income": str(random.randint(8000, 30000)),
        "count": str(random.randint(100, 500)),
    }
    defaults.update(kwargs)
    try:
        return template.format(**defaults)
    except KeyError as e:
        return template  # 如有未知变量，返回原文


def generate_weekly_plan(data_kwargs: dict = None):
    """生成一周的内容日历"""
    today = datetime.now()
    # 找到本周一
    monday = today - timedelta(days=today.weekday())
    
    plan = []
    schedule = [
        (0, "data",    "数据展示",  "图文"),
        (1, "hook",    "问句钩子",  "纯文"),
        (2, "case",    "签约案例",  "图文+视频"),
        (3, "data",    "数据战报",  "图文"),
        (4, "hook",    "促销引流",  "图文"),
        (5, "emotion", "情感共鸣",  "纯文"),
        (6, "case",    "门店走访",  "视频"),
    ]
    
    for offset, ctype, theme, format_type in schedule:
        date = monday + timedelta(days=offset)
        template = random.choice(TEMPLATES[ctype])
        copy = fill_template(template, **(data_kwargs or {}))
        
        plan.append({
            "date": date.strftime("%m/%d"),
            "weekday": ["周一","周二","周三","周四","周五","周六","周日"][offset],
            "type": ctype,
            "theme": theme,
            "format": format_type,
            "copy": copy,
        })
    
    return plan


def main():
    parser = argparse.ArgumentParser(description="豪急送朋友圈文案生成器")
    parser.add_argument("--type",  choices=list(TEMPLATES.keys()), help="文案类型")
    parser.add_argument("--count", type=int, default=3, help="生成数量")
    parser.add_argument("--data",  nargs="*", help="真实数据：key=value，例如 gmv=8.5 city=杭州")
    parser.add_argument("--week",  action="store_true", help="生成完整一周内容日历")
    
    args = parser.parse_args()
    
    # 解析数据参数
    data_kwargs = {}
    if args.data:
        for item in args.data:
            if "=" in item:
                k, v = item.split("=", 1)
                data_kwargs[k] = v
    
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    today_str = datetime.now().strftime("%Y%m%d")
    
    if args.week or args.type is None:
        # 生成完整一周计划
        plan = generate_weekly_plan(data_kwargs)
        output_path = os.path.join(OUTPUT_DIR, f"weekly_plan_{today_str}.txt")
        
        lines = [f"豪急送朋友圈内容周计划 · {datetime.now().strftime('%Y年%m月%d日')}\n"]
        lines.append("=" * 60 + "\n")
        
        for item in plan:
            lines.append(f"【{item['date']} {item['weekday']}】{item['theme']}（{item['format']}）")
            lines.append("-" * 40)
            lines.append(item['copy'])
            lines.append("\n")
        
        content = "\n".join(lines)
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(content)
        
        print(content)
        print(f"\n✅ 已保存到：{output_path}")
    
    else:
        # 生成指定类型文案
        output_path = os.path.join(OUTPUT_DIR, f"copy_{args.type}_{today_str}.txt")
        results = []
        
        for i in range(args.count):
            template = random.choice(TEMPLATES[args.type])
            copy = fill_template(template, **data_kwargs)
            results.append(f"【第{i+1}条】\n{copy}\n")
        
        content = "\n".join(results)
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(content)
        
        print(content)
        print(f"\n✅ 已保存到：{output_path}")


if __name__ == "__main__":
    main()
