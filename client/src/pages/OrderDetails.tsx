import { useParams } from "wouter";
import { useOrder, useUpdateOrderStatus } from "@/hooks/use-orders";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Loader2, 
  Printer, 
  PackageCheck, 
  Truck, 
  CheckCircle,
  XCircle,
  ArrowLeft
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function OrderDetails() {
  const { id } = useParams();
  const orderId = Number(id);
  const { data: order, isLoading } = useOrder(orderId);
  const { mutateAsync: updateStatus, isPending } = useUpdateOrderStatus();
  const { toast } = useToast();

  const handleStatusUpdate = async (status: string) => {
    try {
      await updateStatus({ id: orderId, status });
      toast({ title: "Status Updated", description: `Order marked as ${status}` });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const generateInvoice = () => {
    if (!order) return;
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text("INVOICE", 14, 22);
    
    doc.setFontSize(10);
    doc.text(`Order #${order.id}`, 14, 30);
    doc.text(`Date: ${format(new Date(order.orderDate!), "PP")}`, 14, 35);
    
    doc.text("Bill To:", 14, 45);
    doc.text(order.customerName, 14, 50);
    doc.text(order.customerAddress, 14, 55);
    doc.text(`Ph: ${order.customerPhone}`, 14, 60);

    autoTable(doc, {
      startY: 70,
      head: [['Item', 'Qty', 'Price', 'Total']],
      body: order.items.map((item: any) => [
        `${item.variant.product.name} - ${item.variant.name}`,
        item.quantity,
        `$${item.price}`,
        `$${item.total}`
      ]),
    });

    // @ts-ignore
    const finalY = doc.lastAutoTable.finalY || 100;
    
    doc.text(`Subtotal: $${(Number(order.totalAmount) - Number(order.taxAmount)).toFixed(2)}`, 140, finalY + 10);
    doc.text(`Tax: $${order.taxAmount}`, 140, finalY + 15);
    doc.setFontSize(12);
    doc.text(`Total: $${order.totalAmount}`, 140, finalY + 25);

    doc.save(`Invoice-Order-${order.id}.pdf`);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) return <div>Order not found</div>;

  return (
    <div className="flex-1 bg-background min-h-screen pb-12">
      <Header title={`Order #${order.id}`} />
      
      <main className="max-w-5xl mx-auto p-8 space-y-8 animate-enter">
        <div className="flex items-center justify-between">
          <Link href="/orders" className="flex items-center text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Orders
          </Link>
          <div className="flex gap-3">
            <Button variant="outline" onClick={generateInvoice}>
              <Printer className="h-4 w-4 mr-2" /> Invoice
            </Button>
            {order.status === 'pending' && (
              <Button onClick={() => handleStatusUpdate('packed')} disabled={isPending}>
                <PackageCheck className="h-4 w-4 mr-2" /> Mark Packed
              </Button>
            )}
            {order.status === 'packed' && (
              <Button onClick={() => handleStatusUpdate('shipped')} disabled={isPending}>
                <Truck className="h-4 w-4 mr-2" /> Mark Shipped
              </Button>
            )}
            {order.status === 'shipped' && (
              <Button onClick={() => handleStatusUpdate('delivered')} className="bg-green-600 hover:bg-green-700" disabled={isPending}>
                <CheckCircle className="h-4 w-4 mr-2" /> Mark Delivered
              </Button>
            )}
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <Button variant="destructive" onClick={() => handleStatusUpdate('cancelled')} disabled={isPending}>
                <XCircle className="h-4 w-4 mr-2" /> Cancel
              </Button>
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y">
                  {order.items.map((item: any) => (
                    <div key={item.id} className="py-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{item.variant.product.name} - {item.variant.name}</p>
                        <p className="text-sm text-muted-foreground">SKU: {item.variant.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{item.quantity} x ${item.price}</p>
                        <p className="font-bold text-lg">${item.total}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t mt-4 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>${(Number(order.totalAmount) - Number(order.taxAmount)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax</span>
                    <span>${order.taxAmount}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg pt-2">
                    <span>Total</span>
                    <span>${order.totalAmount}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Customer Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">Name</label>
                  <p className="font-medium">{order.customerName}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">Phone</label>
                  <p>{order.customerPhone}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">Address</label>
                  <p className="text-sm">{order.customerAddress}</p>
                </div>
                {order.gstNumber && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase">GSTIN</label>
                    <p className="font-mono text-sm">{order.gstNumber}</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Order Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                 <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">Date</label>
                  <p>{format(new Date(order.orderDate!), "PP p")}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">Status</label>
                  <div className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                      ${order.status === 'delivered' ? 'bg-green-100 text-green-800' : 
                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' : 
                        'bg-blue-100 text-blue-800'}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
