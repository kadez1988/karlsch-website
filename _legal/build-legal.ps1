# Baut /impressum/, /datenschutz/ und /agb/ aus index.html (Kopf, Navigation, Fußzeile)
# und den Inhaltsdateien in _legal\. Nach Änderungen an index.html erneut ausführen.
$root = Split-Path $PSScriptRoot -Parent
$utf8 = New-Object System.Text.UTF8Encoding $false
$index = [IO.File]::ReadAllText("$root\index.html")

$head = [regex]::Match($index, '(?s)^.*?</head>').Value
$nav = [regex]::Match($index, '(?s)<!-- ===== NAV ===== -->.*?</header>').Value
$foot = [regex]::Match($index, '(?s)<!-- ===== FOOTER ===== -->.*?</footer>').Value
$golf = [regex]::Match($index, '(?s)<!-- ===== GOLF POP-UP ===== -->.*?</script>').Value

# Ankerlinks der Startseite zeigen von den Unterseiten auf die Startseite
$fix = { param($s) [regex]::Replace($s, 'href="#(top)?', { param($m) if ($m.Groups[1].Value) { 'href="/' } else { 'href="/#' } }) }
$nav = & $fix $nav
$foot = & $fix $foot

$extraCss = @'
<style>
  .legal { padding:72px 0 96px; }
  .legal .wrap { max-width:760px; }
  .legal h1 { font-size:clamp(30px,3.6vw,44px); font-weight:800; letter-spacing:-.02em; color:var(--ks-cream); margin-bottom:28px; line-height:1.1; }
  .legal h2 { font-size:20px; font-weight:700; color:var(--ks-cream); margin:36px 0 12px; }
  .legal p, .legal li { color:var(--ks-cream-dim); font-size:16px; line-height:1.7; }
  .legal p { margin-bottom:14px; }
  .legal ul { margin:0 0 14px 20px; }
  .legal li { margin-bottom:6px; }
  .legal strong { color:var(--ks-cream); }
  .legal a { color:var(--ks-orange); text-decoration:underline; text-underline-offset:3px; }
  .legal .legal-sub { font-size:17px; margin-top:-16px; margin-bottom:24px; }
</style>
</head>
'@

$pages = @{ impressum = 'Impressum'; datenschutz = 'Datenschutzerklärung'; agb = 'AGB' }
foreach ($p in $pages.Keys) {
  $content = [IO.File]::ReadAllText("$PSScriptRoot\$p.html")
  $h = $head -replace '(?s)<title>.*?</title>', "<title>$($pages[$p]) — Karl Schedlberger</title>"
  $h = $h -replace '(?s)<meta name="description"[^>]*>', ''
  $h = $h.Replace('<link rel="canonical" href="https://www.karlsch.at/">', "<link rel=""canonical"" href=""https://www.karlsch.at/$p/"">").Replace('<meta property="og:url" content="https://www.karlsch.at/">', "<meta property=""og:url"" content=""https://www.karlsch.at/$p/"">")
  $h = $h.Replace('</head>', $extraCss)
  $html = "$h`n<body>`n$nav`n<main class=""legal""><div class=""wrap"">`n$content</div></main>`n$foot`n$golf`n</body>`n</html>`n"
  New-Item -ItemType Directory -Force "$root\$p" | Out-Null
  [IO.File]::WriteAllText("$root\$p\index.html", $html, $utf8)
  "gebaut: /$p/"
}
