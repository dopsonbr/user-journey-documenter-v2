import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService, CartItem } from '../../services/cart.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="container">
      <h2>Your Shopping Cart</h2>
      
      <div *ngIf="cartItems.length === 0" class="empty-cart">
        <p>Your cart is empty.</p>
        <button [routerLink]="['/']" class="continue-shopping">Continue Shopping</button>
      </div>
      
      <div *ngIf="cartItems.length > 0" class="cart-items">
        <div class="cart-header">
          <div class="header-product">Product</div>
          <div class="header-price">Price</div>
          <div class="header-quantity">Quantity</div>
          <div class="header-total">Total</div>
          <div class="header-actions">Actions</div>
        </div>
        
        <div *ngFor="let item of cartItems; let i = index" class="cart-item">
          <div class="item-product">
            <img [src]="item.tShirt.imageUrl" [alt]="item.tShirt.name" 
                 onerror="this.src='assets/images/placeholder.jpg'">
            <div class="item-details">
              <h3>{{ item.tShirt.name }}</h3>
              <p class="item-options">
                Size: {{ item.size }} | Color: {{ item.color }}
              </p>
            </div>
          </div>
          
          <div class="item-price">${{ item.tShirt.price.toFixed(2) }}</div>
          
          <div class="item-quantity">
            <input type="number" [(ngModel)]="item.quantity" min="1" max="10" 
                   (change)="updateQuantity(i, item.quantity)">
          </div>
          
          <div class="item-total">${{ (item.tShirt.price * item.quantity).toFixed(2) }}</div>
          
          <div class="item-actions">
            <button class="remove-item" (click)="removeItem(i)">Remove</button>
          </div>
        </div>
        
        <div class="cart-summary">
          <div class="summary-row">
            <span>Subtotal:</span>
            <span>${{ cartTotal.toFixed(2) }}</span>
          </div>
          <div class="summary-row">
            <span>Shipping:</span>
            <span>FREE</span>
          </div>
          <div class="summary-row total">
            <span>Total:</span>
            <span>${{ cartTotal.toFixed(2) }}</span>
          </div>
          
          <div class="cart-actions">
            <button class="checkout" (click)="checkout()">Proceed to Checkout</button>
            <button class="continue" [routerLink]="['/']">Continue Shopping</button>
            <button class="clear" (click)="clearCart()">Clear Cart</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    
    h2 {
      text-align: center;
      margin-bottom: 30px;
      color: #333;
    }
    
    .empty-cart {
      text-align: center;
      padding: 40px;
      background-color: #f9f9f9;
      border-radius: 8px;
    }
    
    .empty-cart p {
      font-size: 18px;
      margin-bottom: 20px;
      color: #666;
    }
    
    .continue-shopping {
      padding: 12px 24px;
      background-color: #3f51b5;
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 16px;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    
    .continue-shopping:hover {
      background-color: #303f9f;
    }
    
    .cart-items {
      background-color: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    
    .cart-header {
      display: grid;
      grid-template-columns: 3fr 1fr 1fr 1fr 1fr;
      padding: 15px;
      background-color: #f5f5f5;
      font-weight: bold;
      border-bottom: 1px solid #eee;
    }
    
    .cart-item {
      display: grid;
      grid-template-columns: 3fr 1fr 1fr 1fr 1fr;
      padding: 15px;
      border-bottom: 1px solid #eee;
      align-items: center;
    }
    
    .item-product {
      display: flex;
      align-items: center;
    }
    
    .item-product img {
      width: 80px;
      height: 80px;
      object-fit: cover;
      border-radius: 4px;
      margin-right: 15px;
    }
    
    .item-details h3 {
      margin: 0 0 5px 0;
      font-size: 16px;
    }
    
    .item-options {
      color: #666;
      font-size: 14px;
      margin: 0;
    }
    
    .item-price, .item-total {
      font-weight: bold;
    }
    
    .item-quantity input {
      width: 60px;
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      text-align: center;
    }
    
    .remove-item {
      padding: 8px 12px;
      background-color: #ff5252;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    
    .remove-item:hover {
      background-color: #d32f2f;
    }
    
    .cart-summary {
      padding: 20px;
      background-color: #f9f9f9;
    }
    
    .summary-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 16px;
    }
    
    .summary-row.total {
      font-size: 20px;
      font-weight: bold;
      border-top: 1px solid #ddd;
      padding-top: 10px;
      margin-top: 10px;
    }
    
    .cart-actions {
      display: flex;
      gap: 10px;
      margin-top: 20px;
    }
    
    .checkout, .continue, .clear {
      padding: 12px 20px;
      border: none;
      border-radius: 4px;
      font-size: 16px;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    
    .checkout {
      background-color: #4caf50;
      color: white;
      flex: 2;
    }
    
    .checkout:hover {
      background-color: #388e3c;
    }
    
    .continue {
      background-color: #3f51b5;
      color: white;
      flex: 1;
    }
    
    .continue:hover {
      background-color: #303f9f;
    }
    
    .clear {
      background-color: #f5f5f5;
      color: #333;
    }
    
    .clear:hover {
      background-color: #e0e0e0;
    }
    
    @media (max-width: 768px) {
      .cart-header, .cart-item {
        grid-template-columns: 2fr 1fr 1fr;
      }
      
      .header-price, .item-price, 
      .header-actions, .item-actions {
        display: none;
      }
      
      .cart-actions {
        flex-direction: column;
      }
    }
  `]
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  cartTotal: number = 0;

  constructor(private cartService: CartService) {}

  ngOnInit(): void {
    this.cartService.getCart().subscribe(items => {
      this.cartItems = items;
      this.updateCartTotal();
    });
  }

  updateQuantity(index: number, quantity: number): void {
    this.cartService.updateQuantity(index, quantity);
    this.updateCartTotal();
  }

  removeItem(index: number): void {
    this.cartService.removeFromCart(index);
    this.updateCartTotal();
  }

  clearCart(): void {
    this.cartService.clearCart();
    this.updateCartTotal();
  }

  checkout(): void {
    alert('Thank you for your purchase! This is a demo app, so no actual payment will be processed.');
    this.cartService.clearCart();
  }

  private updateCartTotal(): void {
    this.cartTotal = this.cartService.getCartTotal();
  }
}
