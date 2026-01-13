import { useState } from "react";
import Header from "@/components/Header";
import { useInventory, useUpdateInventory } from "@/hooks/use-inventory";
import { useMarketplaces } from "@/hooks/use-marketplaces";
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
import { Loader2, Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertInventorySchema, type InsertInventory } from "@shared/schema";

export default function Inventory() {
  const { data: inventory, isLoading } = useInventory();
  const { mutateAsync: updateInventory, isPending } = useUpdateInventory();
  const { toast } = useToast();
  const [editingItem, setEditingItem] = useState<any>(null);

  const form = useForm<InsertInventory>({
    resolver: zodResolver(insertInventorySchema),
  });

  const onUpdate = async (data: InsertInventory) => {
    try {
      await updateInventory(data);
      toast({ title: "Updated", description: "Stock updated successfully" });
      setEditingItem(null);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    form.reset({
      variantId: item.variantId,
      marketplaceId: item.marketplaceId,
      quantity: item.quantity
    });
  };

  return (
    <div className="flex-1 bg-background min-h-screen">
      <Header title="Inventory Matrix" />
      
      <main className="p-8 space-y-6 animate-enter">
        <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Stock</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onUpdate)} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input type="number" {...form.register("quantity", { valueAsNumber: true })} />
              </div>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Stock"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>SKU</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Variant</TableHead>
                <TableHead>Marketplace</TableHead>
                <TableHead>Stock</TableHead>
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
              ) : (
                inventory?.map((item: any) => (
                  <TableRow key={`${item.variantId}-${item.marketplaceId}`}>
                    <TableCell className="font-mono text-xs">{item.variant.sku}</TableCell>
                    <TableCell className="font-medium">{item.variant.name}</TableCell>
                    <TableCell>{item.variant.name}</TableCell>
                    <TableCell>{item.marketplace.name}</TableCell>
                    <TableCell>
                      <span className={`font-bold ${item.quantity < 10 ? 'text-red-500' : 'text-green-600'}`}>
                        {item.quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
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
