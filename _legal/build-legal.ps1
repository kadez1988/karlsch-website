# Baut /impressum/, /datenschutz/ und /agb/ aus index.html (Kopf, Navigation, Fusszeile)
# und den Inhaltsdateien in _legal\. Nach Aenderungen an index.html erneut ausfuehren.
$root = Split-Path $PSScriptRoot -Parent
$utf8 = New-Object System.Text.UTF8Encoding $false
$index = [IO.File]::ReadAllText("$root\index.html")

$head = [regex]::Match($index, '(?s)^.*?</head>').Value
$svg = [regex]::Match($index, '(?s)<svg width="0".*?</svg>').Value
$nav = [regex]::Match($index, '(?s)<!-- ===== NAV ===== -->.*?</header>').Value
$foot = [regex]::Match($index, '(?s)<!-- ===== FOOTER ===== -->.*?</footer>').Value
foreach ($t in $head, $svg, $nav, $foot) { if (-not $t) { throw 'Baustein in index.html nicht gefunden' } }

# Ankerlinks der Startseite zeigen von den Unterseiten auf die Startseite
$nav = $nav.Replace('href="#inhalt"', 'href="/"') -replace 'href="#(?!pfeil|haken)', 'href="/#'

$extraCss = @'
<style>
  .legal { padding:clamp(130px,18vh,190px) 0 100px; }
  .legal .text { max-width:760px; }
  .legal h1 { font-size:clamp(34px,5vw,68px); letter-spacing:-.045em; line-height:1; margin-bottom:32px; }
  .legal h2 { font-size:24px; letter-spacing:-.02em; line-height:1.25; margin:40px 0 12px; }
  .legal p { margin-bottom:14px; } .legal p, .legal li { line-height:1.65; overflow-wrap:anywhere; }
  .legal ul { margin:0 0 14px 22px; } .legal li { margin-bottom:6px; }
  .legal a { text-decoration:underline; text-decoration-color:var(--orange); text-decoration-thickness:2px; text-underline-offset:4px; }
  .legal .legal-sub { margin-top:-14px; margin-bottom:26px; }
</style>
</head>
'@

$js = "<script>(function(){document.getElementById('jahr').textContent=new Date().getFullYear();var m=document.querySelector('.menue');document.addEventListener('click',function(e){if(!m.contains(e.target))m.open=false});document.addEventListener('keydown',function(e){if(e.key==='Escape')m.open=false})})();</script>"

$pages = @{ impressum = 'Impressum'; datenschutz = "Datenschutzerkl$([char]0xE4)rung"; agb = 'AGB' }
$strich = [char]0x2014
foreach ($p in $pages.Keys) {
  $content = [IO.File]::ReadAllText("$PSScriptRoot\$p.html")
  $h = $head -replace '(?s)<title>.*?</title>', "<title>$($pages[$p]) $strich Mag. Karl Schedlberger, MBA</title>"
  $h = $h -replace '(?s)<meta name="description"[^>]*>', ''
  $h = $h -replace '<link rel="preload"[^>]*>', ''
  $h = $h.Replace('<link rel="canonical" href="https://www.karlsch.at/">', "<link rel=""canonical"" href=""https://www.karlsch.at/$p/"">").Replace('<meta property="og:url" content="https://www.karlsch.at/">', "<meta property=""og:url"" content=""https://www.karlsch.at/$p/"">")
  $h = $h.Replace('</head>', $extraCss)
  $html = "$h`n<body>`n$svg`n$nav`n<main class=""legal""><div class=""innen""><div class=""text"">`n$content</div></div></main>`n$foot`n$js`n</body>`n</html>`n"
  [IO.File]::WriteAllText("$root\$p\index.html", $html, $utf8)
  "gebaut: /$p/"
}
