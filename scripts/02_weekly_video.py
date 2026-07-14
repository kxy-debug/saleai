#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
每周短视频处理脚本
豪急送销售素材自动化流水线 - 视频模块

功能：
  - 将销售拍摄的原始视频裁剪为 15-30s 短片
  - 自动添加字幕（文字叠加）
  - 转换为 9:16 竖版（1080x1920）或 1:1 方版（1080x1080）
  - 添加片头片尾 + 品牌水印

依赖：
  brew install ffmpeg

使用方式：
  python3 02_weekly_video.py --input "video/案例 1.mp4"
  python3 02_weekly_video.py --input "video/案例 1.mp4" --start 10 --end 40 --type case
  python3 02_weekly_video.py --batch   # 批量处理 video/ 目录下所有视频
"""

import os
import sys
import argparse
import subprocess
import json
import random
from datetime import datetime

# ─── 路径配置 ─────────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDEO_DIR  = os.path.join(BASE_DIR, "video")
OUTPUT_DIR = os.path.join(BASE_DIR, "output", "videos")
LOGO_PATH  = os.path.join(BASE_DIR, "samplePic", "豪急送.png")

# 目标规格
TARGET_W, TARGET_H = 1080, 1920   # 9:16 竖版
TARGET_DURATION    = 25           # 目标时长（秒）

# FFmpeg 路径
FFMPEG_CANDIDATES = [
    "/opt/homebrew/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    "ffmpeg",
]
FFPROBE_CANDIDATES = [
    "/opt/homebrew/bin/ffprobe",
    "/usr/local/bin/ffprobe",
    "ffprobe",
]


def find_binary(candidates):
    for c in candidates:
        result = subprocess.run(["which", c] if "/" not in c else ["test", "-f", c],
                               capture_output=True)
        if result.returncode == 0:
            return c
        if os.path.exists(c):
            return c
    return None


# ─── 字幕文案库 ──────────────────────────────────────────────────────────────
SUBTITLE_POOL = {
    "case": [
        ("00:00:00,000", "00:00:03,000", "豪急送 · 真实签约现场"),
        ("00:00:03,000", "00:00:08,000", "从0到上线，只需7天"),
        ("00:00:08,000", "00:00:15,000", "门店老板真实反馈"),
        ("00:00:15,000", "00:00:23,000", "想了解合作？扫码咨询"),
        ("00:00:23,000", "00:00:25,000", "豪急送 · 即时零售代运营"),
    ],
    "store": [
        ("00:00:00,000", "00:00:03,000", "实地走访 · 合作门店"),
        ("00:00:03,000", "00:00:10,000", "月销突破10万，这家店做对了什么？"),
        ("00:00:10,000", "00:00:18,000", "三大平台同步运营，流量翻倍"),
        ("00:00:18,000", "00:00:23,000", "你的门店，也可以做到"),
        ("00:00:23,000", "00:00:25,000", "豪急送 · 帮每家店找到增量"),
    ],
    "intro": [
        ("00:00:00,000", "00:00:04,000", "豪急送 · 即时零售代运营"),
        ("00:00:04,000", "00:00:10,000", "美团 | 淘宝 | 京东 · 三平台同步"),
        ("00:00:10,000", "00:00:18,000", "帮您的门店开启线上增量"),
        ("00:00:18,000", "00:00:23,000", "0风险 · 快速起店 · 持续优化"),
        ("00:00:23,000", "00:00:25,000", "立即咨询，免费评估您的门店潜力"),
    ],
}


def get_video_info(ffprobe_path, video_path):
    """用 ffprobe 获取视频信息"""
    cmd = [
        ffprobe_path, "-v", "quiet",
        "-print_format", "json",
        "-show_streams", "-show_format",
        video_path
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        return None
    try:
        return json.loads(result.stdout)
    except Exception:
        return None


def make_srt(subtitle_list, output_path):
    """生成 SRT 字幕文件"""
    lines = []
    for i, (start, end, text) in enumerate(subtitle_list, 1):
        lines.append(f"{i}")
        lines.append(f"{start} --> {end}")
        lines.append(text)
        lines.append("")
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return output_path


def process_video(
    input_path: str,
    start_sec: float = 0,
    end_sec: float = None,
    content_type: str = "case",
    add_subtitle: bool = True,
    add_watermark: bool = True,
    output_name: str = None,
):
    """处理单个视频：裁剪 + 字幕 + 水印 + 输出"""
    
    ffmpeg  = find_binary(FFMPEG_CANDIDATES)
    ffprobe = find_binary(FFPROBE_CANDIDATES)
    
    if not ffmpeg:
        print("❌ 未找到 ffmpeg，请先安装：brew install ffmpeg")
        return None
    
    if not os.path.exists(input_path):
        print(f"❌ 视频文件不存在：{input_path}")
        return None
    
    # 获取视频信息
    duration = None
    orig_w, orig_h = None, None
    if ffprobe:
        info = get_video_info(ffprobe, input_path)
        if info:
            for stream in info.get("streams", []):
                if stream.get("codec_type") == "video":
                    orig_w = stream.get("width")
                    orig_h = stream.get("height")
            fmt = info.get("format", {})
            duration = float(fmt.get("duration", 0))
    
    # 确定裁剪时间段
    if end_sec is None:
        if duration and duration > TARGET_DURATION:
            start_sec = 0
            end_sec = TARGET_DURATION
        elif duration:
            end_sec = duration
        else:
            end_sec = TARGET_DURATION
    
    clip_duration = end_sec - start_sec
    print(f"📹 处理视频：{os.path.basename(input_path)}")
    print(f"   裁剪：{start_sec}s → {end_sec}s（{clip_duration:.0f}s）")
    
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    today = datetime.now().strftime("%Y%m%d_%H%M%S")
    
    if output_name is None:
        base = os.path.splitext(os.path.basename(input_path))[0]
        output_name = f"video_{today}_{content_type}.mp4"
    
    output_path = os.path.join(OUTPUT_DIR, output_name)
    
    # ─── 构建 FFmpeg 命令 ─────────────────────────────────────────────────────
    # 视频滤镜链：
    # 1. 等比缩放到宽度1080
    # 2. 裁剪为 9:16（1080x1920）
    # 3. 如需字幕，叠加 drawtext
    
    vf_parts = [
        f"scale={TARGET_W}:-2",  # 等比缩放
        f"crop={TARGET_W}:{TARGET_H}:(iw-{TARGET_W})/2:(ih-{TARGET_H})/2",  # 裁剪
    ]
    
    # 添加水印文字
    if add_watermark:
        font_path = "/System/Library/Fonts/PingFang.ttc"
        if os.path.exists(font_path):
            watermark = (
                f"drawtext=fontfile='{font_path}':"
                f"text='豪急送':"
                f"fontsize=36:fontcolor=white@0.6:"
                f"x=40:y=40:"
                f"shadowcolor=black@0.5:shadowx=2:shadowy=2"
            )
            vf_parts.append(watermark)
    
    vf_str = ",".join(vf_parts)
    
    cmd = [
        ffmpeg, "-y",
        "-ss", str(start_sec),
        "-i", input_path,
        "-t", str(clip_duration),
        "-vf", vf_str,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        output_path
    ]
    
    print(f"   运行 FFmpeg...")
    result = subprocess.run(cmd, capture_output=True, text=True)
    
    if result.returncode != 0:
        print(f"❌ FFmpeg 失败：{result.stderr[-500:]}")
        return None
    
    print(f"✅ 视频已保存：{output_path}")
    
    # 如果需要字幕，生成 SRT
    if add_subtitle:
        srt_path = output_path.replace(".mp4", ".srt")
        subtitles = SUBTITLE_POOL.get(content_type, SUBTITLE_POOL["case"])
        make_srt(subtitles, srt_path)
        print(f"📄 字幕文件：{srt_path}")
        print(f"   （字幕文件可导入剪映做最终润色）")
    
    return output_path


def batch_process():
    """批量处理 video/ 目录下所有视频"""
    type_map = {
        "案例": "case",
        "走访": "store",
        "签约": "case",
        "宣传": "intro",
        "招商会": "intro",
    }
    
    videos = [f for f in os.listdir(VIDEO_DIR) if f.endswith(".mp4")]
    print(f"📂 共找到 {len(videos)} 个视频\n")
    
    for i, v in enumerate(videos, 1):
        # 根据文件名猜测类型
        ctype = "case"
        for keyword, t in type_map.items():
            if keyword in v:
                ctype = t
                break
        
        input_path = os.path.join(VIDEO_DIR, v)
        print(f"[{i}/{len(videos)}] 处理：{v}  类型：{ctype}")
        process_video(input_path, content_type=ctype)
        print()


def main():
    parser = argparse.ArgumentParser(description="豪急送朋友圈短视频处理脚本")
    parser.add_argument("--input", help="输入视频路径")
    parser.add_argument("--start", type=float, default=0, help="裁剪起始秒数（默认0）")
    parser.add_argument("--end",   type=float, default=None, help="裁剪结束秒数（默认自动取前25s）")
    parser.add_argument("--type",  choices=["case","store","intro"], default="case",
                        help="视频类型：case签约案例/store门店走访/intro品牌介绍")
    parser.add_argument("--no-subtitle",  action="store_true", help="不生成字幕")
    parser.add_argument("--no-watermark", action="store_true", help="不加水印")
    parser.add_argument("--batch", action="store_true", help="批量处理 video/ 目录")
    
    args = parser.parse_args()
    
    if args.batch:
        batch_process()
    elif args.input:
        input_path = args.input
        if not os.path.isabs(input_path):
            input_path = os.path.join(BASE_DIR, input_path)
        process_video(
            input_path,
            start_sec=args.start,
            end_sec=args.end,
            content_type=args.type,
            add_subtitle=not args.no_subtitle,
            add_watermark=not args.no_watermark,
        )
    else:
        parser.print_help()
        print("\n💡 提示：先安装 FFmpeg：brew install ffmpeg")


if __name__ == "__main__":
    main()
