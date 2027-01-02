export default function OrdersLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-10 w-44 rounded-xl bg-(--t-card-2)" />
      <div className="h-10 w-64 rounded-[10px] bg-(--t-card)" />
      <div className="rounded-[20px] bg-(--t-card) p-4 space-y-3">
        {[
          "order-sk-1",
          "order-sk-2",
          "order-sk-3",
          "order-sk-4",
          "order-sk-5",
        ].map((id) => (
          <div key={id} className="h-12 rounded-[10px] bg-(--t-card-2)" />
        ))}
      </div>
    </div>
  );
}
