# Database Setup Instructions

## Prerequisites
1. PostgreSQL must be installed on your system
2. PostgreSQL service should be running

## Step 1: Create Database
After installing PostgreSQL, follow these steps:

### Option 1: Using pgAdmin (GUI)
1. Open pgAdmin (usually installed with PostgreSQL)
2. Connect to your PostgreSQL server using the password you set during installation
3. Right-click on "Databases" → "Create" → "Database"
4. Name: `landsense2`
5. Click "Save"

### Option 2: Using Command Line
1. Open Command Prompt as Administrator
2. Run these commands:

```cmd
# Connect to PostgreSQL (replace 'postgres' with your username if different)
psql -U postgres -h localhost

# Enter your PostgreSQL password when prompted

# Create the database
CREATE DATABASE landsense2;

# Connect to the database
\c landsense2;

# Enable UUID extension (required for the schema)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

# Exit psql
\q
```

## Step 2: Update Environment Variables
Make sure your `.env` file has the correct database connection details:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/landsense2
DB_HOST=localhost
DB_PORT=5432
DB_NAME=landsense2
DB_USER=postgres
DB_PASSWORD=YOUR_PASSWORD
```

Replace `YOUR_PASSWORD` with the actual password you set for PostgreSQL.

## Step 3: Run Database Migrations
After creating the database, run:

```cmd
npm run db:push
```

This will create all the necessary tables based on the schema defined in `shared/schema.ts`.

## Database Schema Overview
The database includes these main tables:
- **users** - User accounts with roles (community, agent, admin)
- **hamlets** - Villages/areas being managed
- **water_assets** - Water infrastructure (handpumps, wells, etc.)
- **problem_reports** - Issues reported by users
- **water_quality_tests** - Water testing results
- **predictions** - AI-generated predictions
- **tasks** - Tasks for field agents
- **sessions** - User session storage

## Troubleshooting

### Connection Issues
If you get connection errors:
1. Check if PostgreSQL service is running (Services.msc → PostgreSQL)
2. Verify the password in your `.env` file
3. Make sure the database `landsense2` exists
4. Check if port 5432 is open and not blocked by firewall

### Permission Issues
If you get permission errors:
1. Make sure your PostgreSQL user has necessary permissions
2. Try running Command Prompt as Administrator
3. Ensure the database user can create tables

### Extension Issues
If UUID generation fails:
1. Connect to your database: `psql -U postgres -d landsense2`
2. Run: `CREATE EXTENSION IF NOT EXISTS "pgcrypto";`
3. Exit and try the migration again