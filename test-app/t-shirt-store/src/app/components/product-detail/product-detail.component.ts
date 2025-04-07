import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TShirt } from '../../models/t-shirt.model';
import { TShirtService } from '../../services/t-shirt.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <ng-container *ngIf="tShirt; else loading">
        <div class="product-detail">
          <div class="product-image">
            <img [src]="tShirt.imageUrl" [alt]="tShirt.name" 
                 onerror="this.src='assets/images/placeholder.jpg'">
          </div>
          
          <div class="product-info">
            <h2>{{ tShirt.name }}</h2>
            <p class="price">${{ tShirt.price.toFixed(2) }}</p>
            <p class="description">{{ tShirt.description }}</p>
            
            <div class="options">
              <div class="option-group">
                <label for="size">Size:</label>
                <select id="size" [(ngModel)]="selectedSize">
                  <option value="">Select Size</option>
                  <option *ngFor="let size of tShirt.sizes" [value]="size">{{ size }}</option>
                </select>
              </div>
              
              <div class="option-group">
                <label for="color">Color:</label>
                <select id="color" [(ngModel)]="selectedColor">
                  <option value="">Select Color</option>
                  <option *ngFor="let color of tShirt.colors" [value]="color">{{ color }}</option>
                </select>
              </div>
              
              <div class="option-group">
                <label for="quantity">Quantity:</label>
                <input type="number" id="quantity" [(ngModel)]="quantity" min="1" max="10">
              </div>
            </div>
            
            <div class="actions">
              <button 
                class="add-to-cart" 
                [disabled]="!canAddToCart()" 
                (click)="addToCart()">
                {{ tShirt.inStock ? 'Add to Cart' : 'Out of Stock' }}
              </button>
              <button class="back" (click)="goBack()">Back to Products</button>
            </div>
          </div>
        </div>
      </ng-container>
      <ng-template #loading>
        <div class="loading">Loading product details...</div>
      </ng-template>
    </div>
  `,
  styles: [`
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    
    .product-detail {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      margin-top: 20px;
    }
    
    .product-image img {
      width: 100%;
      border-radius: 8px;
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
    }
    
    .product-info h2 {
      margin-top: 0;
      color: #333;
    }
    
    .price {
      font-size: 24px;
      font-weight: bold;
      color: #e91e63;
      margin-bottom: 15px;
    }
    
    .description {
      color: #555;
      line-height: 1.6;
      margin-bottom: 25px;
    }
    
    .options {
      margin-bottom: 30px;
    }
    
    .option-group {
      margin-bottom: 15px;
    }
    
    label {
      display: block;
      margin-bottom: 5px;
      font-weight: bold;
    }
    
    select, input {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 16px;
    }
    
    .actions {
      display: flex;
      gap: 15px;
    }
    
    button {
      padding: 12px 20px;
      border: none;
      border-radius: 4px;
      font-size: 16px;
      cursor: pointer;
      transition: background-color 0.3s;
    }
    
    .add-to-cart {
      background-color: #4caf50;
      color: white;
      flex: 2;
    }
    
    .add-to-cart:hover:not(:disabled) {
      background-color: #388e3c;
    }
    
    .add-to-cart:disabled {
      background-color: #cccccc;
      cursor: not-allowed;
    }
    
    .back {
      background-color: #f5f5f5;
      color: #333;
      flex: 1;
    }
    
    .back:hover {
      background-color: #e0e0e0;
    }
    
    .loading {
      text-align: center;
      padding: 40px;
      font-size: 18px;
      color: #666;
    }
    
    @media (max-width: 768px) {
      .product-detail {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ProductDetailComponent implements OnInit {
  tShirt: TShirt | undefined;
  selectedSize: string = '';
  selectedColor: string = '';
  quantity: number = 1;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private tShirtService: TShirtService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (id) {
        this.tShirtService.getTShirt(id).subscribe(tShirt => {
          this.tShirt = tShirt;
        });
      }
    });
  }

  canAddToCart(): boolean {
    return !!(this.tShirt && this.tShirt.inStock && this.selectedSize && this.selectedColor && this.quantity > 0);
  }

  addToCart(): void {
    if (this.tShirt && this.canAddToCart()) {
      this.cartService.addToCart(
        this.tShirt,
        this.quantity,
        this.selectedSize,
        this.selectedColor
      );
      this.router.navigate(['/cart']);
    }
  }

  goBack(): void {
    this.router.navigate(['/']);
  }
}
