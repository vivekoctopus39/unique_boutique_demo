import { Check, Package } from "lucide-react";
import SmartImage from "./SmartImage";
import { cn } from "@/lib/utils";
import type { TrackedOrder } from "@/types";

export default function OrderTimeline({ order }: { order: TrackedOrder }) {
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-cream p-4 text-sm">
        <div>
          <dt className="text-xs text-ink-subtle">Order ID</dt>
          <dd className="font-semibold text-ink">{order.id}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-subtle">Placed on</dt>
          <dd className="font-semibold text-ink">{order.placedOn}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-subtle">Courier</dt>
          <dd className="font-semibold text-ink">{order.courier}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-subtle">AWB</dt>
          <dd className="font-semibold text-ink">{order.awb}</dd>
        </div>
        <div className="col-span-2 border-t border-line pt-3">
          <dt className="text-xs text-ink-subtle">Estimated delivery</dt>
          <dd className="font-semibold text-brand-pink">{order.estimatedDelivery}</dd>
        </div>
      </dl>

      <div>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Package className="h-4 w-4 text-brand-pink" aria-hidden="true" />
          Items in this shipment
        </h3>
        <ul className="space-y-3">
          {order.items.map((item, index) => (
            <li key={`${item.title}-${item.size ?? ""}-${index}`} className="flex items-center gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-cream">
                <SmartImage src={item.image} alt={item.title} sizes="56px" />
              </div>
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-medium text-ink">
                  {item.title}
                </p>
                <p className="text-xs text-ink-subtle">
                  {item.size ? `Size ${item.size} · ` : ""}Qty {item.qty}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-semibold text-ink">Shipment progress</h3>
        <ol className="relative space-y-6 border-l border-line pl-6">
          {order.stages.map((stage) => (
            <li key={stage.label} className="relative">
              <span
                className={cn(
                  "absolute top-0.5 -left-[31px] grid h-5 w-5 place-items-center rounded-full ring-4 ring-white",
                  stage.done
                    ? "bg-brand-pink text-white"
                    : "border border-line bg-white",
                )}
                aria-hidden="true"
              >
                {stage.done ? <Check className="h-3 w-3" /> : null}
              </span>
              <p
                className={cn(
                  "text-sm font-semibold",
                  stage.done ? "text-ink" : "text-ink-subtle",
                )}
              >
                {stage.label}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{stage.description}</p>
              <p className="mt-1 text-xs font-medium text-brand-brown">{stage.date}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
