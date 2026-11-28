Write-Host "Testing Sakhi Backend Connection..." -ForegroundColor Cyan
Write-Host ""

# Test 1: Check if backend is running
Write-Host "[1/3] Testing if backend is running on port 3001..." -ForegroundColor Yellow
try {
    $testConnection = Test-NetConnection -ComputerName localhost -Port 3001 -WarningAction SilentlyContinue
    if ($testConnection.TcpTestSucceeded) {
        Write-Host "  SUCCESS - Port 3001 is open and listening" -ForegroundColor Green
    } else {
        Write-Host "  FAILED - Port 3001 is not responding" -ForegroundColor Red
        Write-Host "  Solution: Make sure backend is running (npm run dev in Backend folder)" -ForegroundColor Yellow
        exit
    }
} catch {
    Write-Host "  FAILED - Cannot test port connection" -ForegroundColor Red
}

Write-Host ""

# Test 2: Test chatbot endpoint
Write-Host "[2/3] Testing chatbot API endpoint..." -ForegroundColor Yellow
try {
    $body = @{
        message = "Hello"
        history = @()
    } | ConvertTo-Json
    
    $response = Invoke-RestMethod -Uri "http://localhost:3001/api/chatbot/chat" -Method Post -Body $body -ContentType "application/json" -TimeoutSec 10
    Write-Host "  SUCCESS - Chatbot API is responding!" -ForegroundColor Green
    Write-Host "  Response: $($response.reply.Substring(0, [Math]::Min(100, $response.reply.Length)))..." -ForegroundColor Gray
} catch {
    Write-Host "  FAILED - Chatbot API error" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Message -like "*404*") {
        Write-Host "  Solution: Route not found. Check if chatbot routes are properly loaded." -ForegroundColor Yellow
    } elseif ($_.Exception.Message -like "*500*" -or $_.Exception.Message -like "*503*") {
        Write-Host "  Solution: Check Backend/.env for GEMINI_API_KEY" -ForegroundColor Yellow
    }
}

Write-Host ""

# Test 3: Check .env file
Write-Host "[3/3] Checking API key configuration..." -ForegroundColor Yellow
$envPath = "c:\Users\LOQ\OneDrive\Pictures\NEw Sakhi\Sakhi-main\Backend\.env"
if (Test-Path $envPath) {
    $envContent = Get-Content $envPath -Raw
    if ($envContent -match "GEMINI_API_KEY=([^\r\n]+)") {
        $apiKey = $matches[1]
        if ($apiKey -and $apiKey.Trim() -ne "" -and $apiKey -ne "your_gemini_api_key_here") {
            Write-Host "  SUCCESS - GEMINI_API_KEY is configured" -ForegroundColor Green
        } else {
            Write-Host "  FAILED - GEMINI_API_KEY is empty or not set" -ForegroundColor Red
        }
    }
} else {
    Write-Host "  FAILED - .env file not found" -ForegroundColor Red
}

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Test Complete!" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""
pause
