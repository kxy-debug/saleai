#!/bin/bash
# ================================================================
# 豪急送朋友圈素材 · 一键生成脚本
# 每天运行一次，自动生成当日海报 + 本周文案
# ================================================================

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE_DIR="$(dirname "$SCRIPT_DIR")"
PYTHON="/usr/bin/python3"

echo ""
echo "=================================================="
echo "  豪急送朋友圈素材生产流水线"
echo "  $(date '+%Y年%m月%d日 %H:%M')"
echo "=================================================="
echo ""

# ─── 1. 生成今日海报 ──────────────────────────────────────────────
echo "📸 [1/3] 生成今日朋友圈海报..."
cd "$BASE_DIR"
$PYTHON scripts/01_daily_poster.py
echo ""

# ─── 2. 生成本周文案 ──────────────────────────────────────────────
WEEKDAY=$(date +%u)  # 1=周一 ... 7=周日
if [ "$WEEKDAY" = "1" ]; then
    echo "📝 [2/3] 生成本周内容日历..."
    $PYTHON scripts/03_copy_gen.py --week
    echo ""
else
    echo "📝 [2/3] 生成今日文案（今天是周${WEEKDAY}，完整周计划在周一生成）..."
    $PYTHON scripts/03_copy_gen.py --count 2
    echo ""
fi

# ─── 3. 输出汇总 ──────────────────────────────────────────────────
echo "📂 [3/3] 今日产出汇总："
echo ""
echo "  海报目录：$BASE_DIR/output/posters/"
ls -1t "$BASE_DIR/output/posters/" 2>/dev/null | head -3 | sed 's/^/    /'
echo ""
echo "  文案目录：$BASE_DIR/output/drafts/"
ls -1t "$BASE_DIR/output/drafts/" 2>/dev/null | head -3 | sed 's/^/    /'
echo ""
echo "  视频目录：$BASE_DIR/output/videos/"
ls -1t "$BASE_DIR/output/videos/" 2>/dev/null | head -3 | sed 's/^/    /'

echo ""
echo "=================================================="
echo "  ✅ 完成！素材已就绪，可以分发到销售群了"
echo "=================================================="
echo ""
