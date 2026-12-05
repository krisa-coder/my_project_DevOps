[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$auth  = "http://localhost:3001"
$memes = "http://localhost:3002"
$stats = "http://localhost:3003"

Write-Host "=== 1. REGISTER (auth-service) ==="
$user = "demo_" + (Get-Date -Format "HHmmss")
$body = @{ username = $user; password = "demo-pass-123" } | ConvertTo-Json
$reg = Invoke-RestMethod -Uri "$auth/auth/register" -Method Post -Body $body -ContentType "application/json; charset=utf-8"
$h = @{ Authorization = "Bearer $($reg.token)" }
Write-Host "User created: $($reg.user.username)"

Write-Host "=== 2. CREATE MEME ==="
$memeBody = @{ title = "Script meme"; imageUrl = "https://cataas.com/cat"; caption = "CRUD test" } | ConvertTo-Json
$meme = Invoke-RestMethod -Uri "$memes/memes" -Method Post -Body $memeBody -ContentType "application/json; charset=utf-8" -Headers $h
$id = $meme.id
Write-Host "Created meme id=$id title=$($meme.title)"

Write-Host "=== 3. READ ==="
$list = @(Invoke-RestMethod -Uri "$memes/memes" -Method Get)
Write-Host "Total memes: $($list.Count)"

Write-Host "=== 4. LIKE ==="
$like = Invoke-RestMethod -Uri "$memes/memes/$id/like" -Method Post -Headers $h
Write-Host "likesCount=$($like.likesCount) liked=$($like.liked)"

Write-Host "=== 5. UPDATE ==="
$updBody = @{ title = "Updated meme"; caption = "New caption" } | ConvertTo-Json
$upd = Invoke-RestMethod -Uri "$memes/memes/$id" -Method Put -Body $updBody -ContentType "application/json; charset=utf-8" -Headers $h
Write-Host "New title: $($upd.title)"

Write-Host "=== 6. STATS (stats-service) ==="
$overview = Invoke-RestMethod -Uri "$stats/stats/overview" -Method Get
Write-Host ($overview | ConvertTo-Json -Compress)
$top = @(Invoke-RestMethod -Uri "$stats/stats/memes/top" -Method Get)
Write-Host "Top memes: $($top.Count)"

Write-Host "=== 7. DELETE ==="
$del = Invoke-RestMethod -Uri "$memes/memes/$id" -Method Delete -Headers $h
Write-Host $del.message

Write-Host "=== 8. PERSISTENCE AFTER RESTART ==="
$keepBody = @{ title = "Witness meme"; imageUrl = "https://cataas.com/cat"; caption = "Survives restart" } | ConvertTo-Json
$keep = Invoke-RestMethod -Uri "$memes/memes" -Method Post -Body $keepBody -ContentType "application/json; charset=utf-8" -Headers $h
$before = @(Invoke-RestMethod -Uri "$memes/memes" -Method Get).Count
Write-Host "Memes before restart: $before"
docker compose down
docker compose up -d
Start-Sleep -Seconds 15
$afterList = @(Invoke-RestMethod -Uri "$memes/memes" -Method Get)
Write-Host "Memes after restart: $($afterList.Count)"
if ($afterList | Where-Object { $_.id -eq $keep.id }) {
    Write-Host "OK: witness meme id=$($keep.id) survived, volume db_data works"
} else {
    Write-Host "FAIL: data not saved"
}

Write-Host "=== 9. CONTAINERS AND LOGS ==="
docker compose ps
docker compose logs --tail=10
Write-Host "=== VERIFICATION COMPLETE ==="