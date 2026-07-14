import json
from datetime import datetime
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from db import (
    customers_col, categories_col, products_col, cart_col, orders_col,
    get_next_id
)

# Helper function to serialize Mongo records
def mongo_to_json(data):
    if data is None:
        return None
    if isinstance(data, list):
        return [mongo_to_json(d) for d in data]
    data = dict(data)
    if '_id' in data:
        data['_id'] = str(data['_id'])
    return data


# =====================================================================
# MODULE 1 - CUSTOMER MANAGEMENT
# =====================================================================

@csrf_exempt
@api_view(['POST'])
def customer_add(request):
    """
    POST /customers/add/
    Register a new customer
    """
    try:
        data = request.data
        required_fields = ['full_name', 'email', 'phone', 'address', 'password']
        for field in required_fields:
            if field not in data:
                return Response({"error": f"Missing required field: {field}"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if email already exists
        if customers_col.find_one({"email": data['email'].strip().lower()}):
            return Response({"error": "A customer with this email already exists"}, status=status.HTTP_400_BAD_REQUEST)
        
        customer_id = data.get('customer_id') or get_next_id('customers', 101)
        customer_doc = {
            "customer_id": int(customer_id),
            "full_name": data['full_name'].strip(),
            "email": data['email'].strip().lower(),
            "phone": data['phone'].strip(),
            "address": data['address'].strip(),
            "password": data['password'].strip(),
            "is_admin": data.get('is_admin', False),
            "wishlist": [] # Initialize empty wishlist
        }
        
        customers_col.insert_one(customer_doc)
        return Response(mongo_to_json(customer_doc), status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def customer_list(request):
    """
    GET /customers/
    List all registered customers
    """
    try:
        customers = list(customers_col.find({}))
        return Response(mongo_to_json(customers), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['PUT'])
def customer_update(request, id):
    """
    PUT /customers/update/<id>/
    Update customer details by customer_id
    """
    try:
        data = request.data
        customer_id = int(id)
        
        customer = customers_col.find_one({"customer_id": customer_id})
        if not customer:
            return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)
        
        # Build update fields (only fields matching the schema)
        update_fields = {}
        for field in ['full_name', 'email', 'phone', 'address', 'password', 'is_admin', 'wishlist']:
            if field in data:
                if field == 'email':
                    update_fields[field] = data[field].strip().lower()
                else:
                    update_fields[field] = data[field]
        
        if not update_fields:
            return Response({"error": "No update fields provided"}, status=status.HTTP_400_BAD_REQUEST)
        
        customers_col.update_one({"customer_id": customer_id}, {"$set": update_fields})
        updated_customer = customers_col.find_one({"customer_id": customer_id})
        return Response(mongo_to_json(updated_customer), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['DELETE'])
def customer_delete(request, id):
    """
    DELETE /customers/delete/<id>/
    Delete customer by customer_id
    """
    try:
        customer_id = int(id)
        result = customers_col.delete_one({"customer_id": customer_id})
        if result.deleted_count == 0:
            return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": f"Customer with ID {customer_id} successfully deleted"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['POST'])
def customer_login(request):
    """
    POST /customers/login/
    Authenticate customer
    """
    try:
        data = request.data
        email = data.get('email', '').strip().lower()
        password = data.get('password', '').strip()
        
        if not email or not password:
            return Response({"error": "Email and password are required"}, status=status.HTTP_400_BAD_REQUEST)
            
        customer = customers_col.find_one({"email": email, "password": password})
        if not customer:
            return Response({"error": "Invalid email or password"}, status=status.HTTP_401_UNAUTHORIZED)
            
        return Response(mongo_to_json(customer), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# =====================================================================
# MODULE 2 - CATEGORY MANAGEMENT
# =====================================================================

@csrf_exempt
@api_view(['POST'])
def category_add(request):
    """
    POST /categories/add/
    Add a new product category
    """
    try:
        data = request.data
        if 'category_name' not in data:
            return Response({"error": "category_name is required"}, status=status.HTTP_400_BAD_REQUEST)
            
        # Check duplicate category name
        if categories_col.find_one({"category_name": data['category_name'].strip()}):
            return Response({"error": "Category already exists"}, status=status.HTTP_400_BAD_REQUEST)

        category_id = data.get('category_id') or get_next_id('categories', 201)
        category_doc = {
            "category_id": int(category_id),
            "category_name": data['category_name'].strip(),
            "description": data.get('description', '').strip()
        }
        categories_col.insert_one(category_doc)
        return Response(mongo_to_json(category_doc), status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def category_list(request):
    """
    GET /categories/
    List all categories
    """
    try:
        categories = list(categories_col.find({}))
        return Response(mongo_to_json(categories), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['PUT'])
def category_update(request, id):
    """
    PUT /categories/update/<id>/
    Update category details by category_id
    """
    try:
        data = request.data
        category_id = int(id)
        
        category = categories_col.find_one({"category_id": category_id})
        if not category:
            return Response({"error": "Category not found"}, status=status.HTTP_404_NOT_FOUND)
            
        update_fields = {}
        for field in ['category_name', 'description']:
            if field in data:
                update_fields[field] = data[field].strip()
                
        if not update_fields:
            return Response({"error": "No update fields provided"}, status=status.HTTP_400_BAD_REQUEST)
            
        categories_col.update_one({"category_id": category_id}, {"$set": update_fields})
        updated_category = categories_col.find_one({"category_id": category_id})
        return Response(mongo_to_json(updated_category), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['DELETE'])
def category_delete(request, id):
    """
    DELETE /categories/delete/<id>/
    Delete category by category_id
    """
    try:
        category_id = int(id)
        result = categories_col.delete_one({"category_id": category_id})
        if result.deleted_count == 0:
            return Response({"error": "Category not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": f"Category {category_id} successfully deleted"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# =====================================================================
# MODULE 3 - PRODUCT MANAGEMENT
# =====================================================================

@csrf_exempt
@api_view(['POST'])
def product_add(request):
    """
    POST /products/add/
    Add a new product
    """
    try:
        data = request.data
        required = ['product_name', 'category', 'brand', 'price', 'stock']
        for field in required:
            if field not in data:
                return Response({"error": f"Missing required field: {field}"}, status=status.HTTP_400_BAD_REQUEST)
                
        product_id = data.get('product_id') or get_next_id('products', 301)
        product_doc = {
            "product_id": int(product_id),
            "product_name": data['product_name'].strip(),
            "category": data['category'].strip(),
            "brand": data['brand'].strip(),
            "price": float(data['price']),
            "stock": int(data['stock']),
            "image_url": data.get('image_url', '').strip() or "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60",
            "description": data.get('description', '').strip(),
            "rating": float(data.get('rating', 0.0)),
            "reviews": data.get('reviews', [])
        }
        products_col.insert_one(product_doc)
        return Response(mongo_to_json(product_doc), status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def product_list(request):
    """
    GET /products/
    List all products with search & filters (Bonus Feature 1)
    """
    try:
        query = {}
        
        # Search filter (matches name, description or brand)
        search_q = request.GET.get('search')
        if search_q:
            query["$or"] = [
                {"product_name": {"$regex": search_q, "$options": "i"}},
                {"description": {"$regex": search_q, "$options": "i"}},
                {"brand": {"$regex": search_q, "$options": "i"}}
            ]
            
        # Category filter
        cat_q = request.GET.get('category')
        if cat_q:
            query["category"] = cat_q
            
        # Brand filter
        brand_q = request.GET.get('brand')
        if brand_q:
            query["brand"] = brand_q
            
        # Price range filter
        min_price = request.GET.get('min_price')
        max_price = request.GET.get('max_price')
        if min_price or max_price:
            price_query = {}
            if min_price:
                price_query["$gte"] = float(min_price)
            if max_price:
                price_query["$lte"] = float(max_price)
            query["price"] = price_query
            
        products = list(products_col.find(query))
        return Response(mongo_to_json(products), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['PUT'])
def product_update(request, id):
    """
    PUT /products/update/<id>/
    Update product by product_id
    """
    try:
        data = request.data
        product_id = int(id)
        
        product = products_col.find_one({"product_id": product_id})
        if not product:
            return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)
            
        update_fields = {}
        for field in ['product_name', 'category', 'brand', 'price', 'stock', 'image_url', 'description', 'rating', 'reviews']:
            if field in data:
                if field in ['price', 'rating']:
                    update_fields[field] = float(data[field])
                elif field == 'stock':
                    update_fields[field] = int(data[field])
                elif field == 'reviews':
                    update_fields[field] = data[field]
                else:
                    update_fields[field] = data[field].strip()
                    
        if not update_fields:
            return Response({"error": "No update fields provided"}, status=status.HTTP_400_BAD_REQUEST)
            
        products_col.update_one({"product_id": product_id}, {"$set": update_fields})
        updated_product = products_col.find_one({"product_id": product_id})
        return Response(mongo_to_json(updated_product), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['DELETE'])
def product_delete(request, id):
    """
    DELETE /products/delete/<id>/
    Delete product by product_id
    """
    try:
        product_id = int(id)
        result = products_col.delete_one({"product_id": product_id})
        if result.deleted_count == 0:
            return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": f"Product {product_id} successfully deleted"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['POST'])
def add_review(request, id):
    """
    POST /products/<id>/reviews/
    Add a product review and recalculate average rating (Bonus Feature 3)
    """
    try:
        product_id = int(id)
        data = request.data
        
        customer_name = data.get('customer_name', 'Anonymous')
        rating = float(data.get('rating', 5.0))
        comment = data.get('comment', '').strip()
        
        product = products_col.find_one({"product_id": product_id})
        if not product:
            return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)
            
        reviews = product.get('reviews', [])
        reviews.append({
            "customer_name": customer_name,
            "rating": rating,
            "comment": comment,
            "date": datetime.now().strftime("%Y-%m-%d %H:%M")
        })
        
        # Recalculate average rating
        total_rating = sum([r['rating'] for r in reviews])
        avg_rating = round(total_rating / len(reviews), 1)
        
        products_col.update_one(
            {"product_id": product_id},
            {"$set": {"reviews": reviews, "rating": avg_rating}}
        )
        
        updated_product = products_col.find_one({"product_id": product_id})
        return Response(mongo_to_json(updated_product), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# =====================================================================
# MODULE 4 - SHOPPING CART MANAGEMENT
# =====================================================================

@csrf_exempt
@api_view(['POST'])
def cart_add(request):
    """
    POST /cart/add/
    Add product to cart
    """
    try:
        data = request.data
        required = ['customer_name', 'product_name', 'quantity', 'price', 'total_price']
        for field in required:
            if field not in data:
                return Response({"error": f"Missing required field: {field}"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if the product already exists in this customer's cart
        existing_item = cart_col.find_one({
            "customer_name": data['customer_name'].strip(),
            "product_name": data['product_name'].strip()
        })
        
        if existing_item:
            # Update quantity and recalculate total
            new_qty = existing_item['quantity'] + int(data['quantity'])
            new_total = new_qty * float(data['price'])
            cart_col.update_one(
                {"cart_id": existing_item['cart_id']},
                {"$set": {"quantity": new_qty, "total_price": new_total}}
            )
            updated_item = cart_col.find_one({"cart_id": existing_item['cart_id']})
            return Response(mongo_to_json(updated_item), status=status.HTTP_200_OK)
            
        # Create a new cart record
        cart_id = data.get('cart_id') or get_next_id('cart', 401)
        cart_doc = {
            "cart_id": int(cart_id),
            "customer_name": data['customer_name'].strip(),
            "product_name": data['product_name'].strip(),
            "quantity": int(data['quantity']),
            "price": float(data['price']),
            "total_price": float(data['total_price']),
            "image_url": data.get('image_url', '') # optional, helper for rendering cart images
        }
        cart_col.insert_one(cart_doc)
        return Response(mongo_to_json(cart_doc), status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def cart_list(request):
    """
    GET /cart/
    Get cart items. Supports filtering by customer_name
    """
    try:
        query = {}
        customer_name = request.GET.get('customer_name')
        if customer_name:
            query['customer_name'] = customer_name
            
        cart_items = list(cart_col.find(query))
        return Response(mongo_to_json(cart_items), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['PUT'])
def cart_update(request, id):
    """
    PUT /cart/update/<id>/
    Update cart item details by cart_id (like quantity)
    """
    try:
        data = request.data
        cart_id = int(id)
        
        cart_item = cart_col.find_one({"cart_id": cart_id})
        if not cart_item:
            return Response({"error": "Cart item not found"}, status=status.HTTP_404_NOT_FOUND)
            
        update_fields = {}
        if 'quantity' in data:
            qty = int(data['quantity'])
            update_fields['quantity'] = qty
            # Recalculate total_price based on item price
            update_fields['total_price'] = qty * cart_item['price']
        elif 'total_price' in data:
            update_fields['total_price'] = float(data['total_price'])
            
        if 'customer_name' in data:
            update_fields['customer_name'] = data['customer_name']
        if 'product_name' in data:
            update_fields['product_name'] = data['product_name']
        if 'price' in data:
            update_fields['price'] = float(data['price'])
            
        cart_col.update_one({"cart_id": cart_id}, {"$set": update_fields})
        updated_item = cart_col.find_one({"cart_id": cart_id})
        return Response(mongo_to_json(updated_item), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['DELETE'])
def cart_delete(request, id):
    """
    DELETE /cart/delete/<id>/
    Delete item from cart by cart_id
    """
    try:
        cart_id = int(id)
        result = cart_col.delete_one({"cart_id": cart_id})
        if result.deleted_count == 0:
            return Response({"error": "Cart item not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": f"Cart item {cart_id} successfully deleted"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# =====================================================================
# MODULE 5 - ORDER MANAGEMENT
# =====================================================================

@csrf_exempt
@api_view(['POST'])
def order_add(request):
    """
    POST /orders/add/
    Place a new customer order and clear their cart.
    """
    try:
        data = request.data
        required = ['customer_name', 'total_amount', 'payment_method']
        for field in required:
            if field not in data:
                return Response({"error": f"Missing required field: {field}"}, status=status.HTTP_400_BAD_REQUEST)
                
        order_id = data.get('order_id') or get_next_id('orders', 501)
        
        # Parse or default order date
        order_date_str = data.get('order_date') or datetime.now().strftime("%Y-%m-%d")
        
        order_doc = {
            "order_id": int(order_id),
            "customer_name": data['customer_name'].strip(),
            "order_date": order_date_str,
            "total_amount": float(data['total_amount']),
            "payment_method": data['payment_method'].strip(),
            "payment_status": data.get('payment_status', 'Pending').strip(),
            "delivery_status": data.get('delivery_status', 'Processing').strip(),
            "items": data.get('items', []), # nested products details
            "shipping_address": data.get('shipping_address', '').strip() # helper field for checkout integration
        }
        
        orders_col.insert_one(order_doc)
        
        # Decrement product stock levels for each item ordered
        for item in order_doc['items']:
            prod_name = item.get('product_name')
            qty_ordered = int(item.get('quantity', 1))
            if prod_name:
                products_col.update_one(
                    {"product_name": prod_name},
                    {"$inc": {"stock": -qty_ordered}}
                )
        
        # Clear customer's cart after order is placed
        cart_col.delete_many({"customer_name": data['customer_name'].strip()})
        
        return Response(mongo_to_json(order_doc), status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def order_list(request):
    """
    GET /orders/
    Get all orders. Supports filtering by customer_name
    """
    try:
        query = {}
        customer_name = request.GET.get('customer_name')
        if customer_name:
            query['customer_name'] = customer_name
            
        orders = list(orders_col.find(query))
        return Response(mongo_to_json(orders), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['PUT'])
def order_update(request, id):
    """
    PUT /orders/update/<id>/
    Update order/payment/delivery details by order_id
    """
    try:
        data = request.data
        order_id = int(id)
        
        order = orders_col.find_one({"order_id": order_id})
        if not order:
            return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
            
        update_fields = {}
        for field in ['customer_name', 'order_date', 'total_amount', 'payment_method', 'payment_status', 'delivery_status', 'shipping_address', 'items']:
            if field in data:
                if field == 'total_amount':
                    update_fields[field] = float(data[field])
                elif field == 'items':
                    update_fields[field] = data[field]
                else:
                    update_fields[field] = str(data[field]).strip()
                    
        if not update_fields:
            return Response({"error": "No update fields provided"}, status=status.HTTP_400_BAD_REQUEST)
            
        orders_col.update_one({"order_id": order_id}, {"$set": update_fields})
        updated_order = orders_col.find_one({"order_id": order_id})
        return Response(mongo_to_json(updated_order), status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['DELETE'])
def order_delete(request, id):
    """
    DELETE /orders/delete/<id>/
    Delete order by order_id
    """
    try:
        order_id = int(id)
        result = orders_col.delete_one({"order_id": order_id})
        if result.deleted_count == 0:
            return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": f"Order {order_id} successfully deleted"}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
