from django.urls import path
import views

urlpatterns = [
    # Customer APIs
    path('customers/add/', views.customer_add, name='customer_add'),
    path('customers/', views.customer_list, name='customer_list'),
    path('customers/update/<str:id>/', views.customer_update, name='customer_update'),
    path('customers/delete/<str:id>/', views.customer_delete, name='customer_delete'),
    path('customers/login/', views.customer_login, name='customer_login'),

    # Category APIs
    path('categories/add/', views.category_add, name='category_add'),
    path('categories/', views.category_list, name='category_list'),
    path('categories/update/<str:id>/', views.category_update, name='category_update'),
    path('categories/delete/<str:id>/', views.category_delete, name='category_delete'),

    # Product APIs
    path('products/add/', views.product_add, name='product_add'),
    path('products/', views.product_list, name='product_list'),
    path('products/update/<str:id>/', views.product_update, name='product_update'),
    path('products/delete/<str:id>/', views.product_delete, name='product_delete'),
    path('products/<str:id>/reviews/', views.add_review, name='add_review'),

    # Cart APIs
    path('cart/add/', views.cart_add, name='cart_add'),
    path('cart/', views.cart_list, name='cart_list'),
    path('cart/update/<str:id>/', views.cart_update, name='cart_update'),
    path('cart/delete/<str:id>/', views.cart_delete, name='cart_delete'),

    # Order APIs
    path('orders/add/', views.order_add, name='order_add'),
    path('orders/', views.order_list, name='order_list'),
    path('orders/update/<str:id>/', views.order_update, name='order_update'),
    path('orders/delete/<str:id>/', views.order_delete, name='order_delete'),
]
