# LandSense - GIS-Based Land Records Management Platform

A comprehensive Rural Water Management Platform that solves water infrastructure problems through mapping, monitoring, and predictive analytics.

## 🌟 Features

- **User Management**: Role-based access control (Community, Field Agents, Administrators)
- **GIS Mapping**: Interactive maps showing hamlets and water infrastructure
- **Water Asset Management**: Track handpumps, wells, borewells, and storage tanks
- **Problem Reporting**: Citizens can report water-related issues with photos and GPS location
- **Water Quality Testing**: Record and track water quality parameters
- **Predictive Analytics**: AI-powered predictions for water shortages and equipment failures
- **Task Management**: Assign and track tasks for field agents
- **Multi-language Support**: Hindi and English interface
- **Mobile-responsive Design**: Works on all device sizes

## 🛠 Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **TailwindCSS** for styling
- **Radix UI** components
- **Leaflet** for interactive maps
- **React Query** for data fetching
- **Firebase** for authentication

### Backend
- **Node.js** with Express.js
- **TypeScript**
- **Drizzle ORM** for database operations
- **PostgreSQL** database

### Additional Tools
- **Mapbox** for enhanced mapping features
- **Zod** for schema validation
- **React Hook Form** for form management

## 📋 Prerequisites

Before running this project, ensure you have:

1. **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
2. **PostgreSQL** (v13 or higher) - [Download](https://www.postgresql.org/download/)
3. **npm** or **yarn** package manager

## 🚀 Quick Start

### Step 1: Install PostgreSQL and Create Database

1. **Install PostgreSQL:**
   - Download from https://www.postgresql.org/download/windows/
   - Follow the installation wizard
   - Remember the password you set for the `postgres` user
   - Default port is usually 5432

2. **Create the Database:**
   ```cmd
   # Open Command Prompt as Administrator
   psql -U postgres -h localhost
   
   # Enter your PostgreSQL password when prompted
   # Then run these SQL commands:
   CREATE DATABASE landsense2;
   CREATE EXTENSION IF NOT EXISTS "pgcrypto";
   \q
   ```

### Step 2: Set Up the Project

1. **Clone or Extract the Project:**
   ```cmd
   cd c:\Users\Suyog Kumbhar\Downloads\LandSense_final_project\LandSense
   ```

2. **Install Dependencies:**
   ```cmd
   npm install
   ```

3. **Configure Environment Variables:**
   - The `.env` file is already configured with your database credentials
   - Update the password in `DATABASE_URL` if needed:
   ```env
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/landsense2
   ```

4. **Set Up Database Schema:**
   ```cmd
   npm run db:push
   ```

### Step 3: Run the Application

1. **Start the Development Server:**
   ```cmd
   npm run dev
   ```

2. **Open in Browser:**
   - Navigate to http://localhost:3000
   - The application should load with the landing page

## 📊 Database Schema

The application uses the following main tables:

- **users** - User accounts with role-based access
- **hamlets** - Villages/areas being managed
- **water_assets** - Water infrastructure (handpumps, wells, etc.)
- **problem_reports** - Issues reported by community members
- **water_quality_tests** - Water testing results
- **predictions** - AI-generated predictions and alerts
- **tasks** - Work assignments for field agents
- **sessions** - User session storage

## 🎯 User Roles

### Community Users
- Report water-related problems
- View local water assets and their status
- Access water quality information
- View predictions and alerts

### Field Agents
- Manage assigned tasks
- Conduct water quality tests
- Update asset status and conditions
- Resolve reported problems

### Administrators
- Manage users and roles
- Assign agents to hamlets
- View comprehensive dashboard
- Generate reports and analytics
- Manage system settings

## 🗺️ Key Components

### Map Component
- Interactive map showing hamlets and water assets
- Color-coded markers based on status and risk levels
- Click functionality for detailed information
- Support for multiple map layers

### Problem Reporting
- GPS location capture
- Photo upload capability
- Categorized problem types
- Status tracking

### Water Testing Form
- pH level measurement
- TDS (Total Dissolved Solids) tracking
- Contamination level assessment
- Historical data comparison

### Dashboard Analytics
- Real-time status overview
- Trend analysis charts
- Predictive alerts
- Performance metrics

## 🔧 Development Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Type checking
npm run check

# Database operations
npm run db:push      # Push schema changes to database
npm run db:generate  # Generate migration files
npm run db:studio   # Open Drizzle Studio (database GUI)
```

## 🐛 Troubleshooting

### Database Connection Issues
1. Ensure PostgreSQL service is running
2. Check database credentials in `.env` file
3. Verify database `landsense2` exists
4. Test connection: `psql -U postgres -d landsense2`

### Build Issues
1. Clear node_modules: `rm -rf node_modules && npm install`
2. Check Node.js version: `node --version` (should be v18+)
3. Verify all environment variables are set

### Map Not Loading
1. Check Mapbox access token in `.env`
2. Verify internet connection
3. Check browser console for errors

## 📱 Mobile Compatibility

The application is fully responsive and works on:
- Desktop browsers (Chrome, Firefox, Safari, Edge)
- Tablet devices (iPad, Android tablets)
- Mobile phones (iOS Safari, Android Chrome)

## 🔐 Security Features

- Firebase authentication
- Role-based access control
- Session management
- SQL injection prevention (via Drizzle ORM)
- Input validation and sanitization

## 📈 Future Enhancements

- Real-time notifications
- Advanced analytics and reporting
- Integration with IoT sensors
- Mobile app development
- Machine learning improvements
- Multi-language expansion

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

For technical support or questions:
- Create an issue in the project repository
- Check the troubleshooting section above
- Review the database setup documentation

---

**Built with ❤️ for rural water management and community empowerment**