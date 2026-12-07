# Biotech Procurement Platform

### Team name: Undecided
(*Yeah, it is exactly called undecided*)

## Team Members and Contributions:
#### - Simon Cochran
Implemented US1: User login system which allows a user to select customer or vendor then login to their account. They are then able to see some of their account information by clicking on a url next to the login button or by clicking the account tab on the menu. I also implemented US10: vendor contact and order log which allows only customers to view their history of vendors they have ordered from by clicking on the Vendors tab on the menu. I created the deployment diagram as well.

#### - Kelly Zheng Feng
Contributed to the backend environment setup and implemented product search functionality. Primarily worked on the order processing flow, including adding products to the shopping cart, managing cart items, placing orders, and implementing a frontend-based simulated payment system. Also improved some pages layout, contributed to README documentation throughout the project, and tested the shopping cart and checkout functionality.

#### - Naresh Kharel
implemented US2 and US9 throughout the frontend and backend. US2 was generally learning to use lombok to speed up the process with the controllers. There was also using the websockets and the @stomp to make it possible for both public and private chats between users. With US9, I implemented a way to cancel orders as long as they haven't been shipped or delivered from the vendor side. Vendor also cannot do anything to change a canceled order. This has been tested and seems to be working fine for all intents and purposes. 

#### - Wanzi Xiao
Implemented US5 and US8 across the frontend and backend. For US5, I connected product detail pages to vendor profiles and added a link that opens the vendor’s official website in a new tab when a URL is available. For US8, I built the order status workflow so vendors can update their own orders and customers can see the saved status on the order details page. I also added a fixed, collapsible sidebar that gives users access to Account and Orders from anywhere in the app.

## Project Purpose
This project aims to build a procurement platform to improve the efficiency of the purchasing process. The platform will help lab members find and compare products from different vendors, organize purchasing information, and better manage their orders in one place.

## One thing we are unsure about 
Our platform depends on vendors being willing to join and participate. However, we are unsure whether all vendors would agree to use the platform. For this project, we will assume that all of Cello's Lab's existing vendors are willing to participate.

## Tech Stack

| Layer | Technology |
|---|---|
| Programming Language | Java |
| Frontend | React |
| Backend | Spring Boot |
| Database | PostgreSQL |
| APIs / External Services | TBD |
| Deployment / Hosting | TBD |
| Local Database Environment | Docker Compose |

## Architecture

The system architecture follows the subsystem decomposition developed in Sprint 3. The platform consists of eight subsystems:

| Subsystem | Responsibility | Folder |
|---|---|---|
| Authentication | User login and password reset | `backend/src/main/java/com/biotech/procurement/authentication/` |
| BuyerAccount | Buyer profile management | `backend/src/main/java/com/biotech/procurement/buyeraccount/` |
| VendorAccount | Vendor profiles and information | `backend/src/main/java/com/biotech/procurement/vendoraccount/` |
| ProductServices | Product search, details, and price comparison | `backend/src/main/java/com/biotech/procurement/productservices/` |
| OrderProcessing | Shopping cart, order placement, and cancellation | `backend/src/main/java/com/biotech/procurement/orderprocessing/` |
| OrderStatus | Order tracking and status updates | `backend/src/main/java/com/biotech/procurement/orderstatus/` |
| Payment | Payment processing | `backend/src/main/java/com/biotech/procurement/payment/` |
| Chat | Communication between buyers and vendors | `backend/src/main/java/com/biotech/procurement/chat/` |

The frontend is organized under `frontend/`, while database initialization scripts are stored in `database/init/`.

### Subsystem Decomposition Diagram

<img width="1316" height="1242" alt="UML Decomposition Diagram" src="https://github.com/user-attachments/assets/0108a650-939c-44be-8767-ae14eb3c73f7" />


### Deployment Diagram

![Deployment Diagram](docs/architecture/Sprint%204%20UML%20Deployment%20Diagram.jpg)


## How to Run the Project

### Prerequisites
- Java JDK 21 or later
- Maven Wrapper (included)
- Git
- Node.js 22 and npm

### Setup and Run

1. Clone the repository:

   ```bash
   git clone https://github.com/Ankyct/biotech-procurement-platform.git
   ```

2. Start the backend:

   ```bash
   cd biotech-procurement-platform/backend
   ```

   **Windows:**
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

   **macOS/Linux:**
   ```bash
   ./mvnw spring-boot:run
   ```

   The backend runs at `http://localhost:8080`.

3. Open another terminal and start the frontend:

   From the repository root:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

4. Open `http://localhost:5173` in your browser.

Users can search for products and services using the search bar and click a product to view its details.

### API Endpoints

The backend runs at `http://localhost:8080`. The following endpoints can be tested directly in a browser:

- `GET /api/products` — Returns a message confirming the ProductServices API is running.
- `GET /api/products/search?keyword=PCR` — Searches products by name or description.
- `GET /api/products/{id}` — Returns the details of a product by its ID.

Example URLs:

- http://localhost:8080/api/products
- http://localhost:8080/api/products/search?keyword=PCR
- http://localhost:8080/api/products/2

Currently, product search and product details use in-memory sample data. PostgreSQL integration will be added later.  

## Current Implementation Status

### What Works
- Spring Boot backend and React frontend.
- Product search by name or description.
- Partial and case-insensitive keyword matching.
- Search results displayed as product cards.
- Product details page showing vendor, price, description, and specifications.
- Navigation from search results to product details.
- GitHub Actions CI for backend builds and automated tests.

### What Is Not Implemented Yet
- Backend integration with PostgreSQL.
- Business logic for the remaining subsystems.
- Production hosting and database-backed product details.


