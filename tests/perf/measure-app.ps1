# Medição do app no Windows (M31, pendência B-03, prompt mestre §25).
# Abre o executável no modo de medição, espera a primeira tela ficar pronta, deixa o app parado
# alguns segundos e mede a memória do processo e dos processos do WebView2 que ele abriu.
# Uso: pwsh tests/perf/measure-app.ps1 -Exe <dnd-companion.exe> -Out <resultado.json> [-Runs 3]
param(
  [Parameter(Mandatory = $true)][string]$Exe,
  [Parameter(Mandatory = $true)][string]$Out,
  [int]$Runs = 3
)
$ErrorActionPreference = "Stop"

function Get-Tree([int]$RootId) {
  $all = Get-CimInstance Win32_Process
  $ids = @($RootId)
  $changed = $true
  while ($changed) {
    $changed = $false
    foreach ($p in $all) {
      if ($ids -contains [int]$p.ParentProcessId -and -not ($ids -contains [int]$p.ProcessId)) {
        $ids += [int]$p.ProcessId
        $changed = $true
      }
    }
  }
  return $ids
}

$results = @()
Remove-Item (Join-Path ([System.IO.Path]::GetTempPath()) "dndc-perf-data") -Recurse -Force -ErrorAction SilentlyContinue
for ($i = 1; $i -le $Runs; $i++) {
  # A rodada 1 é a primeira abertura (cria os bancos e a pasta do WebView2); as outras reabrem.
  $data = Join-Path ([System.IO.Path]::GetTempPath()) "dndc-perf-$i"
  $env:DNDC_DATA_DIR = Join-Path ([System.IO.Path]::GetTempPath()) "dndc-perf-data"
  Remove-Item $data -Recurse -Force -ErrorAction SilentlyContinue
  New-Item -ItemType Directory $data | Out-Null
  $ready = Join-Path $data "ready.json"
  $env:DNDC_PERF_OUT = $ready
  $env:DNDC_PERF_HOLD_MS = "15000"

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $proc = Start-Process -FilePath $Exe -PassThru
  while (-not (Test-Path $ready)) {
    if ($sw.Elapsed.TotalSeconds -gt 60) { throw "o app não ficou pronto em 60 s" }
    Start-Sleep -Milliseconds 50
  }
  $wallReadyMs = $sw.Elapsed.TotalMilliseconds
  $app = Get-Content $ready -Raw | ConvertFrom-Json

  Start-Sleep -Seconds 5 # em repouso
  $ids = Get-Tree $proc.Id
  $procs = Get-Process -Id $ids -ErrorAction SilentlyContinue
  $ws = ($procs | Measure-Object WorkingSet64 -Sum).Sum
  $private = ($procs | Measure-Object PrivateMemorySize64 -Sum).Sum
  $own = (Get-Process -Id $proc.Id).WorkingSet64

  $proc.WaitForExit(30000) | Out-Null
  $results += [pscustomobject]@{
    run               = $i
    wallToReadyMs     = [math]::Round($wallReadyMs)
    processToReadyMs  = $app.processToReadyMs
    webviewToReadyMs  = $app.webviewToReadyMs
    processes         = $procs.Count
    workingSetMB      = [math]::Round($ws / 1MB, 1)
    privateMB         = [math]::Round($private / 1MB, 1)
    appProcessMB      = [math]::Round($own / 1MB, 1)
  }
}

$summary = [pscustomobject]@{
  version = $app.version
  os      = (Get-CimInstance Win32_OperatingSystem).Caption
  cpu     = (Get-CimInstance Win32_Processor | Select-Object -First 1).Name
  ramGB   = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1)
  runs    = $results
}
$summary | ConvertTo-Json -Depth 4 | Set-Content $Out
$summary | ConvertTo-Json -Depth 4
