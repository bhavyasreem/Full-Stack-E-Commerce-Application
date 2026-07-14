import os
import pymongo
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb+srv://Doremon_12:Dairymilk%400909@cluster0.zx7ka0h.mongodb.net/")

# Connect to MongoDB
try:
    client = pymongo.MongoClient(MONGO_URI)
    db = client['ecommerce_db']
    # Check connection
    client.admin.command('ping')
    print("Database connection successfully established.")
except Exception as e:
    print("Database connection error:", e)
    raise e

# Define collections
customers_col = db['customers']
categories_col = db['categories']
products_col = db['products']
cart_col = db['cart']
orders_col = db['orders']
counters_col = db['counters']

def get_next_id(collection_name, start_id=101):
    """
    Generate an autoincrement integer ID for collections using an atomic counters collection.
    """
    ret = counters_col.find_one_and_update(
        {'_id': collection_name},
        {'$inc': {'seq': 1}},
        upsert=True,
        return_document=pymongo.ReturnDocument.AFTER
    )
    if ret['seq'] == 1:
        # Initialize sequence at the requested start_id
        counters_col.update_one({'_id': collection_name}, {'$set': {'seq': start_id}})
        return start_id
    return ret['seq']

def seed_database():
    """
    Seed initial categories, products, and admin customer if they do not exist.
    """
    # 1. Seed Customer (Admin & Regular Customer)
    if customers_col.count_documents({}) == 0:
        # Clear counters
        counters_col.delete_one({'_id': 'customers'})
        
        # Seed admin
        admin_id = get_next_id('customers', 100)
        customers_col.insert_one({
            "customer_id": admin_id,
            "full_name": "System Admin",
            "email": "admin@gmail.com",
            "phone": "9999999999",
            "address": "E-Commerce Head Office",
            "password": "admin123", # simple plain password for dev ease
            "is_admin": True
        })
        
        # Seed test customer
        cust_id = get_next_id('customers', 101)
        customers_col.insert_one({
            "customer_id": cust_id,
            "full_name": "Rahul Sharma",
            "email": "rahul@gmail.com",
            "phone": "9876543210",
            "address": "Hyderabad",
            "password": "rahul123",
            "is_admin": False
        })
        print("Customers seeded.")

    # 2. Seed Categories
    if categories_col.count_documents({}) == 0:
        counters_col.delete_one({'_id': 'categories'})
        
        cat_id1 = get_next_id('categories', 201)
        categories_col.insert_one({
            "category_id": cat_id1,
            "category_name": "Electronics",
            "description": "Mobiles, Laptops, Accessories"
        })
        
        cat_id2 = get_next_id('categories', 202)
        categories_col.insert_one({
            "category_id": cat_id2,
            "category_name": "Fashion",
            "description": "Clothing, Shoes, Accessories"
        })
        
        cat_id3 = get_next_id('categories', 203)
        categories_col.insert_one({
            "category_id": cat_id3,
            "category_name": "Home & Kitchen",
            "description": "Furniture, Kitchenware, Decor"
        })
        print("Categories seeded.")

    # 3. Seed Products
    if products_col.count_documents({}) <= 3:
        # If we have existing products, clean them to start fresh with all 13 products
        products_col.delete_many({})
        counters_col.delete_one({'_id': 'products'})
        
        # Seed Samsung phone
        prod_id1 = get_next_id('products', 301)
        products_col.insert_one({
            "product_id": prod_id1,
            "product_name": "Samsung Galaxy S25",
            "category": "Electronics",
            "brand": "Samsung",
            "price": 79999,
            "stock": 50,
            "image_url": "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
            "description": "Latest Samsung flagship smartphone",
            "rating": 4.8,
            "reviews": [
                {"customer_name": "Rahul Sharma", "rating": 5, "comment": "Amazing display and camera!"}
            ]
        })
        
        # Seed laptop
        prod_id2 = get_next_id('products', 302)
        products_col.insert_one({
            "product_id": prod_id2,
            "product_name": "MacBook Air M3",
            "category": "Electronics",
            "brand": "Apple",
            "price": 114900,
            "stock": 30,
            "image_url": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
            "description": "Supercharged by Apple M3 chip, thin and light laptop.",
            "rating": 4.9,
            "reviews": []
        })

        # Seed Fashion product
        prod_id3 = get_next_id('products', 303)
        products_col.insert_one({
            "product_id": prod_id3,
            "product_name": "Premium Leather Jacket",
            "category": "Fashion",
            "brand": "Zara",
            "price": 5999,
            "stock": 100,
            "image_url": "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
            "description": "Genuine leather jacket with sleek zippers.",
            "rating": 4.5,
            "reviews": []
        })

        # 10 More Products
        extra_products = [
            {
                "product_name": "iPhone 15 Pro",
                "category": "Electronics",
                "brand": "Apple",
                "price": 129900,
                "stock": 40,
                "image_url": "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=500&auto=format&fit=crop&q=60",
                "description": "Titanium design, A17 Pro chip, customizable Action button.",
                "rating": 4.7,
                "reviews": []
            },
            {
                "product_name": "Sony WH-1000XM5 Headphones",
                "category": "Electronics",
                "brand": "Sony",
                "price": 29990,
                "stock": 80,
                "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60",
                "description": "Industry leading noise canceling wireless headphones.",
                "rating": 4.6,
                "reviews": []
            },
            {
                "product_name": "iPad Pro M4",
                "category": "Electronics",
                "brand": "Apple",
                "price": 99900,
                "stock": 25,
                "image_url": "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=500&auto=format&fit=crop&q=60",
                "description": "Ultra thin design, breakthrough Ultra Retina XDR display, supercharged M4.",
                "rating": 4.8,
                "reviews": []
            },
            {
                "product_name": "Nike Air Zoom Running Shoes",
                "category": "Fashion",
                "brand": "Nike",
                "price": 8999,
                "stock": 150,
                "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=60",
                "description": "High performance running shoes with reactive Zoom foam.",
                "rating": 4.4,
                "reviews": []
            },
            {
                "product_name": "Fossil Minimalist Steel Watch",
                "category": "Fashion",
                "brand": "Fossil",
                "price": 11999,
                "stock": 60,
                "image_url": "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500&auto=format&fit=crop&q=60",
                "description": "Elegant stainless steel case with premium analog quartz dials.",
                "rating": 4.3,
                "reviews": []
            },
            {
                "product_name": "Ray-Ban Polarized Sunglasses",
                "category": "Fashion",
                "brand": "Ray-Ban",
                "price": 9490,
                "stock": 75,
                "image_url": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&auto=format&fit=crop&q=60",
                "description": "Classic aviator shape with protective polarized filters.",
                "rating": 4.5,
                "reviews": []
            },
            {
                "product_name": "Levi's Denim Trucker Jacket",
                "category": "Fashion",
                "brand": "Levi's",
                "price": 4599,
                "stock": 120,
                "image_url": "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=500&auto=format&fit=crop&q=60",
                "description": "Authentic structured cotton denim trucker jacket.",
                "rating": 4.6,
                "reviews": []
            },
            {
                "product_name": "Philips Drip Coffee Maker",
                "category": "Home & Kitchen",
                "brand": "Philips",
                "price": 6999,
                "stock": 45,
                "image_url": "https://images.unsplash.com/photo-1517256064527-09c53b2d0bc6?w=500&auto=format&fit=crop&q=60",
                "description": "Smart brewing drip coffee maker with aroma twister.",
                "rating": 4.2,
                "reviews": []
            },
            {
                "product_name": "Featherlite Ergonomic Office Chair",
                "category": "Home & Kitchen",
                "brand": "Featherlite",
                "price": 14999,
                "stock": 35,
                "image_url": "https://images.unsplash.com/photo-1505797149-43b0069ec26b?w=500&auto=format&fit=crop&q=60",
                "description": "High back mesh office chair with lumbar support adjustments.",
                "rating": 4.5,
                "reviews": []
            },
            {
                "product_name": "Philips Digital Air Fryer",
                "category": "Home & Kitchen",
                "brand": "Philips",
                "price": 8599,
                "stock": 55,
                "image_url": "https://images.unsplash.com/photo-1621972750749-0fbb1abb7736?w=500&auto=format&fit=crop&q=60",
                "description": "Healthy frying with Rapid Air technology and touch control.",
                "rating": 4.7,
                "reviews": []
            }
        ]

        for p_data in extra_products:
            p_data["product_id"] = get_next_id('products', 301)
            products_col.insert_one(p_data)
            
        print("Products seeded with 10 extra items.")

# Run seeding on load
seed_database()
