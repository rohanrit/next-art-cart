import Link from "next/link";
import { CountdownTimer } from "@/components/countdown-timer";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { completionPercent, currentLabel, stageLabel } from "@/lib/order-workflow";

export const instant = false;

export default async function OrdersPage() {
  const { supabase } = await requireStaff();
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id,order_number,quotation_id,status,workflow_stage,workflow_substep,due_date,original_due_date,due_date_adjusted,customer_name,customer_email,delivery_city,delivery_country")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load orders: ${error.message}`);
  }

  return (
    <>
      <div className="page-heading">
        <div><h1>Orders</h1><p>Orders are created automatically when a customer approves a quotation.</p></div>
      </div>
      <section className="panel">
        {orders?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Delivery location</th><th>Current due date</th><th>Workflow</th><th>Time remaining</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((order) => {
                  const ref = { stage: order.workflow_stage, substep: order.workflow_substep };
                  const percent = completionPercent(ref);
                  return (
                    <tr key={order.id}>
                      <td><Link className="table-link" href={`/dashboard/orders/${order.id}`}>{order.order_number}</Link></td>
                      <td>{order.customer_name}<br /><span className="muted">{order.customer_email}</span></td>
                      <td>{order.delivery_city}, {order.delivery_country}</td>
                      <td>
                        {formatDate(order.due_date)}
                        {order.due_date_adjusted && <><br /><span className="muted">Adjusted to allow 7 working days</span></>}
                      </td>
                      <td>
                        {stageLabel(order.workflow_stage)} · {percent}%
                        <br /><span className="muted">{currentLabel(ref)}</span>
                      </td>
                      <td><CountdownTimer targetDate={order.due_date} /></td>
                      <td><span className={`status-pill status-${order.status}`}>{order.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No orders yet. An order appears here after a quotation is approved.</div>
        )}
      </section>
    </>
  );
}
