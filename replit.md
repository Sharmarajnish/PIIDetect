# Overview

PII Guardian is a comprehensive data security application that scans files and repositories for Personally Identifiable Information (PII) and secrets. The application provides real-time detection of sensitive data patterns using AI-powered analysis, helping organizations protect against data leaks and maintain compliance. It features a modern web interface for file upload, repository scanning, alert management, and detailed analytics with comprehensive dashboard views.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side application is built with **React 18** using TypeScript, providing a modern single-page application experience. The UI leverages **shadcn/ui** components built on top of **Radix UI** primitives for accessibility and consistency. **Tailwind CSS** handles styling with a custom design system using CSS variables for theming. State management is handled through **TanStack Query** for server state and React's built-in state for local component state. Navigation is implemented using **Wouter** as a lightweight router.

## Backend Architecture
The server follows a **REST API** pattern built with **Express.js** and TypeScript. The application uses an **in-memory storage** implementation that can be easily swapped for a persistent database solution. File uploads are handled through **Multer** middleware, and the server includes comprehensive error handling and request logging. The API provides endpoints for scans, alerts, repositories, and metrics with proper HTTP status codes and JSON responses.

## Data Storage Strategy
Currently implements an **in-memory storage** pattern with a well-defined interface (`IStorage`) that abstracts storage operations. The schema is defined using **Drizzle ORM** with PostgreSQL types, ready for database migration. The storage layer supports scans, alerts, repositories, and metrics with proper relationships and indexing considerations. Data models include comprehensive tracking of PII detections, scan history, and security alerts.

## PII Detection Engine
The core detection system uses **pattern matching** with regular expressions to identify various types of sensitive data including emails, SSNs, credit cards, phone numbers, API keys, AWS access keys, GitHub tokens, and JWT tokens. Each detection includes confidence scoring, context capture, and precise location tracking. The system is designed to be extensible for additional detection patterns and machine learning integration.

## File Processing Pipeline
Supports multiple file formats (.pdf, .doc, .docx, .txt, .json, .csv, .js, .ts, .py) with drag-and-drop upload interface. Files are processed through a scanning pipeline that extracts content, runs PII detection algorithms, generates alerts based on findings, and stores results with metadata. Progress tracking and real-time status updates are provided during processing.

## Build and Development Setup
Uses **Vite** for development and production builds with hot module replacement. **ESBuild** handles server-side bundling for production deployment. TypeScript compilation is configured for both client and server code with shared type definitions. The project includes path aliases for clean imports and proper module resolution.

# External Dependencies

## UI Component Libraries
- **@radix-ui/react-*** - Accessible UI primitives for dialogs, dropdowns, forms, and interactive components
- **shadcn/ui** - Pre-built component library with consistent design patterns
- **Tailwind CSS** - Utility-first CSS framework with custom design tokens
- **Lucide React** - Icon library for consistent iconography

## Data Fetching and State Management
- **@tanstack/react-query** - Server state management with caching, background updates, and optimistic updates
- **React Hook Form** - Form handling with validation and performance optimization
- **@hookform/resolvers** - Form validation resolvers for schema validation

## Backend Services
- **Express.js** - Web application framework for REST API endpoints
- **Multer** - Middleware for handling multipart/form-data file uploads
- **Drizzle ORM** - Type-safe database toolkit with PostgreSQL support (configured but not yet connected)

## Database Infrastructure
- **@neondatabase/serverless** - Serverless PostgreSQL database connection (ready for deployment)
- **connect-pg-simple** - PostgreSQL session store for Express sessions
- **drizzle-kit** - Database migration and schema management tools

## Development Tools
- **Vite** - Build tool and development server with fast hot reload
- **TypeScript** - Type safety across client and server code
- **ESBuild** - Fast JavaScript bundler for production builds
- **@replit/vite-plugin-*** - Replit-specific development enhancements

## Utility Libraries
- **date-fns** - Date manipulation and formatting utilities
- **clsx** - Conditional CSS class management
- **class-variance-authority** - Component variant management for styled components
- **zod** - Schema validation for API requests and responses