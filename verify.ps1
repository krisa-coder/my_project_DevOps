[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$auth  = "http://localhost:3001"
$memes = "http://localhost:3002"
$stats = "http://localhost:3003"

Write-Host "=== 1. РЕГИСТРАЦИЯ (auth-service) ==="
$user = "demo_" + (Get-Date -Format "HHmmss")
$body = @{ username = $user; password = "demo-pass-123" } | ConvertTo-Json
$reg = Invoke-RestMethod -Uri "$auth/auth/register" -Method Post -Body $body -ContentType "application/json; charset=utf-8"
$h = @{ Authorization = "Bearer $($reg.token)" }
Write-Host "Создан пользователь: $($reg.user.username)"

Write-Host "=== 2. СОЗДАНИЕ МЕМА (Create) ==="
$memeBody = @{ title = "Мем из скрипта"; imageUrl = "https://cataas.com/cat"; caption = "Проверка UTF-8" } | ConvertTo-Json
$meme = Invoke-RestMethod -Uri "$memes/memes" -Method Post -Body $memeBody -ContentType "application/json; charset=utf-8" -Headers $h
$id = $meme.id
Write-Host "Создан мем id=$id, title=$($meme.title)"

Write-Host "=== 3. ЧТЕНИЕ (Read) ==="
$list = @(Invoke-RestMethod -Uri "$memes/memes" -Method Get)
Write-Host "Всего мемов в ленте: $($list.Count)"

Write-Host "=== 4. ЛАЙК ==="
$like = Invoke-RestMethod -Uri "$memes/memes/$id/like" -Method Post -Headers $h
Write-Host "likesCount=$($like.likesCount), liked=$($like.liked)"

Write-Host "=== 5. ОБНОВЛЕНИЕ (Update) ==="
$updBody = @{ title = "Обновлённый мем"; caption = "Новая подпись" } | ConvertTo-Json
$upd = Invoke-RestMethod -Uri "$memes/memes/$id" -Method Put -Body $updBody -ContentType "application/json; charset=utf-8" -Headers $h
Write-Host "Новый title: $($upd.title)"

Write-Host "=== 6. СТАТИСТИКА (stats-service) ==="
$overview = Invoke-RestMethod -Uri "$stats/stats/overview" -Method Get
Write-Host ($overview | ConvertTo-Json -Compress)
$top = @(Invoke-RestMethod -Uri "$stats/stats/memes/top" -Method Get)
Write-Host "Топ мемов: $($top.Count) записей"

Write-Host "=== 7. УДАЛЕНИЕ (Delete) ==="
$del = Invoke-RestMethod -Uri "$memes/memes/$id" -Method Delete -Headers $h
Write-Host $del.message

Write-Host "=== 8. СОХРАНЕНИЕ ДАННЫХ ПОСЛЕ ПЕРЕЗАПУСКА ==="
$keepBody = @{ title = "Мем-свидетель"; imageUrl = "https://cataas.com/cat"; caption = "Переживёт перезапуск" } | ConvertTo-Json
$keep = Invoke-RestMethod -Uri "$memes/memes" -Method Post -Body $keepBody -ContentType "application/json; charset=utf-8" -Headers $h
$before = @(Invoke-RestMethod -Uri "$memes/memes" -Method Get).Count
Write-Host "Мемов до перезапуска: $before"
docker compose down
docker compose up -d
Start-Sleep -Seconds 15
$afterList = @(Invoke-RestMethod -Uri "$memes/memes" -Method Get)
Write-Host "Мемов после перезапуска: $($afterList.Count)"
if ($afterList | Where-Object { $_.id -eq $keep.id }) {
    Write-Host "OK: мем-свидетель id=$($keep.id) сохранился, volume db_data работает"
} else {
    Write-Host "FAIL: данные не сохранились"
}

Write-Host "=== 9. КОНТЕЙНЕРЫ И LOGS ==="
docker compose ps
docker compose logs --tail=10
Write-Host "=== ПРОВЕРКА ЗАВЕРШЕНА ==="