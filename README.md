# Inventory Management System (Java)

Java Spring Boot backend providing APIs for managing products, suppliers, transactions, and inventory status. Static UI is served from the `public/` folder.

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