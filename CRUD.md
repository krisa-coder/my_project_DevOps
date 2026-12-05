$reg = curl.exe -sS -X POST http://localhost:3001/auth/register -H "Content-Type: application/json" -d "{""username"":""curl_$(Get-Date -Format HHmmss)"",""password"":""demo-pass-123""}" | ConvertFrom-Json
$token = $reg.token
Write-Host "=== REGISTER OK, token received ==="

$meme = curl.exe -sS -X POST http://localhost:3002/memes -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "{""title"":""Curl meme"",""imageUrl"":""https://cataas.com/cat"",""caption"":""via curl""}" | ConvertFrom-Json
$id = $meme.id
Write-Host "=== CREATE OK id=$id ==="

Write-Host "=== READ ==="
curl.exe -sS http://localhost:3002/memes

Write-Host "=== LIKE ==="
curl.exe -sS -X POST http://localhost:3002/memes/$id/like -H "Authorization: Bearer $token"

Write-Host "=== UPDATE ==="
curl.exe -sS -X PUT http://localhost:3002/memes/$id -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "{""title"":""Updated via curl""}"

Write-Host "=== STATS (interaction memes->stats) ==="
curl.exe -sS http://localhost:3003/stats/overview

Write-Host "=== DELETE ==="
curl.exe -sS -X DELETE http://localhost:3002/memes/$id -H "Authorization: Bearer $token"