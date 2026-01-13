import { useState } from "react";
import Header from "@/components/Header";
import { useOrders, useCreateOrder } from "@/hooks/use-orders";
import { useMarketplaces } from "@/hooks/use-marketplaces";
import { useProducts } from "@/hooks/use-products";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Loader2, Search, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "wouter";

const orderSchema = z.object({
  marketplaceId: z.coerce.number().min(1, "Marketplace is required"),
  customerName: z.string().min(1, "Name is required"),
  customerPhone: z.string().min(10, "Valid phone required"),
  customerAddress: z.string().min(1, "Address is required"),
  gstNumber: z.string().optional(),
  items: z.array(z.object({
    variantId: z.coerce.number().min(1, "Product variant is required"),
    quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  })).min(1, "At least one item is required"),
});

type OrderFormValues = z.infer<typeof orderSchema>;

export default function Orders() {
  const { data: orders, isLoading } = useOrders();
  const { data: marketplaces } = useMarketplaces();
  const { data: products } = useProducts();
  const { mutateAsync: createOrder, isPending: isCreating } = useCreateOrder();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      items: [{ variantId: 0, quantity: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const onSubmit = async (data: OrderFormValues) => {
    try {
      await createOrder(data);
      toast({ title: "Success", description: "Order created successfully" });
      setIsOpen(false);
      form.reset();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const filteredOrders = orders?.filter(o => 
    o.customerName.toLowerCase().includes(search.toLowerCase()) ||
    o.id.toString().includes(search)
  );

  const getVariantLabel = (variantId: number) => {
    if (!products) return "";
    for (const p of products) {
      const v = p.variants.find(v => v.id === variantId);
      if (v) return `${p.name} - ${v.name} ($${v.sellingPrice})`;
    }
    return "";
  };

  return (
    <div className="flex-1 bg-background min-h-screen">
      <Header title="Orders" />
      
      <main className="p-8 space-y-6 animate-enter">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search orders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <Plus className="h-4 w-4" /> Create Order
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Order</DialogTitle>
              </DialogHeader>
              
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Marketplace</Label>
                    <Select onValueChange={val => form.setValue("marketplaceId", Number(val))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Source" />
                      </SelectTrigger>
                      <SelectContent>
                        {marketplaces?.map(m => (
                          <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.marketplaceId && <p className="text-destructive text-xs">{form.formState.errors.marketplaceId.message}</p>}
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Customer Name</Label>
                    <Input {...form.register("customerName")} />
                    {form.formState.errors.customerName && <p className="text-destructive text-xs">{form.formState.errors.customerName.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input {...form.register("customerPhone")} />
                    {form.formState.errors.customerPhone && <p className="text-destructive text-xs">{form.formState.errors.customerPhone.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>GSTIN (Optional)</Label>
                    <Input {...form.register("gstNumber")} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input {...form.register("customerAddress")} />
                  {form.formState.errors.customerAddress && <p className="text-destructive text-xs">{form.formState.errors.customerAddress.message}</p>}
                </div>

                <div className="space-y-4 border rounded-xl p-4 bg-muted/30">
                  <div className="flex justify-between items-center">
                    <h4 className="font-semibold text-sm">Order Items</h4>
                    <Button type="button" variant="outline" size="sm" onClick={() => append({ variantId: 0, quantity: 1 })}>Add Item</Button>
                  </div>
                  
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-4 items-end">
                      <div className="flex-1 space-y-2">
                        <Label>Product Variant</Label>
                        <Select onValueChange={val => form.setValue(`items.${index}.variantId`, Number(val))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select Product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products?.map(p => (
                                p.variants.map(v => (
                                  <SelectItem key={v.id} value={String(v.id)}>
                                    {p.name} - {v.name} (${v.sellingPrice})
                                  </SelectItem>
                                ))
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-24 space-y-2">
                        <Label>Qty</Label>
                        <Input type="number" {...form.register(`items.${index}.quantity`)} min={1} />
                      </div>
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-destructive">
                        &times;
                      </Button>
                    </div>
                  ))}
                  {form.formState.errors.items && <p className="text-destructive text-xs">{form.formState.errors.items.message}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isCreating}>
                  {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Place Order"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : filteredOrders?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No orders found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredOrders?.map((order) => (
                  <TableRow key={order.id} className="group cursor-pointer hover:bg-muted/30">
                    <TableCell className="font-medium">#{order.id}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{order.customerName}</div>
                        <div className="text-xs text-muted-foreground">{order.customerPhone}</div>
                      </div>
                    </TableCell>
                    <TableCell>{order.orderDate ? format(new Date(order.orderDate), "MMM dd, yyyy") : "-"}</TableCell>
                    <TableCell>${order.totalAmount}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${order.status === 'delivered' ? 'bg-green-100 text-green-800' : 
                          order.status === 'cancelled' ? 'bg-red-100 text-red-800' : 
                          'bg-blue-100 text-blue-800'}`}>
                        {order.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/orders/${order.id}`}>
                        <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                          View Details
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
