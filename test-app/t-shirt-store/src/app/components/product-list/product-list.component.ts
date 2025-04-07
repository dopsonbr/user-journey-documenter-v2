import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TShirt } from '../../models/t-shirt.model';
import { TShirtService } from '../../services/t-shirt.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container">
      <h2>Our T-Shirt Collection</h2>
      
      <div class="product-grid">
        <ng-container *ngFor="let tShirt of tShirts; trackBy: trackTShirtById">
          <div class="product-card">
            <div class="product-image">
              <img [src]="tShirt.imageUrl" [alt]="tShirt.name" 
                   onerror="this.src='assets/images/placeholder.jpg'">
              <ng-container *ngIf="!tShirt.inStock">
                <span class="out-of-stock">Out of Stock</span>
              </ng-container>
            </div>
            <div class="product-info">
              <h3>{{ tShirt.name }}</h3>
              <p class="price">${{ tShirt.price.toFixed(2) }}</p>
              <p class="description">{{ tShirt.description }}</p>
              <button [routerLink]="['/product', tShirt.id]" class="view-details">
                View Details
              </button>
            </div>
          </div>
        </ng-container>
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
    
    .product-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 30px;
    }
    
    .product-card {
      border: 1px solid #eee;
      border-radius: 8px;
      overflow: hidden;
      transition: transform 0.3s, box-shadow 0.3s;
    }
    
    .product-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
    }
    
    .product-image {
      position: relative;
      height: 200px;
      overflow: hidden;
    }
    
    .product-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .out-of-stock {
      position: absolute;
      top: 10px;
      right: 10px;
      background-color: #ff5252;
      color: white;
      padding: 5px 10px;
      border-radius: 4px;
      font-size: 12px;
    }
    
    .product-info {
      padding: 15px;
    }
    
    h3 {
      margin-top: 0;
      margin-bottom: 10px;
      font-size: 18px;
    }
    
    .price {
      font-weight: bold;
      color: #e91e63;
      margin-bottom: 10px;
    }
    
    .description {
      color: #666;
      font-size: 14px;
      margin-bottom: 15px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    
    .view-details {
      display: block;
      width: 100%;
      padding: 10px;
      background-color: #3f51b5;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    
    .view-details:hover {
      background-color: #303f9f;
    }
  `]
})
export class ProductListComponent implements OnInit {
  tShirts: TShirt[] = [];

  constructor(
    private tShirtService: TShirtService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.tShirtService.getTShirts().subscribe(tShirts => {
      this.tShirts = tShirts;
    });
  }

  trackTShirtById(index: number, tShirt: TShirt): number {
    return tShirt.id;
  }
}
