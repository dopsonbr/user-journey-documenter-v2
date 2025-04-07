import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="header">
      <div class="container">
        <div class="logo">
          <a [routerLink]="['/']">T-Shirt Store</a>
        </div>
        
        <nav class="navigation">
          <ul>
            <li>
              <a [routerLink]="['/']" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}">
                Home
              </a>
            </li>
            <li>
              <a [routerLink]="['/cart']" routerLinkActive="active" class="cart-link">
                Cart
                <span *ngIf="itemCount > 0" class="cart-badge">{{ itemCount }}</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  `,
  styles: [`
    .header {
      background-color: #3f51b5;
      color: white;
      padding: 15px 0;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
    }
    
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .logo a {
      color: white;
      text-decoration: none;
      font-size: 24px;
      font-weight: bold;
    }
    
    .navigation ul {
      list-style: none;
      display: flex;
      margin: 0;
      padding: 0;
    }
    
    .navigation li {
      margin-left: 20px;
    }
    
    .navigation a {
      color: white;
      text-decoration: none;
      padding: 5px 10px;
      border-radius: 4px;
      transition: background-color 0.3s;
    }
    
    .navigation a:hover, .navigation a.active {
      background-color: rgba(255, 255, 255, 0.2);
    }
    
    .cart-link {
      position: relative;
      padding-right: 15px;
    }
    
    .cart-badge {
      position: absolute;
      top: -8px;
      right: -8px;
      background-color: #ff4081;
      color: white;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
    }
  `]
})
export class HeaderComponent implements OnInit {
  itemCount: number = 0;

  constructor(private cartService: CartService) {}

  ngOnInit(): void {
    this.cartService.getCart().subscribe(() => {
      this.itemCount = this.cartService.getItemCount();
    });
  }
}
