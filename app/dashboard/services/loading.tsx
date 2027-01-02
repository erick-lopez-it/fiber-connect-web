export default function ServicesLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-10 w-44 rounded-xl bg-(--t-card-2)" />
        <div className="h-10 w-36 rounded-xl bg-(--t-card)" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {["svc-sk-1", "svc-sk-2", "svc-sk-3", "svc-sk-4"].map((id) => (
          <div key={id} className="h-44 rounded-[20px] bg-(--t-card)" />
        ))}
      </div>
    </div>
  );
}
