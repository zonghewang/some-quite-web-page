# ============================================================================
#  DWG → DXF 批量转换（调用免费的 ODA File Converter 命令行）
#
#  用法：
#    1) 把要转的文件夹拖到「DWG转DXF.bat」上；或双击 BAT 后按提示输入路径
#    2) 输出写到该文件夹下的 _dxf 子目录（保留原有子目录结构）
#    3) 转完会列出没转成功的文件，并写一份「转换失败清单-时间.txt」
#
#  依赖：ODA File Converter（免费）
#        https://www.opendesign.com/guestfiles/oda_file_converter
#        装完不用配置，本脚本会自己到 Program Files\ODA 下找最新版本；
#        装在别处就设环境变量 ODA_CONVERTER=完整路径\ODAFileConverter.exe
#
#  编码注意：本文件必须存成 UTF-8 with BOM。
#        Windows PowerShell 5.1 读无 BOM 的 .ps1 时按 ANSI 解码，中文全乱。
# ============================================================================

param([string]$Path)

$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

function Say([string]$text, [string]$color) {
  if ($color) { Write-Host $text -ForegroundColor $color } else { Write-Host $text }
}
function Line { Say ('-' * 66) 'DarkGray' }

Line
Say '  DWG → DXF 批量转换（ODA File Converter）' 'Cyan'
Line

# ---------------------------------------------------------------- 1. 输入目录
$inDir = $null
if ($Path) { $inDir = $Path.Trim().Trim('"').Trim() }

if (-not $inDir) {
  Say ''
  Say '把要转换的文件夹拖到「DWG转DXF.bat」上最省事。' 'Yellow'
  Say '也可以现在粘贴/输入一个文件夹路径，直接回车则用本脚本所在目录。'
  $typed = Read-Host '文件夹'
  if ($typed) { $inDir = $typed.Trim().Trim('"').Trim() } else { $inDir = $PSScriptRoot }
}

if (-not (Test-Path -LiteralPath $inDir)) {
  Say "找不到这个文件夹：$inDir" 'Red'
  exit 1
}
$inDir = (Resolve-Path -LiteralPath $inDir).Path
Say "输入目录：$inDir"

# ---------------------------------------------------------------- 2. 找 ODA
function Find-Oda {
  if ($env:ODA_CONVERTER -and (Test-Path -LiteralPath $env:ODA_CONVERTER)) {
    return (Resolve-Path -LiteralPath $env:ODA_CONVERTER).Path
  }
  $roots = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:ProgramW6432) |
           Where-Object { $_ } | Select-Object -Unique
  foreach ($r in $roots) {
    $odaRoot = Join-Path $r 'ODA'
    if (-not (Test-Path -LiteralPath $odaRoot)) { continue }
    $dirs = Get-ChildItem -LiteralPath $odaRoot -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -like 'ODAFileConverter*' } |
            Sort-Object Name -Descending
    foreach ($d in $dirs) {
      $exe = Join-Path $d.FullName 'ODAFileConverter.exe'
      if (Test-Path -LiteralPath $exe) { return $exe }
    }
  }
  return $null
}

$oda = Find-Oda
if (-not $oda) {
  Say ''
  Say '没找到 ODA File Converter。' 'Red'
  Say '它是免费的，装一次就行：'
  Say '  https://www.opendesign.com/guestfiles/oda_file_converter' 'Cyan'
  Say ''
  Say '装的时候默认路径（Program Files\ODA\ODAFileConverter x.y.z）即可，脚本会自动找到。'
  Say '装在别处的话，在系统环境变量里加一条：'
  Say '  ODA_CONVERTER = 完整路径\ODAFileConverter.exe' 'Gray'
  Say ''
  Say '要是暂时不想装：在 AutoCAD 里「另存为」选 AutoCAD 2018 DXF，一次一个图；'
  Say '图多的话还是装这个，它能整批转。'
  exit 2
}
Say "转换器：$oda"
$odaVer = (Get-Item -LiteralPath $oda).VersionInfo.FileVersion
if ($odaVer) { Say "版本：$odaVer" }

# ---------------------------------------------------------------- 3. 清点 DWG
$dwgs = @(Get-ChildItem -LiteralPath $inDir -Filter *.dwg -File -Recurse -ErrorAction SilentlyContinue)
if ($dwgs.Count -eq 0) {
  Say ''
  Say '这个文件夹里（含子目录）没有 .dwg 文件。' 'Yellow'
  exit 3
}
Say "找到 $($dwgs.Count) 个 DWG。"

