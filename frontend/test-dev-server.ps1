$proc = Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -WorkingDirectory "c:\Users\tanuj\OneDrive\Desktop\SmartBusPass-Tasgaon\frontend" -PassThru
Start-Sleep -Seconds 5
try {
    $main = Invoke-WebRequest -Uri "http://localhost:5173/src/main.jsx" -UseBasicParsing
    Write-Output "MAIN.JSX HTTP STATUS: $($main.StatusCode)"
    Write-Output "MAIN.JSX LENGTH: $($main.Content.Length)"

    $app = Invoke-WebRequest -Uri "http://localhost:5173/src/App.jsx" -UseBasicParsing
    Write-Output "APP.JSX HTTP STATUS: $($app.StatusCode)"

    $map = Invoke-WebRequest -Uri "http://localhost:5173/src/components/maps/TasgaonLiveMap.jsx" -UseBasicParsing
    Write-Output "MAP HTTP STATUS: $($map.StatusCode)"
} catch {
    Write-Output "ERROR: $_"
} finally {
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    # Also kill any child node processes
    Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*vite*" } | Stop-Process -Force -ErrorAction SilentlyContinue
}
