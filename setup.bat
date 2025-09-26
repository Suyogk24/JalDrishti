@echo off
echo LandSense Database Setup Script
echo ================================

echo.
echo Step 1: Checking PostgreSQL installation...
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo PostgreSQL is not installed or not in PATH
    echo Please install PostgreSQL from: https://www.postgresql.org/download/windows/
    echo After installation, restart your command prompt and run this script again
    pause
    exit /b 1
)

echo PostgreSQL found!
echo.

echo Step 2: Setting up database...
echo Please enter your PostgreSQL password when prompted.

echo Creating database landsense2...
psql -U postgres -h localhost -c "CREATE DATABASE landsense2;" 2>nul
if %errorlevel% neq 0 (
    echo Database might already exist, continuing...
)

echo Enabling pgcrypto extension...
psql -U postgres -h localhost -d landsense2 -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"

echo.
echo Step 3: Running database migrations...
call npm run db:push

if %errorlevel% eq 0 (
    echo.
    echo ========================================
    echo Database setup completed successfully!
    echo ========================================
    echo.
    echo You can now start the development server with:
    echo npm run dev
) else (
    echo.
    echo Database setup failed. Please check the error messages above.
    echo Make sure:
    echo 1. PostgreSQL is running
    echo 2. Your .env file has correct database credentials
    echo 3. You can connect to PostgreSQL with the provided credentials
)

echo.
pause