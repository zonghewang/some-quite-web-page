#!/usr/bin/env bash
# tools 自检的 gh CLI 封装 —— 不用记 workflow 名字和 gh 那串子命令。
#
#   ./tools/gh-selftest.sh            # 看最近 5 次运行（发布链路）
#   ./tools/gh-selftest.sh run        # 手动发布一次：自检全绿才上线，实时等结果
#   ./tools/gh-selftest.sh run -q     # 只触发，不等待
#   ./tools/gh-selftest.sh test       # 只跑自检、不发版（全量）
#   ./tools/gh-selftest.sh test -f only=overlay   # 只跑遮罩层，40 秒出结果
#   ./tools/gh-selftest.sh log        # 拉最近一次的完整日志
#   ./tools/gh-selftest.sh log fail   # 只拉最近一次失败的日志
#   ./tools/gh-selftest.sh watch      # 盯着正在跑的那次
#   ./tools/gh-selftest.sh open       # 浏览器打开 Actions 页面
#
# 前提：装了 gh 并 gh auth login（需要 repo + workflow 权限）。
# push 到 master 会自动走 pages-deploy.yml：并行自检三组 → 全绿才部署 Pages。

set -uo pipefail

WF_DEPLOY="pages-deploy.yml"      # 发布链路：自检三组 + 部署
WF_TEST="tools-selftest.yml"      # 只自检，不发版
WF="${TT_WF:-$WF_DEPLOY}"
REPO="${TT_REPO:-zonghewang/some-quite-web-page}"

die() { echo "✗ $*" >&2; exit 1; }

need_gh() {
  command -v gh >/dev/null 2>&1 || die "没装 gh：https://cli.github.com/
  装完执行 gh auth login（选 GitHub.com → HTTPS → 浏览器登录）"
  gh auth status >/dev/null 2>&1 || die "gh 没登录：gh auth login"
}

# 最近 N 次运行，紧凑一行一次
list() {
  local n="${1:-5}"
  gh run list --repo "$REPO" --workflow "$WF" --limit "$n" \
    --json databaseId,status,conclusion,headSha,createdAt,displayTitle,attempt \
    --template '{{range .}}{{.databaseId}}{{"\t"}}{{.conclusion}}{{if eq .conclusion ""}}{{.status}}{{end}}{{"\t"}}{{slice .headSha 0 7}}{{"\t"}}{{timeago .createdAt}}{{"\t"}}{{.displayTitle}}{{"\n"}}{{end}}'
}

latest_id() {
  gh run list --repo "$REPO" --workflow "$WF" --limit 1 --json databaseId --jq '.[0].databaseId'
}

latest_fail_id() {
  gh run list --repo "$REPO" --workflow "$WF" --limit 20 \
    --json databaseId,conclusion --jq '[.[] | select(.conclusion=="failure")][0].databaseId'
}

cmd="${1:-list}"
shift || true

# help 不需要 GH 认证，先处理掉，别让没登录的人连用法都看不到
case "$cmd" in
  -h|--help|help)
    # 只打文件头那段 # 注释，不依赖行号（改注释就不用同步数字）
    awk 'NR>1 && /^#/ { sub(/^# ?/, ""); print; next } NR>1 { exit }' "$0"
    exit 0
    ;;
  list|status|ls|run|test|watch|log|open) ;;
  *) die "不认识的命令：$cmd（试试 help）" ;;
esac

need_gh

case "$cmd" in
  list|status|ls)
    echo "== $REPO · $WF 最近运行 =="
    printf 'run-id\t结果\tsha\t时间\t说明\n'
    list "${1:-5}"
    ;;

  run|test)
    # run  → 触发 pages-deploy（全量自检 + 部署上线）
    # test → 触发 tools-selftest（只自检），支持 -f only=overlay
    # 注：这里不能用 local —— 脚本主体不在函数里，local 会直接报错退出。
    only=""
    quiet=""
    if [ "$cmd" = "test" ]; then WF="$WF_TEST"; fi
    while [ $# -gt 0 ]; do
      case "$1" in
        -q) quiet="-q" ;;
        --only) only="$2"; shift ;;
        --only=*) only="${1#--only=}" ;;
        -f) shift ;;
        only=*) only="${1#only=}" ;;
      esac
      shift
    done
    if [ -n "$only" ]; then
      [ "$cmd" = "test" ] || die "run 不支持 only：发布必须全量自检。只验代码请用 test -f only=…"
      echo "触发 $WF（only=$only）…"
      gh workflow run "$WF" --repo "$REPO" --ref master -f "only=$only" || die "触发失败（权限或分支名不对）"
    else
      echo "触发 $WF（全量）…"
      gh workflow run "$WF" --repo "$REPO" --ref master || die "触发失败（权限或分支名不对）"
    fi
    sleep 4
    id="$(latest_id)"
    [ -n "$id" ] && [ "$id" != "null" ] || die "拿不到 run id，去 Actions 页面看"
    echo "run id = $id"
    if [ "$quiet" != "-q" ]; then
      if [ "$cmd" = "test" ] && [ -n "$only" ]; then
        echo "等结果（只跑 $only，通常 1 分钟内）…"
      else
        echo "等结果（全量自检 + 部署，约 6–8 分钟）…"
      fi
      exec gh run watch "$id" --repo "$REPO" --exit-status --interval 20
    fi
    ;;

  watch)
    id="${1:-$(latest_id)}"
    gh run watch "$id" --repo "$REPO" --exit-status --interval 20
    ;;

  log)
    if [ "${1:-}" = "fail" ] || [ "${1:-}" = "failed" ]; then
      id="$(latest_fail_id)"
      [ -n "$id" ] && [ "$id" != "null" ] || die "最近 20 次里没有失败的"
    else
      id="${1:-$(latest_id)}"
    fi
    [ -n "$id" ] && [ "$id" != "null" ] || die "没有可拉的运行记录"
    echo "== $id 的日志 =="
    gh run view "$id" --repo "$REPO" --log
    ;;

  open)
    gh run list --repo "$REPO" --workflow "$WF" --limit 1 --json url --jq '.[0].url' | xargs -r "${BROWSER:-xdg-open}"
    ;;

esac
