import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { TShirt } from '../models/t-shirt.model';

@Injectable({
  providedIn: 'root'
})
export class TShirtService {
  private tShirts: TShirt[] = [
    {
      id: 1,
      name: 'Classic Cotton Tee',
      description: 'A comfortable, everyday cotton t-shirt with a classic fit.',
      price: 19.99,
      imageUrl: 'assets/images/classic-tee.jpg',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Black', 'White', 'Gray', 'Navy'],
      inStock: true
    },
    {
      id: 2,
      name: 'Vintage Graphic Tee',
      description: 'Retro-inspired graphic t-shirt with a soft, worn-in feel.',
      price: 24.99,
      imageUrl: 'assets/images/vintage-tee.jpg',
      sizes: ['S', 'M', 'L'],
      colors: ['White', 'Light Blue', 'Faded Red'],
      inStock: true
    },
    {
      id: 3,
      name: 'Premium V-Neck',
      description: 'Luxurious v-neck t-shirt made from premium materials.',
      price: 29.99,
      imageUrl: 'assets/images/vneck-tee.jpg',
      sizes: ['M', 'L', 'XL', 'XXL'],
      colors: ['Black', 'White', 'Burgundy'],
      inStock: true
    },
    {
      id: 4,
      name: 'Athletic Performance Tee',
      description: 'Moisture-wicking t-shirt designed for active lifestyles.',
      price: 34.99,
      imageUrl: 'assets/images/athletic-tee.jpg',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Blue', 'Red', 'Gray', 'Green'],
      inStock: false
    },
    {
      id: 5,
      name: 'Organic Cotton Blend',
      description: 'Eco-friendly t-shirt made from sustainable organic cotton.',
      price: 27.99,
      imageUrl: 'assets/images/organic-tee.jpg',
      sizes: ['S', 'M', 'L'],
      colors: ['Natural', 'Sage', 'Sand'],
      inStock: true
    }
  ];

  constructor() { }

  getTShirts(): Observable<TShirt[]> {
    return of(this.tShirts);
  }

  getTShirt(id: number): Observable<TShirt | undefined> {
    const tShirt = this.tShirts.find(t => t.id === id);
    return of(tShirt);
  }
}
