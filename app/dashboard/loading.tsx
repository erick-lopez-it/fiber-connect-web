export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="fc-skeleton h-36 w-full rounded-[20px]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr_1fr]">
        <div className="fc-skeleton h-36 rounded-[20px]" />
        <div className="fc-skeleton h-36 rounded-[20px]" />
        <div className="fc-skeleton h-36 rounded-[20px]" />
      </div>
      <div className="fc-skeleton h-72 w-full rounded-[20px]" />
    </div>
  );
}
