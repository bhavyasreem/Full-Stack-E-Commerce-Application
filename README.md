# QuantumShop - Full Stack E-Commerce Application

QuantumShop is a luxury, next-generation Full Stack E-Commerce Application. It features a robust Django REST API backend connected to a MongoDB Atlas cluster, and a premium glassmorphic Vanilla HTML5/CSS3/JavaScript (ES6) frontend integrated using the Fetch API.

---

## 🚀 Key Features

* **Customer Authentication**: Secure customer registration and login with local session state tracking.
* **Product Catalog**: Advanced search by keywords, sidebar category filters, brand matching, and price range sliders.
* **Shopping Cart**: Real-time quantity controls, unit price calculations, tax (18% GST) adjustments, and item removals.
* **Order Checkout & Tracking**: Billing address updates, multiple payment method options (UPI, Credit/Debit Cards, Cash on Delivery, Net Banking), and a step-by-step visual tracking timeline.
* **Product Reviews & Ratings**: Dynamic detail modal displaying previous reviews, calculating average rating stars, and enabling review submission.
* **Wishlist Management**: Personalized wishlists saved on product cards and persisted directly in the user's MongoDB document.
* **Dual-Mode Dashboard**:
  - **Customer View**: Displays total orders, active shipments, delivered shipments, and user wishlist cards.
  - **Admin View**: Interactive admin dashboard panels displaying database logs in tables with complete CRUD (Create, Read, Update, Delete) capability for **Customers**, **Categories**, **Products**, **Active Carts**, and **Orders**.

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, Vanilla CSS3 (Glassmorphism, Flexbox, Grid, CSS Variables), JavaScript (ES6), Fetch API.
* **Backend**: Django, Django REST Framework, Function-Based Views (FBVs).
* **Database**: MongoDB Atlas using `PyMongo` driver.
* **Configuration**: `.env` file for secure credentials storage.

---

## 📂 Project Folder Structure

```
ECommerceApplication/
│
├── Backend/
│     ├── .env                   # Environment variables (connection strings, ports)
│     ├── db.py                  # PyMongo client setup & auto-seeding logic
│     ├── views.py               # 20 CRUD Function-Based REST API Views
│     ├── urls.py                # Flat Django API routing
│     ├── settings.py            # CORS permissions & Django apps configurations
│     ├── wsgi.py / asgi.py      # WSGI/ASGI entry points
│     └── manage.py              # Django CLI utility
│
└── Frontend/
      ├── index.html             # Home page with hero banner & category list
      ├── login.html             # Account access login form
      ├── register.html          # Registration form
      ├── products.html          # Product catalogue page with filters
      ├── cart.html              # Shopping cart page
      ├── checkout.html          # Shipping & payment gateway form
      ├── orders.html            # Order history and delivery tracker timeline
      ├── dashboard.html         # Combined User Dashboard & Admin Panel
      ├── style.css              # Custom styling sheet (Luxury Dark-Indigo Theme)
      └── script.js              # Fetch client handlers and panel renders
```

---

## ⚙️ Installation & Setup Instructions

### 1. Backend Server Setup
Navigate to the `Backend` directory:
```bash
cd Backend
```

Install the required python packages:
```bash
pip install django pymongo dnspython django-cors-headers djangorestframework python-dotenv requests
```

Create a `.env` file in the `Backend` folder:
```env
MONGO_URI=.....
PORT=8000
```

Start the Django API server:
```bash
python manage.py runserver 127.0.0.1:8000
```
*Note: The database seeds automatically on the first server load, creating 1 Admin User (`admin@gmail.com` / `.....`), 1 regular customer (`rahul@gmail.com` / `....`), 3 default categories, and 3 starter products.*

### 2. Frontend Server Setup
Since the frontend uses AJAX Fetch requests to communicate with the backend, you should run it over a local HTTP server to avoid security origin blocks.

Navigate to the `Frontend` directory:
```bash
cd Frontend
```

Start a python HTTP server:
```bash
python -m http.server 8080
```

Open your browser and navigate to:
```url
http://127.0.0.1:8080/index.html
```

---

## 🧪 Integration API Testing

An automated integration script is included to test all 20 REST API CRUD operations in a single run. To execute it:
```bash
python -u "C:\Users\kusum\.gemini\antigravity-ide\brain\fbfee730-09ba-463a-96c6-10a28b0d5ec4\scratch\test_apis.py"
```

### Supported API Endpoints

| Module | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Customers** | POST | `/customers/add/` | Register new customer |
| | GET | `/customers/` | List all customers |
| | PUT | `/customers/update/<id>/` | Update customer info |
| | DELETE | `/customers/delete/<id>/` | Delete customer by ID |
| | POST | `/customers/login/` | Verify credentials |
| **Categories**| POST | `/categories/add/` | Create product category |
| | GET | `/categories/` | List categories |
| | PUT | `/categories/update/<id>/` | Edit category details |
| | DELETE | `/categories/delete/<id>/` | Remove category |
| **Products** | POST | `/products/add/` | Create a new product |
| | GET | `/products/` | Get products list (supports filters) |
| | PUT | `/products/update/<id>/` | Edit product properties |
| | DELETE | `/products/delete/<id>/` | Remove product |
| | POST | `/products/<id>/reviews/`| Add star rating review |
| **Cart** | POST | `/cart/add/` | Add item to shopping cart |
| | GET | `/cart/` | Fetch cart items by customer |
| | PUT | `/cart/update/<id>/` | Adjust item quantity |
| | DELETE | `/cart/delete/<id>/` | Remove cart item |
| **Orders** | POST | `/orders/add/` | Submit checkout order |
| | GET | `/orders/` | List all orders |
| | PUT | `/orders/update/<id>/` | Change shipment/payment status |
| | DELETE | `/orders/delete/<id>/` | Remove order |
