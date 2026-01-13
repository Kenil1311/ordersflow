import { useState } from "react";
import Header from "@/components/Header";
import { useMarketplaces, useCreateMarketplace, useDeleteMarketplace } from "@/hooks/use-marketplaces";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Plus, Trash2, Store, Globe, MapPin, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMarketplaceSchema, type InsertMarketplace } from "@shared/schema";

export default function Marketplaces() {
  const { data: marketplaces, isLoading } = useMarketplaces();
  const { mutateAsync: createMarketplace, isPending: isCreating } = useCreateMarketplace();
  const { mutateAsync: deleteMarketplace } = useDeleteMarketplace();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<InsertMarketplace>({
    resolver: zodResolver(insertMarketplaceSchema),
    defaultValues: {
      type: "online",
      isActive: true
    }
  });

  const onSubmit = async (data: InsertMarketplace) => {
    try {
      await createMarketplace(data);
      toast({ title: "Success", description: "Marketplace added" });
      setIsOpen(false);
      form.reset();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const handleDelete = async (id: number) => {
    if(!confirm("Are you sure? This cannot be undone.")) return;
    try {
      await deleteMarketplace(id);
      toast({ title: "Deleted", description: "Marketplace removed" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  return (
    <div className="flex-1 bg-background min-h-screen">
      <Header title="Marketplaces" />
      
      <main className="p-8 space-y-6 animate-enter">
        <div className="flex justify-end">
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <Plus className="h-4 w-4" /> Add Marketplace
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Sales Channel</DialogTitle>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input {...form.register("name")} placeholder="e.g. Amazon, Retail Store" />
                  {form.formState.errors.name && <p className="text-destructive text-xs">{form.formState.errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Code</Label>
                  <Input {...form.register("code")} placeholder="e.g. AMZ-US" />
                  {form.formState.errors.code && <p className="text-destructive text-xs">{form.formState.errors.code.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select onValueChange={val => form.setValue("type", val)} defaultValue="online">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="offline">Offline / Retail</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={isCreating}>
                  {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Marketplace"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {marketplaces?.map((mp) => (
              <Card key={mp.id} className="group hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    {mp.type === 'online' ? <Globe className="h-6 w-6" /> : <MapPin className="h-6 w-6" />}
                  </div>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => handleDelete(mp.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent className="pt-4">
                  <CardTitle className="text-xl mb-1">{mp.name}</CardTitle>
                  <CardDescription className="font-mono text-xs bg-muted px-2 py-1 rounded w-fit">
                    {mp.code}
                  </CardDescription>
                  <div className="mt-4 flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${mp.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span className="text-sm text-muted-foreground">{mp.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
