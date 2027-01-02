export default function ProductsLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-10 w-44 rounded-xl bg-(--t-card-2)" />
        <div className="h-10 w-36 rounded-xl bg-(--t-card)" />
      </div>
      <div className="h-10 w-full max-w-xs rounded-[11px] bg-(--t-card)" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          "prod-sk-1",
          "prod-sk-2",
          "prod-sk-3",
          "prod-sk-4",
          "prod-sk-5",
          "prod-sk-6",
          "prod-sk-7",
          "prod-sk-8",
        ].map((id) => (
          <div key={id} className="h-44 rounded-[20px] bg-(--t-card)" />
        ))}
      </div>
    </div>
  );
}
