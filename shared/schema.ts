import { pgTable, text, serial, integer, boolean, timestamp, decimal, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("staff"), // 'admin' | 'staff'
  createdAt: timestamp("created_at").defaultNow(),
});

export const marketplaces = pgTable("marketplaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // Amazon, Meesho, Website, etc.
  type: text("type").notNull(), // 'online' | 'offline'
  code: text("code").notNull().unique(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(), // Medical, Surgical
  brand: text("brand").notNull(),
  description: text("description"),
  hsnCode: text("hsn_code").notNull(),
  gstPercentage: decimal("gst_percentage").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const variants = pgTable("variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(), // Size, Color, etc.
  mrp: decimal("mrp").notNull(),
  sellingPrice: decimal("selling_price").notNull(),
  expiryDate: date("expiry_date"),
  batchNumber: text("batch_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  variantId: integer("variant_id").notNull(),
  marketplaceId: integer("marketplace_id").notNull(),
  quantity: integer("quantity").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  marketplaceId: integer("marketplace_id").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerAddress: text("customer_address").notNull(),
  gstNumber: text("gst_number"),
  orderDate: timestamp("order_date").defaultNow(),
  status: text("status").notNull().default("pending"), // pending, packed, shipped, delivered, cancelled
  cancelReason: text("cancel_reason"),
  trackingNumber: text("tracking_number"),
  totalAmount: decimal("total_amount").notNull(),
  taxAmount: decimal("tax_amount").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  variantId: integer("variant_id").notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price").notNull(),
  taxAmount: decimal("tax_amount").notNull(),
  total: decimal("total").notNull(),
});

// === RELATIONS ===

export const productsRelations = relations(products, ({ many }) => ({
  variants: many(variants),
}));

export const variantsRelations = relations(variants, ({ one, many }) => ({
  product: one(products, {
    fields: [variants.productId],
    references: [products.id],
  }),
  inventory: many(inventory),
  orderItems: many(orderItems),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  variant: one(variants, {
    fields: [inventory.variantId],
    references: [variants.id],
  }),
  marketplace: one(marketplaces, {
    fields: [inventory.marketplaceId],
    references: [marketplaces.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  marketplace: one(marketplaces, {
    fields: [orders.marketplaceId],
    references: [marketplaces.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  variant: one(variants, {
    fields: [orderItems.variantId],
    references: [variants.id],
  }),
}));

// === INSERT SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertMarketplaceSchema = createInsertSchema(marketplaces).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertVariantSchema = createInsertSchema(variants).omit({ id: true, createdAt: true });
export const insertInventorySchema = createInsertSchema(inventory).omit({ id: true, updatedAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true });

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Marketplace = typeof marketplaces.$inferSelect;
export type InsertMarketplace = z.infer<typeof insertMarketplaceSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type Variant = typeof variants.$inferSelect;
export type InsertVariant = z.infer<typeof insertVariantSchema>;

export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = z.infer<typeof insertInventorySchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

// Complex Types for API
export type ProductWithVariants = Product & { variants: Variant[] };
export type OrderWithItems = Order & { items: (OrderItem & { variant: Variant & { product: Product } })[] };

export type CreateOrderRequest = {
  marketplaceId: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  gstNumber?: string;
  items: {
    variantId: number;
    quantity: number;
  }[];
};