## US4: Product and service details

The in-memory demo catalog includes two products and one service. It does not read
PostgreSQL; its IDs are independent of the database seed IDs. Prices use USD for
this MVP. `GET /api/products/{id}` returns `id`, `name`, `description`, `price`,
`vendor`, and a string-to-string `specifications` object. Missing numeric IDs return
404; malformed IDs return 400. The existing `/api/products` skeleton response remains
unchanged.

Run the backend and frontend as described in the How to Run section.

Users can search for products on the homepage and click a result to open `/products/{id}`. 
The detail page fetches product information from the backend and supports loading, not found, 
and retry states. Vite proxies `/api` to `localhost:8080`.

Product Search (US3) and Product Details (US4) are now integrated. 
Both features currently use the same in-memory sample data. Production hosting must serve
`index.html` for frontend routes and forward `/api` requests to Spring Boot.

Validation (also run by pull request CI):

```sh
cd backend
bash ./mvnw -B -ntp clean verify
cd ../frontend
npm ci
npm test
npm run build
```

## US3: Search for Products and Services

Users can search for products and services by entering a keyword in the search bar. The search supports partial and case-insensitive matching by product name or description.

Matching results are displayed as cards showing the product name, vendor, price, and description. Clicking a product opens its Product Details page.

The backend provides `GET /api/products/search?keyword=PCR` for product searches.

Currently, the search uses in-memory sample data. PostgreSQL integration will be added later.


## US1: Login to Profile

Users can click login at the top right of the application to login to their account. 

You may switch between a customer and vendor login by clicking on either the Customer or Vendor selection tabs above the login asking for email and password.

As of right now, this is only implemented as a demo and you may try logging in with the following inputs:

customer email: `customer@example.com`
customer password: `customer123`

vendor email: `vendor@example.com`
vendor password: `vendor123`

Upon logging in, a new link pops up next to the now log out button and displays the users preferred name and account type.

Clicking on this will display the users profile, showing their email, preferred name, lab/company they are affiliated with, and account type. 

Additional demo vendor accounts are available for testing vendor-specific orders:

- **Vendor 1 (Example BioSupplier)**
  - Email: `vendor@example.com`
  - Password: `vendor123`
  - Products: PCR Kit

- **Vendor 2 (Example Vendor)**
  - Email: `vendor2@example.com`
  - Password: `vendor123`
  - Products: Sterile Pipette Tips

- **Vendor 3 (Example Lab Services)**
  - Email: `vendor3@example.com`
  - Password: `vendor123`
  - Services: Pipette Calibration Service

Each vendor can only view and manage orders associated with their own products or services.


## US6: Shopping Cart

Customers can add products and services to their shopping cart from the search results or product detail pages.

- Add products to the cart and adjust quantities.
- View cart items, prices, quantities, subtotals, and total price.
- Remove products from the cart.
- Cart data is saved in the H2 database.

**User Roles:**
- **Customer:** Can view and manage their cart.
- **Vendor:** Cannot see or use shopping cart features.
- **Guest:** Can see Cart and Add to Cart, but must log in before using them.

## US7: Place an Order

Customers can select specific products from their shopping cart and proceed to checkout. The system calculates the total price based on the selected items and quantities. Once checkout is completed successfully, the system generates a unique order number, saves the order details, and associates each order with the corresponding vendor. Purchased items are removed from the cart, while unselected items remain. Customers can then view their orders, including product details, quantities, prices, and order statuses, in the Orders section.

## US12: Pay for an Order

Customers can complete checkout through a frontend-based simulated payment system that offers Credit/Debit Card, PayPal, and Venmo as payment options. The payment popup allows users to simulate either a successful or failed transaction without connecting to a real payment gateway. If the payment succeeds, the system displays a confirmation and proceeds with order creation through the backend. If it fails, an error message is displayed, no order is created, and the shopping cart remains unchanged so customers can try again. No real payment transactions are processed.

## US5: Access to Vendor's Official Website

Customers can access a vendor's official website to learn more about the vendor and its products or services.

If a website URL is available, a clickable link is displayed on the vendor's profile. Clicking the link opens the vendor's official website in a new browser tab without leaving the procurement platform.

## US8: Update Order Status

Vendors can update the status of confirmed orders to keep customers informed about their order progress.

Vendors can select an order and update its status to one of the following:

- Preparing
- Shipped
- Out for Delivery
- Delivered

The updated order status is saved by the system. Customers can view the updated status on their order details page to track the progress of their orders.


## US10: View Vendor Contact and Order Log

Customers are given a new tab on the left sidebar menu called "Vendors" where they can view their vendor contact log.

- A customer is able to see all vendors they have previously contacted.
- Each vendor will have a link to their information and website.
- Each vendor will also have an information bubble telling the customer how they interacted with the vendor in the past.

## US9:Cancel an order

Customers are given a cancel button on confirmed orders that haven't been shipped or delivered. There is a pop-up to ensure that canceling the order is the intent of the customer as well. 

- A customer can click on a 'cancel' button to cancel confirmed orders (note that this is only for PCR Kits, the other items haven't been done currently)
- A vendor cannot change the status of a canceled order

The system changes the status of the order to "canceled" after the customer confirms they wish to cancel the order. 


## US2: Send messages in chat panel

There is a chat panel to interact with other users of the system. usernames can be set to anything that individual user sets it too. The chat panel is not generally accessible with the side bar and such, can only be accessed through the url by adding '/chat' to the end of the localhost url. 

- Users can set username
- Users are able to send public and private messages whether to one another (private) or just for everyone else in the chatroom to see. 