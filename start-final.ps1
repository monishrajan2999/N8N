# Starts the saved final portal build on http://localhost:4002/dashboard
$env:PORT = '4002'
$env:FRONTEND_DIST = '../frontend/dist-final'
Start-Process node -ArgumentList 'src/index.js' -WorkingDirectory 'd:\N8N\backend' -WindowStyle Hidden
Start-Sleep -Seconds 2
Start-Process 'http://localhost:4002/dashboard'
