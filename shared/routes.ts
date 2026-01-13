import { z } from 'zod';
import { 
  insertMarketplaceSchema, 
  insertProductSchema, 
  insertVariantSchema,
  insertInventorySchema,
  insertOrderSchema,
  marketplaces,
  products,
  variants,
  inventory,
  orders
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  marketplaces: {
    list: {
      method: 'GET' as const,
      path: '/api/marketplaces',
      responses: {
        200: z.array(z.custom<typeof marketplaces.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/marketplaces',
      input: insertMarketplaceSchema,
      responses: {
        201: z.custom<typeof marketplaces.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/marketplaces/:id',
      input: insertMarketplaceSchema.partial(),
      responses: {
        200: z.custom<typeof marketplaces.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/marketplaces/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products',
      responses: {
        200: z.array(z.custom<typeof products.$inferSelect & { variants: typeof variants.$inferSelect[] }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/products',
      input: insertProductSchema,
      responses: {
        201: z.custom<typeof products.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    createVariant: {
      method: 'POST' as const,
      path: '/api/products/:id/variants',
      input: insertVariantSchema.omit({ productId: true }),
      responses: {
        201: z.custom<typeof variants.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  inventory: {
    list: {
      method: 'GET' as const,
      path: '/api/inventory',
      responses: {
        200: z.array(z.custom<typeof inventory.$inferSelect & { variant: typeof variants.$inferSelect, marketplace: typeof marketplaces.$inferSelect }>()),
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/inventory',
      input: insertInventorySchema,
      responses: {
        200: z.custom<typeof inventory.$inferSelect>(),
      },
    },
  },
  orders: {
    list: {
      method: 'GET' as const,
      path: '/api/orders',
      responses: {
        200: z.array(z.custom<typeof orders.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/orders/:id',
      responses: {
        200: z.custom<typeof orders.$inferSelect & { items: any[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/orders',
      input: z.object({
        marketplaceId: z.number(),
        customerName: z.string(),
        customerPhone: z.string(),
        customerAddress: z.string(),
        gstNumber: z.string().optional(),
        items: z.array(z.object({
          variantId: z.number(),
          quantity: z.number(),
        })),
      }),
      responses: {
        201: z.custom<typeof orders.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/orders/:id/status',
      input: z.object({
        status: z.enum(['pending', 'packed', 'shipped', 'delivered', 'cancelled']),
        trackingNumber: z.string().optional(),
        cancelReason: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof orders.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  reports: {
    stats: {
      method: 'GET' as const,
      path: '/api/reports/stats',
      responses: {
        200: z.object({
          totalSales: z.number(),
          totalOrders: z.number(),
          lowStockCount: z.number(),
          pendingOrders: z.number(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
