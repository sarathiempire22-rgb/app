import { Component, signal, computed, effect, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

// Model definitions
interface Product {
  id: number;
  name: string;
  price: number;
  images: string[];
  description: string;
  rating?: number;
  stock?: number;
  variants?: { name: string; price: number; image: string }[];
}

interface CartItem extends Product {
  quantity: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="container">
    <div class="navbar">
      <h1><i class="fa-solid fa-cart-shopping"></i> ShopMax</h1>
      <div class="cart-status">
        <h3><i class="fa-solid fa-bag-shopping"></i> Cart ({{ cartCount() }})</h3>
      </div>
    </div>

    <div class="products">
      <div class="card" *ngFor="let p of products()">
        <div class="img-box">
          <img [src]="p.images[0]" [alt]="p.name" />
        </div>
        <h2>{{ p.name }}</h2>
        <h4>₹{{ p.price }}</h4>
        <p *ngIf="p.stock === 0" class="out">Out of Stock</p>
        
        <div class="card-actions">
          <button (click)="viewProduct(p)">View Details</button>
          <button (click)="addToCart(p)" [disabled]="p.stock === 0">
            <i class="fa-solid fa-plus"></i> Add
          </button>
        </div>
      </div>
    </div>

    <div class="modal" *ngIf="selectedProduct() as sp">
      <div class="overlay" (click)="closeModal()"></div>
      <div class="modal-box">
        <button class="close" (click)="closeModal()">
          <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modal-content">
          <div class="image-section">
            <div class="img-zoom-container">
              <img [src]="selectedImage()" class="main-img" id="featured" />
            </div>
            <div class="thumbs">
              <img
                *ngFor="let img of sp.images"
                [src]="img"
                (click)="changeImage(img)"
                [class.active]="img === selectedImage()"
              />
            </div>
          </div>

          <div class="info-section">
            <h2>{{ sp.name }}</h2>
            <p class="rating">
              <i class="fa-solid fa-star" style="color: #ffa41c"></i> {{ sp.rating || 4.0 }} 
              <span class="review-count">(1,240 reviews)</span>
            </p>
            <hr />
            <h3 class="price-tag">₹{{ selectedPrice() }}</h3>
            
            <div *ngIf="sp.variants?.length" class="variants">
              <h4>Select Variant:</h4>
              <div class="variant-btns">
                <button
                  *ngFor="let v of sp.variants"
                  (click)="selectVariant(v)"
                  [class.v-active]="v.image === selectedImage()"
                >
                  {{ v.name }}
                </button>
              </div>
            </div>

            <p class="desc">{{ sp.description }}</p>

            <div class="sticky-action">
              <button class="add-btn" (click)="addToCart(sp)" [disabled]="sp.stock === 0">
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="cart" *ngIf="cart().length > 0">
      <h2><i class="fa-solid fa-basket-shopping"></i> Your Basket</h2>
      <div class="cart-item" *ngFor="let item of cart()">
        <span class="item-info"><strong>{{ item.name }}</strong> - ₹{{ item.price }}</span>
        <div class="qty-controls">
          <button (click)="decreaseQty(item)"><i class="fa-solid fa-minus"></i></button>
          <span>{{ item.quantity }}</span>
          <button (click)="increaseQty(item)"><i class="fa-solid fa-plus"></i></button>
        </div>
      </div>
      <div class="cart-total">
        <strong>Total: ₹{{ totalAmount() }}</strong>
      </div>
    </div>

    <div class="toast" *ngIf="toast()">
      <i class="fa-solid fa-check-circle"></i> {{ toast() }}
    </div>
  </div>
  `,
  styles: [`
    .container { 
      padding: 20px;
      font-family: 'Inter', sans-serif;
      background: #f8f9fa;
      min-height: 100vh; }
    .navbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
      border-bottom: 1px solid #ddd;
      padding-bottom: 10px; }
    .products { display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 25px; }
    .card { background: #fff;
      padding: 20px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.05);
      transition: 0.3s; }
    .card:hover { transform: translateY(-5px);
      box-shadow: 0 12px 20px rgba(0,0,0,0.1);
    }
    .img-box { border-radius: 8px;
      overflow: hidden;
      height: 180px; }
    .img-box img { width: 100%;
      height: 100%;
      object-fit: cover;
      transition: 0.5s; }
    .img-box:hover img { 
      transform: scale(1.1);
    }
    .card-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px; margin-top: auto;
      padding-top: 10px;
    }
    
    .btn-primary, .btn-secondary { 
      border-radius: 20px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      border: 1px solid;
      transition: 0.1s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }

    .btn-primary {
      background: var(--primary-yellow);
      border-color: #fcd200;
      color: #0f1111;
    }
    .btn-primary:hover {
      background: #f7ca00;
    }
    .btn-primary:disabled {
      background: #f3f3f3;
      border-color: #ddd;
      color: #999;
      cursor: not-allowed; }

    .btn-secondary {
      background: #fff;
      border-color: #d5d9d9;
      color: #0f1111;
      box-shadow: 0 2px 5px rgba(213,217,217,.5);
    }
    .btn-secondary:hover {
      background: #f7fafa;
      border-color: #d5d9d9;
    }
    .modal { position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .overlay { position: absolute;
      inset: 0;
      background: rgba(0,0,0,0.7);
      backdrop-filter: blur(4px); 
    }
    .modal-box {
      position: relative;
      background: white;
      width: 90%;
      max-width: 800px;
      padding: 30px;
      border-radius: 15px;
      z-index: 1001;
      max-height: 90vh;
      overflow-y: auto;
    }
    .modal-content {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 30px;
    }
    @media (max-width: 600px) {
      .modal-content { grid-template-columns: 1fr; } }
    .img-zoom-container { width: 100%; height: 300px; overflow: hidden; border-radius: 10px; border: 1px solid #eee; cursor: zoom-in; }
    .main-img { width: 100%; height: 100%; object-fit: contain; transition: transform 0.3s ease; }
    .img-zoom-container:hover .main-img { transform: scale(1.5); }
    .thumbs { display: flex; gap: 10px; margin-top: 15px; }
    .thumbs img { width: 60px; height: 60px; border-radius: 5px; cursor: pointer; border: 2px solid transparent; }
    .thumbs img.active { border-color: #007bff; }
    .price-tag { font-size: 28px; color: #B12704; margin: 15px 0; }
    .variant-btns { display: flex; gap: 10px; margin-bottom: 20px; }
    .variant-btns button { border: 1px solid #ddd; background: white; padding: 8px 15px; cursor: pointer; }
    .variant-btns button.v-active { border-color: #e47911; background: #fef8f2; }
    .sticky-action { position: sticky; bottom: 0; background: white; padding: 15px 0; border-top: 1px solid #eee; }
    .add-btn { width: 100%; background: #ffd814; border: 1px solid #fcd200; border-radius: 20px; padding: 12px; font-weight: bold; cursor: pointer; }
    .cart { margin-top: 40px; background: white; padding: 20px; border-radius: 12px; }
    .cart-item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
    .qty-controls { display: flex; align-items: center; gap: 15px; }
    .qty-controls button { background: #eee; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; }
    .toast { position: fixed; bottom: 30px; right: 30px; background: #232f3e; color: white; padding: 15px 25px; border-radius: 4px; z-index: 2000; }
    .out { color: #d9534f; font-weight: bold; }
    .close {
      position: absolute;
      top: 15px;
      right: 15px;
      background: #ff4d4d;
      color: white;
      border: none;
      border-radius: 50%;
      width: 30px;
      height: 30px;
      cursor: pointer;
      z-index: 1002;
    }
  `]
})
export class App {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  // Replace your existing products signal with this expanded list
products = signal<Product[]>([
  {
    id: 1, 
    name: 'MacBook Pro 14"', 
    price: 155000, 
    images: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8', 
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853',
      'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9'
    ],
    description: 'The most powerful MacBook Pro ever is here. With the blazing-fast M2 Pro chip, the first Apple silicon designed for pros.', 
    rating: 4.9, 
    stock: 5,
    variants: [
      { name: '512GB SSD', price: 155000, image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8' },
      { name: '1TB SSD', price: 175000, image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853' }
    ]
  },
  {
    id: 2, 
    name: 'Sony WH-1000XM5', 
    price: 24999, 
    images: [
      'https://images.unsplash.com/photo-1518444065439-e933c06ce9cd', 
      'https://images.unsplash.com/photo-1519677100203-a0e668c92439',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944'
    ],
    description: 'Industry-leading noise cancellation with two processors controlling 8 microphones for unprecedented silence.', 
    rating: 4.8, 
    stock: 12,
    variants: [
      { name: 'Midnight Black', price: 24999, image: 'https://images.unsplash.com/photo-1518444065439-e933c06ce9cd' },
      { name: 'Platinum Silver', price: 26999, image: 'https://images.unsplash.com/photo-1519677100203-a0e668c92439' }
    ]
  },
  {
    id: 3, 
    name: 'Apple Watch Ultra 2', 
    price: 89900, 
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30', 
      'https://images.unsplash.com/photo-1546868871-7041f2a55e12',
      'https://images.unsplash.com/photo-1508685096489-7aac29bb8b2d'
    ],
    description: 'The most rugged and capable Apple Watch ever. Designed for endurance, exploration, and adventure.', 
    rating: 4.7, 
    stock: 8,
    variants: [
      { name: 'Ocean Band', price: 89900, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30' },
      { name: 'Alpine Loop', price: 92900, image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12' }
    ]
  },
  {
    id: 4, 
    name: 'Fujifilm X-T5 Mirrorless', 
    price: 164999, 
    images: [
      'https://picsum.photos/id/250/800/600', 
      'https://picsum.photos/id/251/800/600',
      'https://picsum.photos/id/252/800/600'
    ],
    description: 'A photography-first mirrorless camera featuring a high-resolution 40.2MP BSI sensor and 7-stop in-body image stabilization.', 
    rating: 4.9, 
    stock: 3,
    variants: [
      { name: 'Body Only', price: 164999, image: 'https://picsum.photos/id/250/800/600' },
      { name: '18-55mm Kit', price: 199999, image: 'https://picsum.photos/id/251/800/600' }
    ]
  },
  {
    id: 5, 
    name: 'Logitech MX Master 3S', 
    price: 10995, 
    images: [
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46', 
      'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7'
    ],
    description: 'An iconic mouse remastered. Feel every moment of your workflow with even more precision and tactile feel.', 
    rating: 4.6, 
    stock: 0,
    variants: [
      { name: 'Graphite', price: 10995, image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46' },
      { name: 'Pale Gray', price: 10995, image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7' }
    ]
  },
  {
    id: 6, 
    name: 'Mechanical Keyboard G915', 
    price: 18500, 
    images: [
      'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae', 
      'https://images.unsplash.com/photo-1595225402716-0c8988285b98'
    ],
    description: 'Low-profile mechanical switches and LIGHTSPEED wireless technology for high-performance gaming.', 
    rating: 4.5, 
    stock: 15,
    variants: [
      { name: 'Tactile Switches', price: 18500, image: 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae' },
      { name: 'Linear Switches', price: 18500, image: 'https://images.unsplash.com/photo-1595225402716-0c8988285b98' }
    ]
  }
]);

  cart = signal<CartItem[]>([]);
  selectedProduct = signal<Product | null>(null);
  selectedImage = signal<string>('');
  selectedPrice = signal<number>(0);
  toast = signal<string | null>(null);

  cartCount = computed(() => this.cart().reduce((acc, item) => acc + item.quantity, 0));
  totalAmount = computed(() => this.cart().reduce((acc, item) => acc + (item.price * item.quantity), 0));

  constructor() {
    // 1. Initial load from localStorage (Browser only)
    if (this.isBrowser) {
      const saved = localStorage.getItem('cart');
      if (saved) {
        this.cart.set(JSON.parse(saved));
      }
    }

    // 2. Auto-save to localStorage whenever cart changes
    effect(() => {
      if (this.isBrowser) {
        localStorage.setItem('cart', JSON.stringify(this.cart()));
      }
    });
  }

  viewProduct(product: Product) {
    this.selectedProduct.set(product);
    this.selectedImage.set(product.images[0]);
    this.selectedPrice.set(product.price);
  }

  closeModal() {
    this.selectedProduct.set(null);
  }

  changeImage(img: string) {
    this.selectedImage.set(img);
  }

  selectVariant(variant: any) {
    this.selectedImage.set(variant.image);
    this.selectedPrice.set(variant.price);
  }

  addToCart(product: Product) {
    if (product.stock === 0) return;

    this.cart.update(items => {
      const existing = items.find(i => i.id === product.id);
      if (existing) {
        return items.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...items, { ...product, price: this.selectedPrice() || product.price, quantity: 1 }];
    });

    this.showToast(`${product.name} added to cart!`);
  }

  increaseQty(item: CartItem) {
    this.cart.update(items => items.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
  }

  decreaseQty(item: CartItem) {
    this.cart.update(items => items.map(i => i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i).filter(i => i.quantity > 0));
  }

  showToast(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(null), 3000);
  }
}