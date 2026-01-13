import Header from "@/components/Header";
import { useStats } from "@/hooks/use-stats";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

export default function Reports() {
  const { data: stats } = useStats();

  const pieData = [
    { name: 'Pending', value: stats?.pendingOrders || 0 },
    { name: 'Completed', value: (stats?.totalOrders || 0) - (stats?.pendingOrders || 0) },
  ];

  const COLORS = ['#F59E0B', '#10B981'];

  return (
    <div className="flex-1 bg-background min-h-screen">
      <Header title="Analytics & Reports" />
      
      <main className="p-8 space-y-8 animate-enter">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-card rounded-2xl p-6 shadow-sm border">
            <h3 className="text-lg font-bold font-display mb-6">Order Status Distribution</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#F59E0B]" />
                <span>Pending ({stats?.pendingOrders})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#10B981]" />
                <span>Completed ({stats?.totalOrders ? stats.totalOrders - stats.pendingOrders : 0})</span>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-2xl p-6 shadow-sm border">
            <h3 className="text-lg font-bold font-display mb-6">Inventory Health</h3>
            <div className="flex items-center justify-center h-[300px] flex-col">
               <div className="text-4xl font-bold mb-2">{stats?.lowStockCount}</div>
               <div className="text-muted-foreground">Low Stock Alerts</div>
               <div className="mt-8 text-center text-sm text-muted-foreground max-w-xs">
                 These items are below the reorder threshold and may result in lost sales if not replenished soon.
               </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
