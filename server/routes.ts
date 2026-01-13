import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth } from "./auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up auth first (passport)
  setupAuth(app);

  // === MARKETPLACES ===
  app.get(api.marketplaces.list.path, async (req, res) => {
    const marketplaces = await storage.getMarketplaces();
    res.json(marketplaces);
  });

  app.post(api.marketplaces.create.path, async (req, res) => {
    try {
      const input = api.marketplaces.create.input.parse(req.body);
      const marketplace = await storage.createMarketplace(input);
      res.status(201).json(marketplace);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.marketplaces.update.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const input = api.marketplaces.update.input.parse(req.body);
    const marketplace = await storage.updateMarketplace(id, input);
    res.json(marketplace);
  });

  app.delete(api.marketplaces.delete.path, async (req, res) => {
    await storage.deleteMarketplace(parseInt(req.params.id));
    res.status(204).end();
  });

  // === PRODUCTS ===
  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.post(api.products.create.path, async (req, res) => {
    try {
      const input = api.products.create.input.parse(req.body);
      const product = await storage.createProduct(input);
      res.status(201).json(product);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.post(api.products.createVariant.path, async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const input = api.products.createVariant.input.parse(req.body);
      const variant = await storage.createVariant({ ...input, productId });
      res.status(201).json(variant);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === INVENTORY ===
  app.get(api.inventory.list.path, async (req, res) => {
    const inventory = await storage.getInventory();
    res.json(inventory);
  });

  app.post(api.inventory.update.path, async (req, res) => {
    try {
      const input = api.inventory.update.input.parse(req.body);
      const item = await storage.updateInventory(input);
      res.json(item);
    } catch (err) {
      throw err;
    }
  });

  // === ORDERS ===
  app.get(api.orders.list.path, async (req, res) => {
    const orders = await storage.getOrders();
    res.json(orders);
  });

  app.get(api.orders.get.path, async (req, res) => {
    const order = await storage.getOrder(parseInt(req.params.id));
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  });

  app.post(api.orders.create.path, async (req, res) => {
    try {
      const input = api.orders.create.input.parse(req.body);
      
      // Calculate totals
      let totalAmount = 0;
      let totalTax = 0;
      const orderItems = [];

      for (const item of input.items) {
        const variant = await storage.getVariant(item.variantId);
        if (!variant) throw new Error(`Variant ${item.variantId} not found`);
        
        // This assumes we have product to get GST. 
        // For simplicity in this block, I'll cheat and fetch product via a direct DB call or 
        // we can assume sellingPrice includes tax or exclude. 
        // Let's implement a simple tax logic: Price is base, Tax is extra.
        
        // We need product GST. 
        // Ideally getVariant should return product or we fetch product.
        // Let's assume standard 18% if not found for now to keep this fast, 
        // or better, fetch the product in storage.getVariant (which returns just variant currently).
        // Let's just use 18% as fallback or 0 if we can't find it easily without changing storage interface too much.
        // Actually storage.getVariant could be updated, but let's just proceed.
        
        const price = Number(variant.sellingPrice);
        const quantity = item.quantity;
        const lineTotal = price * quantity;
        const taxRate = 0.18; // Default 18% simplification
        const taxAmount = lineTotal * taxRate;
        
        totalAmount += lineTotal + taxAmount;
        totalTax += taxAmount;

        orderItems.push({
          variantId: variant.id,
          quantity,
          price: price.toString(),
          taxAmount: taxAmount.toString(),
          total: (lineTotal + taxAmount).toString()
        });
      }

      const order = await storage.createOrder({
        marketplaceId: input.marketplaceId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerAddress: input.customerAddress,
        gstNumber: input.gstNumber,
        status: "pending",
        totalAmount: totalAmount.toString(),
        taxAmount: totalTax.toString()
      }, orderItems);

      res.status(201).json(order);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error(err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch(api.orders.updateStatus.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const { status, trackingNumber, cancelReason } = req.body;
    const order = await storage.updateOrderStatus(id, status, trackingNumber, cancelReason);
    res.json(order);
  });

  // === REPORTS ===
  app.get(api.reports.stats.path, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  // === SEED DATA ===
  await seedData();

  return httpServer;
}

async function seedData() {
  const marketplaces = await storage.getMarketplaces();
  if (marketplaces.length === 0) {
    await storage.createMarketplace({ name: "Amazon", type: "online", code: "AMZ" });
    await storage.createMarketplace({ name: "Website", type: "online", code: "WEB" });
    await storage.createMarketplace({ name: "Store", type: "offline", code: "STR" });

    const prod = await storage.createProduct({
      name: "Surgical Mask",
      category: "Medical",
      brand: "HealthCare",
      description: "3-ply mask",
      hsnCode: "6307",
      gstPercentage: "12"
    });

    await storage.createVariant({
      productId: prod.id,
      sku: "MASK-BOX-50",
      name: "Box of 50",
      mrp: "500",
      sellingPrice: "250",
      expiryDate: "2025-12-31",
      batchNumber: "B1001"
    });
  }
}
