import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { TShirt } from '../models/t-shirt.model';

export interface CartItem {
  tShirt: TShirt;
  quantity: number;
  size: string;
  color: string;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartItems: CartItem[] = [];
  private cartSubject = new BehaviorSubject<CartItem[]>([]);

  constructor() { }

  getCart(): Observable<CartItem[]> {
    return this.cartSubject.asObservable();
  }

  addToCart(tShirt: TShirt, quantity: number, size: string, color: string): void {
    const existingItem = this.cartItems.find(
      item => item.tShirt.id === tShirt.id && item.size === size && item.color === color
    );

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      this.cartItems.push({ tShirt, quantity, size, color });
    }

    this.cartSubject.next([...this.cartItems]);
  }

  updateQuantity(itemIndex: number, quantity: number): void {
    if (itemIndex >= 0 && itemIndex < this.cartItems.length) {
      this.cartItems[itemIndex].quantity = quantity;
      this.cartSubject.next([...this.cartItems]);
    }
  }

  removeFromCart(itemIndex: number): void {
    if (itemIndex >= 0 && itemIndex < this.cartItems.length) {
      this.cartItems.splice(itemIndex, 1);
      this.cartSubject.next([...this.cartItems]);
    }
  }

  clearCart(): void {
    this.cartItems = [];
    this.cartSubject.next([]);
  }

  getCartTotal(): number {
    return this.cartItems.reduce(
      (total, item) => total + (item.tShirt.price * item.quantity), 
      0
    );
  }

  getItemCount(): number {
    return this.cartItems.reduce(
      (count, item) => count + item.quantity, 
      0
    );
  }
}
