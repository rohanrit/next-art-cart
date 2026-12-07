export type StageKey = "design" | "printing" | "packaging" | "delivery" | "completed";

export type WorkflowRef = { stage?: string | null; substep?: string | null };

type StageConfig = {
  key: Exclude<StageKey, "completed">;
  label: string;
  weight: number;
  steps: { substep: string; label: string }[];
};

export const STAGES: StageConfig[] = [
  {
    key: "design",
    label: "Design",
    weight: 20,
    steps: [
      { substep: "design_draft", label: "Prepare and share design draft" },
    ],
  },
  {
    key: "printing",
    label: "Printing",
    weight: 20,
    steps: [
      { substep: "printing_share", label: "Share approved design with printing" },
      { substep: "printing_qc", label: "Receive and quality-check printed products" },
      { substep: "printing_approved", label: "Printing quality approved" },
    ],
  },
  {
    key: "packaging",
    label: "Packaging",
    weight: 10,
    steps: [
      { substep: "packaging_verify", label: "Verify products" },
      { substep: "packaging_documents", label: "Prepare documents" },
      { substep: "packaging_finalize", label: "Finalize packing" },
    ],
  },
  {
    key: "delivery",
    label: "Delivery",
    weight: 50,
    steps: [
      { substep: "delivery_dispatch", label: "Dispatch or pickup" },
      { substep: "delivery_track", label: "Track delivery" },
      { substep: "delivery_approved", label: "Delivery approval" },
    ],
  },
];

type FlatStep = { stage: StageConfig["key"]; substep: string; label: string };

function flatten(): FlatStep[] {
  return STAGES.flatMap((stage) =>
    stage.steps.map((step) => ({ stage: stage.key, substep: step.substep, label: step.label }))
  );
}

function resolveIndex(ref: WorkflowRef): number {
  const flat = flatten();
  const stage = ref.stage ?? "design";
  if (stage === "completed") return flat.length;
  const exact = flat.findIndex((step) => step.stage === stage && step.substep === (ref.substep ?? ""));
  if (exact !== -1) return exact;
  const stageStart = flat.findIndex((step) => step.stage === stage);
  return stageStart === -1 ? 0 : stageStart;
}

export function completionPercent(ref: WorkflowRef): number {
  const stage = ref.stage ?? "design";
  if (stage === "completed") return 100;
  const substep = ref.substep ?? "";
  switch (stage) {
    case "design":
      return 0;
    case "printing":
      if (substep === "printing_share") return 20;
      if (substep === "printing_qc") return 30;
      if (substep === "printing_approved") return 40;
      return 20;
    case "packaging":
      if (substep === "packaging_verify") return 40;
      if (substep === "packaging_documents") return 45;
      if (substep === "packaging_finalize") return 50;
      return 40;
    case "delivery":
      if (substep === "delivery_dispatch") return 50;
      if (substep === "delivery_track") return 75;
      if (substep === "delivery_approved") return 100;
      return 50;
    default:
      return 0;
  }
}

export function currentLabel(ref: WorkflowRef): string {
  if ((ref.stage ?? "") === "completed") return "Order delivered";
  const flat = flatten();
  return flat[resolveIndex(ref)]?.label ?? flat[0].label;
}

export function stageLabel(stage?: string | null): string {
  if (!stage || stage === "completed") return "Completed";
  return STAGES.find((item) => item.key === stage)?.label ?? "Design";
}

export function stepLabel(stage?: string | null, substep?: string | null): string {
  if ((stage ?? "") === "completed") return "Order delivered";
  const flat = flatten();
  return (
    flat.find((step) => step.stage === stage && step.substep === substep)?.label ??
    (substep ?? "")
  );
}

export function nextStep(ref: WorkflowRef): { stage: StageKey; substep: string } {
  const flat = flatten();
  const next = flat[resolveIndex(ref) + 1];
  if (!next) return { stage: "completed", substep: "completed" };
  return { stage: next.stage, substep: next.substep };
}

export function prevStep(ref: WorkflowRef): { stage: StageKey; substep: string } {
  const flat = flatten();
  const idx = resolveIndex(ref);
  if (idx <= 0) {
    const first = flat[0];
    return { stage: first.stage, substep: first.substep };
  }
  const prev = flat[Math.min(idx, flat.length) - 1];
  return { stage: prev.stage, substep: prev.substep };
}

export function nextStepLabel(ref: WorkflowRef): string {
  const next = nextStep(ref);
  if (next.stage === "completed") return "Mark order delivered";
  const flat = flatten();
  return flat.find((step) => step.stage === next.stage && step.substep === next.substep)?.label ?? "Next step";
}

export type TimelineStage = {
  key: StageConfig["key"];
  label: string;
  weight: number;
  steps: { substep: string; label: string; status: "completed" | "current" | "pending" }[];
};

export function workflowTimeline(ref: WorkflowRef): TimelineStage[] {
  const current = resolveIndex(ref);
  let index = 0;
  return STAGES.map((stage) => ({
    key: stage.key,
    label: stage.label,
    weight: stage.weight,
    steps: stage.steps.map((step) => {
      const position = index++;
      const status = position < current ? "completed" : position === current ? "current" : "pending";
      return { substep: step.substep, label: step.label, status };
    }),
  }));
}
