import { workflowTimeline, type WorkflowRef } from "@/lib/order-workflow";

type DeliveryChecklistProps = {
  workflow: WorkflowRef;
  deliveryApproved: boolean;
  deliveryMethod: string;
  carrierName: string;
  trackingNumber: string;
};

const HINTS: Record<string, (props: DeliveryChecklistProps) => string> = {
  delivery_dispatch: ({ deliveryMethod }) =>
    deliveryMethod
      ? `Method: ${deliveryMethod.charAt(0).toUpperCase()}${deliveryMethod.slice(1)}`
      : "Record dispatch or pickup details when you advance this step.",
  delivery_track: ({ carrierName, trackingNumber }) =>
    [carrierName, trackingNumber].filter(Boolean).join(" · ") ||
    "Add the carrier and tracking number when you advance this step.",
  delivery_approved: ({ deliveryApproved }) =>
    deliveryApproved ? "Delivery approved by the partner." : "Waiting for the delivery partner approval link.",
};

export function DeliveryChecklist(props: DeliveryChecklistProps) {
  const { workflow } = props;
  const stages = workflowTimeline(workflow).filter((stage) => stage.key === "delivery");
  const delivered = (workflow.stage ?? "") === "completed";

  return (
    <div className="grid gap-3">
      <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Delivery confirmation</h3>
      {stages.map((stage) => (
        <div key={stage.key}>
          <p className="m-0 mb-[6px] text-[11px] font-bold uppercase tracking-[0.04em] text-[#475467]">
            {stage.label}
          </p>
          <ol className="m-0 grid list-none gap-1 p-0">
            {stage.steps.map((step) => {
              const hint = HINTS[step.substep]?.(props);
              return (
                <li key={step.substep} className="flex items-start gap-[10px] rounded-lg px-1 py-1">
                  <span
                    aria-hidden="true"
                    className={`mt-[2px] grid h-[16px] w-[16px] shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
                      step.status === "completed"
                        ? "border-[#21a67a] bg-[#21a67a] text-white"
                        : step.status === "current"
                          ? "border-[#4f46e5] bg-[#eef2ff] text-[#4f46e5]"
                          : "border-slate-300 bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-[12.5px] ${step.status === "current" ? "font-bold text-[#172033]" : "font-medium text-[#344054]"}`}>
                      {step.label}
                      <span className={`ml-2 rounded-full border px-[7px] py-[2px] text-[9.5px] font-extrabold uppercase tracking-[0.04em] ${
                        step.status === "completed"
                          ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]"
                          : step.status === "current"
                            ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]"
                            : "border-slate-200 bg-[#f2f4f7] text-[#475467]"
                      }`}>
                        {step.status === "completed" ? "done" : step.status === "current" ? "current" : "pending"}
                      </span>
                    </span>
                    {hint ? <span className="block text-[11px] leading-[1.5] text-[#475467]">{hint}</span> : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      <p
        className={`m-0 rounded-[9px] px-[13px] py-[10px] text-[11.5px] font-semibold ${
          delivered ? "bg-[#ecfdf3] text-[#067647]" : "bg-[#f2f4f7] text-[#475467]"
        }`}
      >
        {delivered ? "✓ Delivery confirmed. This order is complete." : "Delivery is confirmed once every step above is done."}
      </p>
    </div>
  );
}
