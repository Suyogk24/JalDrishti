-- Database initialization script for LandSense
-- Run this after creating the database

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON DATABASE landsense2 TO postgres;

-- Create schema if it doesn't exist
CREATE SCHEMA IF NOT EXISTS public;

-- Sample data insertion (optional)
-- You can uncomment and modify these after running the migrations

/*
-- Insert sample admin user
INSERT INTO users (email, first_name, last_name, role) VALUES 
('admin@landsense.com', 'Admin', 'User', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Insert sample hamlet
INSERT INTO hamlets (name, name_hindi, latitude, longitude, population, risk_level, region) VALUES 
('Sample Village', 'नमूना गांव', 26.8467, 80.9462, 1500, 'medium', 'Uttar Pradesh')
ON CONFLICT DO NOTHING;

-- Insert sample water asset
INSERT INTO water_assets (hamlet_id, type, name, latitude, longitude, status, condition) 
SELECT h.id, 'handpump', 'Main Handpump', 26.8467, 80.9462, 'functional', 'good'
FROM hamlets h WHERE h.name = 'Sample Village'
ON CONFLICT DO NOTHING;
*/

-- Display success message
SELECT 'Database initialized successfully! You can now run: npm run db:push' AS message;