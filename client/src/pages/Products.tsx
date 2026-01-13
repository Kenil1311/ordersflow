import { useState } from "react";
import Header from "@/components/Header";
import { useProducts, useCreateProduct, useCreateVariant } from "@/hooks/use-products";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema, insertVariantSchema, type InsertProduct, type InsertVariant } from "@shared/schema";

export default function Products() {
  const { data: products, isLoading } = useProducts();
  const { mutateAsync: createProduct, isPending: isCreatingProduct } = useCreateProduct();
  const { mutateAsync: createVariant, isPending: isCreatingVariant } = useCreateVariant();
  const { toast } = useToast();
  
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const productForm = useForm<InsertProduct>({
    resolver: zodResolver(insertProductSchema),
  });

  const variantForm = useForm<InsertVariant>({
    resolver: zodResolver(insertVariantSchema),
  });

  const onProductSubmit = async (data: InsertProduct) => {
    try {
      await createProduct(data);
      toast({ title: "Success", description: "Product created" });
      setProductDialogOpen(false);
      productForm.reset();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const onVariantSubmit = async (data: InsertVariant) => {
    if (!selectedProductId) return;
    try {
      await createVariant({ ...data, productId: selectedProductId });
      toast({ title: "Success", description: "Variant added" });
      setVariantDialogOpen(false);
      variantForm.reset();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const openVariantDialog = (e: React.MouseEvent, productId: number) => {
    e.stopPropagation();
    setSelectedProductId(productId);
    setVariantDialogOpen(true);
  };

  return (
    <div className="flex-1 bg-background min-h-screen">
      <Header title="Products" />
      
      <main className="p-8 space-y-6 animate-enter">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">Manage your catalog and variants.</p>
          
          <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <Plus className="h-4 w-4" /> Add Product
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Product</DialogTitle>
              </DialogHeader>
              <form onSubmit={productForm.handleSubmit(onProductSubmit)} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input {...productForm.register("name")} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Input {...productForm.register("category")} />
                  </div>
                  <div className="space-y-2">
                    <Label>Brand</Label>
                    <Input {...productForm.register("brand")} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>HSN Code</Label>
                    <Input {...productForm.register("hsnCode")} />
                  </div>
                  <div className="space-y-2">
                    <Label>GST %</Label>
                    <Input type="number" step="0.01" {...productForm.register("gstPercentage")} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input {...productForm.register("description")} />
                </div>
                <Button type="submit" className="w-full" disabled={isCreatingProduct}>
                  {isCreatingProduct ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Product"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Variant Dialog */}
        <Dialog open={variantDialogOpen} onOpenChange={setVariantDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Variant</DialogTitle>
            </DialogHeader>
            <form onSubmit={variantForm.handleSubmit(onVariantSubmit)} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>SKU</Label>
                <Input {...variantForm.register("sku")} />
              </div>
              <div className="space-y-2">
                <Label>Name (Size/Color)</Label>
                <Input {...variantForm.register("name")} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>MRP</Label>
                  <Input type="number" step="0.01" {...variantForm.register("mrp")} />
                </div>
                <div className="space-y-2">
                  <Label>Selling Price</Label>
                  <Input type="number" step="0.01" {...variantForm.register("sellingPrice")} />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isCreatingVariant}>
                {isCreatingVariant ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Variant"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Product List */}
        {isLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-4">
            {products?.map((product) => (
              <Accordion type="single" collapsible key={product.id} className="bg-card border rounded-xl px-4 shadow-sm">
                <AccordionItem value={`item-${product.id}`} className="border-none">
                  <AccordionTrigger className="hover:no-underline py-4">
                    <div className="flex items-center justify-between w-full pr-4">
                      <div className="flex items-center gap-4 text-left">
                        <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                          <Package className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold">{product.name}</h4>
                          <p className="text-sm text-muted-foreground">{product.brand} • {product.category}</p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={(e) => openVariantDialog(e, product.id)}>
                        <Plus className="h-4 w-4 mr-2" /> Variant
                      </Button>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4">
                    <div className="pl-14 pr-4 space-y-2">
                      {product.variants.length === 0 && <p className="text-sm text-muted-foreground italic">No variants added yet.</p>}
                      {product.variants.map((variant) => (
                        <div key={variant.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border">
                          <div>
                            <p className="font-medium text-sm">{variant.name}</p>
                            <p className="text-xs font-mono text-muted-foreground">SKU: {variant.sku}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm">${variant.sellingPrice}</p>
                            <p className="text-xs text-muted-foreground line-through">${variant.mrp}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
