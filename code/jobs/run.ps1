# Starts the weekly drafts on Windows. The work itself is in weekly.mjs.
Set-Location (Join-Path $PSScriptRoot '..')
# The Task Scheduler knows only a few folders. Add the folder of claude.exe (or opencode.exe) if it is not here.
$env:Path = "$env:USERPROFILE\.local\bin;$env:USERPROFILE\.opencode\bin;$env:ProgramFiles\nodejs;$env:Path"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  New-Item -ItemType Directory -Force reports | Out-Null
  Add-Content -Encoding utf8 reports\NEEDS-PERSON.md "- $(Get-Date): the weekly drafts did not start, because node was not found. Add its folder to the Path line in jobs\run.ps1"
  exit 1
}
node jobs\weekly.mjs
exit $LASTEXITCODE
