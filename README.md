# Inventory Management System (Java)

This is a comprehensive inventory management system built with **Java Spring Boot** backend and vanilla **HTML/CSS/JavaScript** frontend. Static UI is served from the `public/` folder.

## ✅ Recent Fixes & Improvements

### Backend Enhancements
- ✅ **CORS Support**: Added `@CrossOrigin` to all controllers for cross-origin requests
- ✅ **Database**: SQLite connected and operational
- ✅ **API Health**: All endpoints tested and working
- ✅ **Swagger UI**: API documentation accessible at `/swagger-ui/index.html`

### Frontend Enhancements
- ✅ **Error Handling**: Comprehensive try-catch blocks on all API calls
- ✅ **Input Validation**: Required field validation before API submission
- ✅ **User Feedback**: Clear success/error messages with alerts
- ✅ **Confirmation Dialogs**: Delete operations require confirmation
- ✅ **Form Reset**: Forms clear after successful operations
- ✅ **Scope Fixes**: Fixed function scope issues in product update
- ✅ **API Documentation Link**: Corrected link to Swagger UI

## Architecture

- Controllers: Spring REST controllers for HTTP endpoints
- Repositories: Spring Data JPA for data access
- Entities: JPA entities mapped to SQLite tables
- OpenAPI: Springdoc generates Swagger UI

## Technologies Used

- Java 17, Spring Boot 3
- SQLite database
- Hibernate ORM (JPA)
- Springdoc OpenAPI (Swagger UI)

## Database Schema

- Products: id, name, category, price, stock_quantity, threshold, supplier_id
- Suppliers: id, name, contact_info
- Transactions: id, product_id, quantity, type(in/out), date

## API Endpoints

### Products
- GET `/api/products`
- GET `/api/products/{id}`
- POST `/api/products`
- PUT `/api/products/{id}`
- DELETE `/api/products/{id}`

### Suppliers
- GET `/api/suppliers`
- GET `/api/suppliers/{id}`
- POST `/api/suppliers`
- PUT `/api/suppliers/{id}`
- DELETE `/api/suppliers/{id}`

### Transactions
- GET `/api/transactions`
- POST `/api/transactions/stock-in`
- POST `/api/transactions/stock-out`
- GET `/api/transactions/product/{productId}`

### Inventory
- GET `/api/inventory/status`
- GET `/api/inventory/low-stock`

## Getting Started

1. Install Java and Maven (macOS: `brew install maven`)
2. Start the server:
   - `cd java`
   - `mvn spring-boot:run`
3. Open the app at: `http://localhost:8080/`
4. Swagger UI: `http://localhost:8080/swagger-ui/index.html`
5. API Docs JSON: `http://localhost:8080/v3/api-docs`

## Notes

- The Node.js backend has been removed; the project now runs purely on Java.
- Static UI files remain under `public/` and are served by Spring Boot.
 
## Configuration

Set in `java/src/main/resources/application.properties`:

- `spring.web.resources.static-locations=file:../public/`
- `spring.datasource.url=jdbc:sqlite:../database.sqlite`