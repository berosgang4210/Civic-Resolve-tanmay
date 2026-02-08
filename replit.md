# Civic-Resolve

## Overview

Civic-Resolve is a community issue reporting platform that enables citizens to report civic problems (potholes, street lights, sanitation, etc.) and track their resolution. The platform includes a citizen-facing interface for reporting and tracking issues, an interactive map view, and an authority portal for government officials to manage and respond to complaints.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The application has a dual frontend architecture:

1. **Static HTML Pages** - Traditional HTML/CSS/JS pages served directly from the root directory:
   - `index.html` - Landing page
   - `report.html` - Issue reporting form
   - `map.html` - Interactive issue map with Leaflet
   - `dashboard.html` - Citizen complaint tracking
   - `authority.html` - Admin portal for authorities
   - Custom CSS in `/css/style.css` with CSS variables for theming
   - JavaScript modules in `/js/` folder for page-specific functionality
   - GSAP library for animations

2. **React SPA** (partially implemented) - Modern React application in `/client/`:
   - Built with Vite and React
   - Uses shadcn/ui component library with Radix UI primitives
   - Tailwind CSS for styling with custom theme configuration
   - TanStack Query for server state management
   - Wouter for client-side routing

### Backend Architecture

- **Express 5** server with TypeScript
- Server code located in `/server/` directory
- Routes serve both static HTML pages and the React SPA
- Storage abstraction layer (`IStorage` interface) with in-memory implementation
- Designed for PostgreSQL database integration (Drizzle ORM configured but using MemStorage currently)

### Data Layer

- **Drizzle ORM** configured for PostgreSQL
- Schema defined in `/shared/schema.ts`
- Currently has a basic `users` table with id, username, and password
- Uses `drizzle-zod` for schema validation
- Database migrations output to `/migrations/` directory

### Build System

- Vite for frontend bundling (React app)
- esbuild for server bundling with selective dependency bundling
- Custom build script in `/script/build.ts`
- Development uses `tsx` for TypeScript execution

## External Dependencies

### Database
- PostgreSQL (configured via `DATABASE_URL` environment variable)
- Drizzle ORM with drizzle-kit for migrations

### Frontend Libraries
- Leaflet with MarkerCluster for interactive maps
- GSAP with ScrollTrigger for animations
- shadcn/ui component library (Radix UI based)
- TanStack Query for data fetching
- react-day-picker for calendar components
- embla-carousel for carousels
- recharts for charts

### Session Management
- connect-pg-simple for PostgreSQL session storage
- express-session for session handling

### Build & Development
- Vite with React plugin
- Replit-specific plugins for development (cartographer, dev-banner, runtime-error-modal)
- Tailwind CSS with PostCSS/Autoprefixer