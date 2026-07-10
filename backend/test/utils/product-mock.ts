import { buffer } from "rxjs";
import { CreateProductDto } from "src/products/dto/createProduct.dto";
import { UpdateProductDto } from "src/products/dto/updateProduct.dto";
import { Product } from "src/products/entities/product.entity";

export const makeCreateProductDto = (overrides: Partial<CreateProductDto> = {}): CreateProductDto =>({
  name: 'Sample Product',
  quantity: 10,
  brand: 'Generic Brand',
  description: 'A simple mock product for testing.',
  price: 99.99,
  isActive: true,
  createdBy: 'uuid-creator',
  createdAt: new Date().toISOString(),
  ...overrides,
})

export const makeUpdateProductDto = (overrides: Partial<UpdateProductDto> = {}): UpdateProductDto =>({
  ...makeCreateProductDto(),
  updatedBy: 'uuid-updated',
  updatedAt: new Date().toISOString(),
  ...overrides,
})

export const makeFiles = (overrides: Partial<Express.Multer.File>={}): Express.Multer.File[] => ([
  {
    originalname: 'test.png',
    size: 2000,
    buffer: Buffer.from('file content'),
    ...overrides
  }] as Express.Multer.File[]) ;

export const makeProduct = (overrides: Partial<Product> = {}): Product =>({
  id: 'uuid-product',
  name: 'Sample Product',
  quantity: 10,
  brand: 'Generic Brand',
  description: 'A simple mock product for testing.',
  price: 99.99,
  isActive: true,
  createdBy: {id: 'uuid-creator', ...overrides.createdBy},
  updatedBy: {id: 'uuid-updated', ...overrides.updatedBy},
  images: [
     'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA', 
     'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
  ],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
})