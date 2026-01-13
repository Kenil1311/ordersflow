import { db, pool } from "./db";
import {
  users, marketplaces, products, variants, inventory, orders, orderItems,
  type InsertUser, type User,
  type InsertMarketplace, type Marketplace,
  type InsertProduct, type Product,
  type InsertVariant, type Variant,
  type InsertInventory, type Inventory,
  type InsertOrder, type Order,
  type InsertOrderItem, type OrderItem,
  type CreateOrderRequest,
  type ProductWithVariants,
  type OrderWithItems
} from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  sessionStore: session.Store;
  
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Marketplaces
  getMarketplaces(): Promise<Marketplace[]>;
  createMarketplace(marketplace: InsertMarketplace): Promise<Marketplace>;
  updateMarketplace(id: number, updates: Partial<InsertMarketplace>): Promise<Marketplace>;
  deleteMarketplace(id: number): Promise<void>;

  // Products & Variants
  getProducts(): Promise<ProductWithVariants[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  createVariant(variant: InsertVariant): Promise<Variant>;
  getVariant(id: number): Promise<Variant | undefined>;

  // Inventory
  getInventory(): Promise<(Inventory & { variant: Variant, marketplace: Marketplace })[]>;
  updateInventory(data: InsertInventory): Promise<Inventory>;
  
  // Orders
  getOrders(): Promise<Order[]>;
  getOrder(id: number): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder, items: InsertOrderItem[]): Promise<Order>;
  updateOrderStatus(id: number, status: string, trackingNumber?: string, cancelReason?: string): Promise<Order>;
  
  // Stats
  getStats(): Promise<{
    totalSales: number;
    totalOrders: number;
    lowStockCount: number;
    pendingOrders: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getMarketplaces(): Promise<Marketplace[]> {
    return await db.select().from(marketplaces);
  }

  async createMarketplace(item: InsertMarketplace): Promise<Marketplace> {
    const [marketplace] = await db.insert(marketplaces).values(item).returning();
    return marketplace;
  }

  async updateMarketplace(id: number, updates: Partial<InsertMarketplace>): Promise<Marketplace> {
    const [marketplace] = await db.update(marketplaces)
      .set(updates)
      .where(eq(marketplaces.id, id))
      .returning();
    return marketplace;
  }

  async deleteMarketplace(id: number): Promise<void> {
    await db.delete(marketplaces).where(eq(marketplaces.id, id));
  }

  async getProducts(): Promise<ProductWithVariants[]> {
    const allProducts = await db.select().from(products);
    const allVariants = await db.select().from(variants);
    
    return allProducts.map(p => ({
      ...p,
      variants: allVariants.filter(v => v.productId === p.id)
    }));
  }

  async createProduct(item: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(item).returning();
    return product;
  }

  async createVariant(item: InsertVariant): Promise<Variant> {
    const [variant] = await db.insert(variants).values(item).returning();
    return variant;
  }

  async getVariant(id: number): Promise<Variant | undefined> {
    const [variant] = await db.select().from(variants).where(eq(variants.id, id));
    return variant;
  }

  async getInventory(): Promise<(Inventory & { variant: Variant, marketplace: Marketplace })[]> {
    const result = await db.select({
      inventory: inventory,
      variant: variants,
      marketplace: marketplaces
    })
    .from(inventory)
    .innerJoin(variants, eq(inventory.variantId, variants.id))
    .innerJoin(marketplaces, eq(inventory.marketplaceId, marketplaces.id));
    
    return result.map(r => ({
      ...r.inventory,
      variant: r.variant,
      marketplace: r.marketplace
    }));
  }

  async updateInventory(data: InsertInventory): Promise<Inventory> {
    // Check if exists, update or insert
    const existing = await db.select()
      .from(inventory)
      .where(
        sql`${inventory.variantId} = ${data.variantId} AND ${inventory.marketplaceId} = ${data.marketplaceId}`
      );

    if (existing.length > 0) {
      const [updated] = await db.update(inventory)
        .set({ quantity: data.quantity, updatedAt: new Date() })
        .where(eq(inventory.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [inserted] = await db.insert(inventory).values(data).returning();
      return inserted;
    }
  }

  async getOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(sql`${orders.orderDate} DESC`);
  }

  async getOrder(id: number): Promise<OrderWithItems | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;

    const items = await db.select({
      orderItem: orderItems,
      variant: variants,
      product: products
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, id))
    .innerJoin(variants, eq(orderItems.variantId, variants.id))
    .innerJoin(products, eq(variants.productId, products.id));

    return {
      ...order,
      items: items.map(i => ({
        ...i.orderItem,
        variant: {
          ...i.variant,
          product: i.product
        }
      }))
    };
  }

  async createOrder(order: InsertOrder, items: InsertOrderItem[]): Promise<Order> {
    return await db.transaction(async (tx) => {
      const [newOrder] = await tx.insert(orders).values(order).returning();
      
      for (const item of items) {
        await tx.insert(orderItems).values({ ...item, orderId: newOrder.id });
        
        // Deduct inventory
        // Note: In a real app we'd check availability first
        // Simple decrement for now
        // This is simplified - we assume inventory row exists or we don't track negatives strictly here
        // Ideally we update the specific inventory record for this marketplace
        await tx.execute(
          sql`UPDATE inventory SET quantity = quantity - ${item.quantity} 
              WHERE variant_id = ${item.variantId} AND marketplace_id = ${order.marketplaceId}`
        );
      }
      
      return newOrder;
    });
  }

  async updateOrderStatus(id: number, status: string, trackingNumber?: string, cancelReason?: string): Promise<Order> {
    const [order] = await db.update(orders)
      .set({ 
        status, 
        trackingNumber: trackingNumber || undefined,
        cancelReason: cancelReason || undefined
      })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  async getStats(): Promise<{
    totalSales: number;
    totalOrders: number;
    lowStockCount: number;
    pendingOrders: number;
  }> {
    const [sales] = await db.select({ value: sql<number>`sum(${orders.totalAmount})` }).from(orders).where(sql`${orders.status} != 'cancelled'`);
    const [totalOrders] = await db.select({ value: sql<number>`count(*)` }).from(orders);
    const [pendingOrders] = await db.select({ value: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'pending'));
    
    // Simple low stock check (less than 10)
    const [lowStock] = await db.select({ value: sql<number>`count(*)` }).from(inventory).where(sql`${inventory.quantity} < 10`);

    return {
      totalSales: Number(sales?.value || 0),
      totalOrders: Number(totalOrders?.value || 0),
      lowStockCount: Number(lowStock?.value || 0),
      pendingOrders: Number(pendingOrders?.value || 0),
    };
  }
}

export const storage = new DatabaseStorage();