$outDir = Join-Path $inDir '_dxf'
if (-not (Test-Path -LiteralPath $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }
Say "输出目录：$outDir"

# ---------------------------------------------------------------- 4. 调用 ODA
# 参数顺序：输入目录 输出目录 输出版本 输出类型 是否含子目录 是否审计 文件名过滤
# 注意：Start-Process 的 -ArgumentList 传数组时不会自动加引号，
#       路径里有空格就会被拆成多个参数（这是实测踩到的坑），所以自己拼带引号的字符串。
function Quote-Arg([string]$s) {
  if ($s -match '[\s"]') { return '"' + ($s -replace '"', '\"') + '"' }
  return $s
}
$argString = (@($inDir, $outDir, 'ACAD2018', 'DXF', '1', '1', '*.DWG') |
              ForEach-Object { Quote-Arg $_ }) -join ' '

Say ''
Say '开始转换……（ODA 会自己弹一个进度窗，跑完自动关，别关它）' 'Cyan'
$sw = [System.Diagnostics.Stopwatch]::StartNew()
try {
  $proc = Start-Process -FilePath $oda -ArgumentList $argString -Wait -PassThru
  $code = $proc.ExitCode
} catch {
  Say "调用转换器失败：$($_.Exception.Message)" 'Red'
  exit 4
}
$sw.Stop()
Say ("转换器退出码：{0}，用时 {1:N1} 秒" -f $code, $sw.Elapsed.TotalSeconds)

# ---------------------------------------------------------------- 5. 核对结果
$dxfs = @(Get-ChildItem -LiteralPath $outDir -Filter *.dxf -File -Recurse -ErrorAction SilentlyContinue)
$have = @{}
foreach ($f in $dxfs) { $have[$f.BaseName.ToLower()] = $true }

$missed = @()
foreach ($d in $dwgs) {
  if (-not $have.ContainsKey($d.BaseName.ToLower())) { $missed += $d }
}

Say ''
Line
Say ("输入 {0} 个 DWG → 输出 {1} 个 DXF" -f $dwgs.Count, $dxfs.Count) $(if ($missed.Count) { 'Yellow' } else { 'Green' })

if ($missed.Count) {
  Say ''
  Say "没转出来的 $($missed.Count) 个：" 'Red'
  foreach ($m in $missed) { Say ("  " + $m.FullName.Replace($inDir, '.')) 'Red' }
  Say ''
  Say '常见原因：文件被占用（在 CAD 里开着）、文件损坏、加密/授权保护、'
  Say '         或者是很高版本的 DWG（用最新版 ODA 再试一次）。'

  $stamp = Get-Date -Format 'yyyyMMdd-HHmm'
  $listFile = Join-Path $outDir ("转换失败清单-" + $stamp + ".txt")
  $body = @()
  $body += "输入目录：$inDir"
  $body += "输出目录：$outDir"
  $body += "转换器：$oda"
  $body += "时间：$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
  $body += "共 $($dwgs.Count) 个 DWG，成功 $($dwgs.Count - $missed.Count) 个，失败 $($missed.Count) 个"
  $body += ''
  $body += '失败文件：'
  foreach ($m in $missed) { $body += $m.FullName }
  $body | Set-Content -LiteralPath $listFile -Encoding UTF8
  Say ''
  Say "清单已写到：$listFile" 'Gray'
}

# 同名文件提醒：ODA 递归转换时子目录里的同名图会互相覆盖
$dupes = $dwgs | Group-Object { $_.BaseName.ToLower() } | Where-Object { $_.Count -gt 1 }
if ($dupes) {
  Say ''
  Say '注意：有同名文件（不同子目录里图名一样），ODA 输出可能互相覆盖，' 'Yellow'
  Say '      请逐个确认或先改名：' 'Yellow'
  foreach ($g in $dupes) { Say ('  ' + $g.Name + ' ×' + $g.Count) 'Yellow' }
}

# ---------------------------------------------------------------- 6. 下一步
Say ''
Line
if ($missed.Count -eq 0 -and $dxfs.Count -gt 0) {
  Say '全部转完了。' 'Green'
} else {
  Say '转换结束，有文件没成功，见上面的清单。' 'Yellow'
}
Say ''
Say '下一步：把 _dxf 里的 .dxf 拖进工具箱的「DWG / DXF 转 SHP」页面。'
Say '  中文图层名不会乱码——那一页按文件字节自动判 UTF-8 / GBK。' 'Gray'
Say '  https://web-page.879229764.xyz/tools/index.html#dxf-shp' 'Cyan'

if ($missed.Count -eq 0) { exit 0 } else { exit 5 }
