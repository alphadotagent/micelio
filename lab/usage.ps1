$ErrorActionPreference='Stop'
$projects=@{micelio='micelio-alpha-docere';trama='alpha-ferias-navidad';legacy='alpha-legacy-app'}
$scope='alphadocere-gmailcoms-projects'
Push-Location (Join-Path $PSScriptRoot '..')
try{
 $u=pnpm dlx vercel billing usage --scope $scope --json --non-interactive
 if($LASTEXITCODE -ne 0){throw 'No se pudo leer el uso'}
 $billing=($u -join "`n")|ConvertFrom-Json
 if($billing.context -ne $scope -or $billing.plan -ne 'hobby'){throw 'Equipo o plan inesperado'}
 $usage=@($billing.allowances | Where-Object { $_.name -in @('CDN Requests','Fast Data Transfer','Active CPU','Fast Origin Transfer','Function Invocations','Provisioned Memory') -and $_.limit -gt 0 } | Select-Object name,used,limit,unit)
 $traffic=@{}
 foreach($app in $projects.Keys){
  $rows=pnpm dlx vercel logs "https://$($projects[$app]).vercel.app" --since 1h --limit 100 --json --scope $scope --non-interactive
  if($LASTEXITCODE -ne 0){throw "No se pudo consultar $app"}
  $fields=@('accepted','limited','busy','oversize','errors','peak')
  $windows=@{}
  foreach($line in $rows){
   try{
    $log=$line|ConvertFrom-Json
    $m=$log.data.message
    if($m -is [string]){$m=$m|ConvertFrom-Json}
    if($m.event -ne 'traffic_guard'){continue}
    $id="$($m.group)-$($m.windowStart)"
    if(!$windows.ContainsKey($id)){$windows[$id]=@{}}
    foreach($field in $fields){$windows[$id][$field]=[math]::Max([long]$windows[$id][$field],[long]$m.$field)}
   }catch{continue}
  }
  if($windows.Count){
   $total=@{}
   foreach($field in $fields){
    $values=$windows.Values|ForEach-Object {$_[$field]}|Measure-Object -Sum -Maximum
    $total[$field]=if($field -eq 'peak'){$values.Maximum}else{$values.Sum}
   }
   $traffic[$app]=$total
  }
 }
 $body=@{action='usage';snapshot=@{traffic=$traffic;usage=$usage}}|ConvertTo-Json -Depth 6
 $auth=(Get-Content private/admin.txt -Raw).Trim()
 $r=Invoke-RestMethod -Uri 'https://micelio-alpha-docere.vercel.app/api/panel' -Method Post -MaximumRedirection 0 -ContentType 'application/json' -Headers @{Authorization="Bearer $auth"} -Body $body
 if(!$r.ok){throw 'No se guardó la lectura'}
 Write-Output "Cupos guardados $($usage.Count). Proyectos con muestras $($traffic.Count)."
}finally{Pop-Location}
