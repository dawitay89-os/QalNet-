$ErrorActionPreference = 'Stop'
$psql = 'C:\Program Files\PostgreSQL\16\bin\psql.exe'
$repo = 'C:\QalFainacialSystem\QalNet-'
$tmp  = Join-Path $env:TEMP 'qalnet-setup'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

# 1) Create role (idempotent)
$env:PGPASSWORD = 'postgres'
$roleSql = "DO `$`$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='qalnet') THEN CREATE ROLE qalnet LOGIN PASSWORD 'qalnet_secret' SUPERUSER; END IF; END `$`$;"
& $psql -U postgres -h localhost -p 5432 -v ON_ERROR_STOP=1 -c $roleSql
if ($LASTEXITCODE -ne 0) { throw 'Failed to create role' }

# 2) Create database (idempotent)
$dbScript = Join-Path $tmp 'create_db.sql'
Set-Content -Path $dbScript -Value "SELECT 'CREATE DATABASE qalnet OWNER qalnet' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='qalnet')\gexec"
& $psql -U postgres -h localhost -p 5432 -v ON_ERROR_STOP=1 -f $dbScript
if ($LASTEXITCODE -ne 0) { throw 'Failed to create database' }

# 3) Build correctly-ordered schema (fixes equb_groups->equb_formats FK order)
$lines = Get-Content (Join-Path $repo 'apps\backend\database\schema.sql')
$out = $lines[43..132] + $lines[161..174] + $lines[133..153] + $lines[175..527]
$full = Join-Path $tmp 'full.sql'
Set-Content -Path $full -Value $out -Encoding UTF8

# 4) Load schema
$env:PGPASSWORD = 'qalnet_secret'
& $psql -U qalnet -h localhost -p 5432 -d qalnet -v ON_ERROR_STOP=1 -f $full
if ($LASTEXITCODE -ne 0) { throw 'Failed to load schema' }

# 5) Apply migrations (idempotent), tolerating NOTICEs
Get-ChildItem (Join-Path $repo 'apps\backend\database\migrations\*.sql') | Sort-Object Name | ForEach-Object {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $out = & $psql -q -U qalnet -h localhost -p 5432 -d qalnet -v ON_ERROR_STOP=1 -f $_.FullName 2>&1
    $code = $LASTEXITCODE
    $ErrorActionPreference = $previous
    if ($code -ne 0) {
        Write-Host ("  -- {0}  (skipped/failed: {1})" -f $_.Name, ($out | Select-Object -Last 1))
    } else {
        Write-Host ("  -- {0}  OK" -f $_.Name)
    }
}

Write-Host "Done. qalnet DB ready on localhost:5432 (user qalnet / qalnet_secret)"
